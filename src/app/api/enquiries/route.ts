import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createTransport } from 'nodemailer';
import { openLocations } from '@/data/locations';
import { enquiryEmail, enquiryTypes, isMailbox, type Enquiry } from '@/lib/enquiry';

export const runtime = 'nodejs';

const maxBytes = 20 * 1024;
const limits = { type: 32, name: 120, email: 200, phone: 40, location: 150, experience: 300, message: 2000 };

function respond(status: string, code: number) {
  return Response.json({ status }, {
    status: code,
    headers: { 'Cache-Control': 'no-store', ...(code === 429 ? { 'Retry-After': '600' } : {}) },
  });
}

// Bound the stream as well as Content-Length to cover chunked requests.
async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const buffer = new Uint8Array(maxBytes);
  let offset = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (offset + value.length > maxBytes) {
      await reader.cancel();
      throw new RangeError();
    }
    buffer.set(value, offset);
    offset += value.length;
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, offset)));
}

function validate(input: unknown): Enquiry | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const fields = input as Record<string, unknown>;
  if (Object.keys(fields).some(key => key !== 'website' && !Object.hasOwn(limits, key))) return null;
  if (fields.website !== undefined && fields.website !== '') return null;
  const data = {} as Enquiry;
  for (const key of Object.keys(limits) as (keyof Enquiry)[]) {
    const value = fields[key] === undefined ? '' : fields[key];
    if (typeof value !== 'string' || value.length > limits[key]) return null;
    if (key === 'message' ? /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value) : /[\x00-\x1f\x7f]/.test(value)) return null;
    data[key] = value.trim();
  }
  if (!enquiryTypes.includes(data.type) || !data.name || !isMailbox(data.email) || data.message.length < 10) return null;
  if (data.type !== 'Franchising' && (data.experience || (data.location && !openLocations.some(branch => branch.name === data.location)))) return null;
  return data;
}

// Keep only hashed addresses and timestamps. A shared ingress limit should also
// cover public deployments that use multiple processes or short-lived workers.
const recent: { key: string; time: number }[] = [];
function rateLimited(email: string) {
  const now = Date.now();
  while (recent.length && recent[0].time <= now - 600_000) recent.shift();
  const key = createHash('sha256').update(email.toLowerCase()).digest('hex');
  if (recent.filter(item => item.key === key).length >= 4 ||
      recent.filter(item => item.time > now - 60_000).length >= 60) return true;
  recent.push({ key, time: now });
  return false;
}

async function deliver(data: Enquiry) {
  if (process.env.NODE_ENV === 'development') {
    const directory = join(homedir(), '.brim', 'enquiries');
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const record = { receivedAt: new Date().toISOString(), ...data };
    await writeFile(join(directory, randomUUID() + '.json'), JSON.stringify(record, null, 2), {
      flag: 'wx', mode: 0o600, flush: true,
    });
    return respond('local', 201);
  }

  const host = process.env.BRIM_SMTP_HOST;
  const port = Number(process.env.BRIM_SMTP_PORT || 587);
  const user = process.env.BRIM_SMTP_USER;
  const pass = process.env.BRIM_SMTP_PASS;
  const from = process.env.BRIM_SMTP_FROM;
  const to = process.env.BRIM_ENQUIRY_TO;
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !pass ||
      !from || !isMailbox(from) || !to || !isMailbox(to)) return respond('unavailable', 503);

  const smtp = createTransport({
    host, port, secure: port === 465, requireTLS: true, auth: { user, pass },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15000,
    disableUrlAccess: true, disableFileAccess: true,
  });
  const result = await smtp.sendMail({ from, to, replyTo: data.email, ...enquiryEmail(data) });
  return result.accepted.length === 1 ? respond('sent', 200) : respond('unavailable', 503);
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  const site = request.headers.get('sec-fetch-site');
  const host = request.headers.get('host') || new URL(request.url).host;
  if ((site && site !== 'same-origin') || (origin && origin !== 'https://' + host && origin !== 'http://' + host)) {
    return respond('forbidden', 403);
  }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return respond('unsupported', 415);
  }
  if (Number(request.headers.get('content-length')) > maxBytes) return respond('too_large', 413);
  let data: Enquiry | null;
  try {
    data = validate(await readBody(request));
  } catch (error) {
    return error instanceof RangeError ? respond('too_large', 413) : respond('invalid', 400);
  }
  if (!data) return respond('invalid', 400);
  if (rateLimited(data.email)) return respond('rate_limited', 429);
  try {
    return await deliver(data);
  } catch {
    // SMTP errors can contain addresses, content or credentials.
    return respond('unavailable', 503);
  }
}
