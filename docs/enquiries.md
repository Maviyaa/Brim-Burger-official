# BRIM enquiries

Contact, Careers and Franchising use the same form. Choose the deployment mode that matches how the site is hosted.

| Mode | How it works |
| --- | --- |
| `npm run dev` | The form saves a JSON record on the development computer. It never sends SMTP mail, even if credentials are present. |
| `npm run build` followed by `npm start` | A Node.js route validates each request and asks the configured SMTP server to deliver it. The confirmation means the mail server accepted the enquiry. |
| `npm run build:static` | The exported site opens a draft addressed to `info@brimburgers.com`. The visitor reviews it and sends it manually. This build excludes the POST route. |

## Local preview

Use fictional contact details for testing. Each successful submission creates one file in `~/.brim/enquiries/`, under the home directory of the account running Next.js. On Windows, open `%USERPROFILE%\.brim\enquiries` in File Explorer. The files stay outside the site and are never forwarded on a later start.

The inbox contains unencrypted personal data. Restrict access to the operator account, keep it out of shared folders and delete test records when no longer needed. There is no public inbox or download endpoint.

## Server configuration

Add these variables to the hosting service’s private runtime settings. For a local production build, use an untracked `.env.local` in the project root. Restart the server after changing settings. Keep all credentials out of Git and browser code.

| Variable | Value |
| --- | --- |
| `BRIM_SMTP_HOST` | SMTP hostname supplied by the mail provider |
| `BRIM_SMTP_PORT` | Defaults to 587 with required STARTTLS. Port 465 uses implicit TLS. |
| `BRIM_SMTP_USER` | SMTP account username |
| `BRIM_SMTP_PASS` | SMTP password or app password |
| `BRIM_SMTP_FROM` | One plain email address verified by the provider as an authorised sender |
| `BRIM_ENQUIRY_TO` | One plain email address for the BRIM team inbox |

The browser cannot change the recipient or sender. The visitor’s email becomes the reply address. All message content is plain text. If configuration is missing, SMTP fails, or the request times out, the form keeps the visitor’s text and offers a manual email draft. Production never silently saves enquiries to disk. If using a staging environment, use a dedicated test mailbox and a sandbox SMTP service.

## Request handling

The form posts JSON to `/api/enquiries/`. Preserve the public Host header when proxying requests. The handler checks the browser origin, rejects unexpected fields and a filled honeypot, and limits the request to 20 KiB. It allows four validated attempts per email address every ten minutes and up to 60 attempts per minute per server process. These in-memory limits reset on restart. For a public deployment, configure shared rate limiting at the proxy or hosting service across all instances.

Use `node scripts/test-enquiries.cjs` for an offline check of both forms, local storage, validation, throttling, SMTP acceptance and error handling. The test uses a temporary inbox and a simulated mail provider. It never contacts a real SMTP server.
