# CampusPass — Smart NFC ID

CampusPass is a college project for student registration, role-based access, NFC attendance, fee records, and library loans. It uses React, a Vinext API, and a D1 database.

| Part | Source |
| --- | --- |
| Dashboard and login form | `app/page.tsx` |
| CampusPass login and logout | `app/api/session/route.ts` |
| Student and attendance API | `app/api/registry/route.ts` |
| Role checks and application logic | `lib/registry.mjs` |
| Database schema and migrations | `db/schema.ts`, `drizzle/` |
| Attendance simulator | `public/demo/` |

## Local setup on Windows

Run the following in VS Code PowerShell from the repository root. For an existing copy, stop the dev server with Ctrl+C first. Skip the initial schema command if you already applied it.

```powershell
npm.cmd ci
npm.cmd run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_messy_beast.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_campuspass_auth.sql
npm.cmd run account:create -- admin@example.test admin
npm.cmd run dev
```

Use the local address printed in the terminal and sign in with the email and password you chose. Apply each SQL migration once. The login migration adds tables and preserves existing student and attendance records. Use Node.js 22.13+.

To test staff access, assign the staff email and role under **Access**. To test student access, enter the student's email on their record. Run `npm.cmd run account:create -- person@example.test member` in a second terminal for each person, using the exact linked email. The command prompts for a password without echoing it.

## Testing

```powershell
node --test tests/*.mjs
```

The hosted application needs the same D1 migrations and a securely provisioned admin account. The provision command above only writes to the local D1 database. Set the QR code destination to the deployed portal URL before distributing cards.

The browser-based NFC flow uses Web NFC on compatible Android devices. USB reader integration, real classroom camera verification, and end-to-end hardware testing remain pending. Use fictional records for project demonstrations.
