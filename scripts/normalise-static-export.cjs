const fs = require('node:fs');
const path = require('node:path');

// Next 16 on Windows can emit __next.menu/__PAGE__.txt while the client
// requests __next.menu.__PAGE__.txt. Keep the original and add the flat URL
// only for affected app-router segments. Other platforms already emit it.
const output = path.resolve(__dirname, '..', 'out');
for (const file of fs.readdirSync(output, { recursive: true })) {
  if (!file.endsWith('.txt')) continue;
  const parts = file.split(path.sep);
  const start = parts.findIndex(part => part.startsWith('__next.'));
  if (start < 0 || start === parts.length - 1) continue;
  const target = path.join(output, ...parts.slice(0, start), parts.slice(start).join('.'));
  if (!fs.existsSync(target)) fs.copyFileSync(path.join(output, file), target);
}
