# Milestone 52 — Contact form email notifications

## Behaviour
- Contact form submissions continue to be written to the Turso `contact_messages` table first.
- When email configuration is present, the API sends a best-effort notification through the Resend HTTP API.
- The notification includes the visitor's name, email, subject and message, plus a link to the protected GearGeekz admin inbox.
- Reply-To is set to the visitor's email so the site owner can respond directly.
- User-supplied HTML content is escaped before inclusion in the HTML email.
- If Resend is unavailable or rejects a message, the contact form submission remains stored and the visitor still receives the normal successful submission response. The API logs only a generic delivery error, not message contents or addresses.

## Cloudflare configuration
Set these values under Workers & Pages → geargeekz → Settings → Variables and Secrets:

- `RESEND_API_KEY` — secret API key created in Resend.
- `CONTACT_FROM_EMAIL` — sender identity on a domain verified in Resend, e.g. `GearGeekz <notifications@your-verified-domain.com>`.
- `CONTACT_NOTIFICATION_EMAIL` — destination inbox for new contact messages.

All three values are optional as a group. If any is missing, the form continues storing submissions in Turso and email notifications remain disabled.

Do not put the Resend API key in source control or in `wrangler.jsonc`. Add it as a Cloudflare Worker Secret. The sender address must use a domain verified in Resend; do not assume the Workers.dev hostname can send mail.

## Validation
- `bun test src/lib/contact-notification.test.ts`
- Pull request CI also runs lint, TypeScript and the Cloudflare build.
