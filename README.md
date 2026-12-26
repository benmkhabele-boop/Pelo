# Pelo v0.1 — deployable PWA foundation

Pelo is a mobile-first, local-first executive-assistant workspace. This is a working first slice, not a mock-up.

## Included
- Today dashboard and counts
- Task register with due dates, priority, completion and search
- Relationship/follow-up register
- Meeting register with agenda/preparation notes
- Browser notification permission test
- JSON backup export/import
- PWA manifest, service worker and installable app shell
- Responsive Android-friendly interface

## Important limitations
- Data is stored in `localStorage` in this browser on this device. It is not cloud-synchronised.
- No Gmail or Google Calendar OAuth integration is included yet.
- No WhatsApp integration is included.
- Browser notifications are not a dependable scheduled reminder system when the app is closed. Push notifications need a server-side push service and user subscription.
- Do not store highly sensitive personal, health, financial or confidential institutional information in this prototype.
- The app does not send email, change calendar events or contact anyone.

## Deploy quickly
This is a static site. You can deploy the folder to any static host that supports HTTPS.

### GitHub Pages
1. Create a new GitHub repository named `pelo`.
2. Upload the contents of this folder to the repository root.
3. In repository Settings → Pages, choose deploy from branch, select `main` and `/ (root)`.
4. Wait for the Pages URL, then open it in Chrome on Android.
5. Chrome menu → Add to Home screen / Install app.

### Netlify or Cloudflare Pages
Create a new static-site project and upload this folder (or connect its Git repository). No build command is required; publish directory is `.`.

## Local test
Serve this folder from a local HTTP server (not `file://`) and open it in a modern browser. Service workers and install prompts require a secure context (HTTPS or localhost).

## Before production use
1. Add authentication and secure server-side storage.
2. Implement Google OAuth using the minimum required scopes.
3. Store refresh tokens only server-side; never place client secrets in browser code.
4. Add explicit per-action approval for email sending, calendar writes and RSVP.
5. Add audit logs, session controls, rate limiting, backups and recovery.
6. Add a proper push notification service and opt-in subscriptions.
7. Threat-model untrusted email content, links, attachments and prompt injection before enabling AI actions.

## Product principle
**Pelo recommends. Ben decides. Pelo executes only after approval.**

## Brain connection and private testing

The Worker uses OpenAI's Responses API. `GET /api/health` only verifies whether
the secret is present; an actual reply from `POST /api/chat` is required to
verify provider connectivity.

Before enabling a paid working API connection or releasing this branch:

1. In Cloudflare Workers & Pages, open the `pelo` Worker. Enable Cloudflare
   Access for all traffic (including production and preview URLs), restricting
   access to authorised account members. Verify a signed-out visitor is denied
   access to both the site and API. Do not expose a paid API endpoint publicly.
2. Check the active Worker version has the encrypted `OPENAI_API_KEY` secret.
   Never commit the key or enter it into the browser app. The optional
   `OPENAI_MODEL` variable defaults to `gpt-6-luna`.
3. Verify the API project has model access and available API credits or billing.
   ChatGPT subscriptions and API billing are separate. Do not enable automatic
   recharges or change spending without the owner's approval.
4. In the Cloudflare dashboard, check Observability (or Logs) for the
   latest failing invocation. Look for the status and classified error code.
5. Run `node --test tests/brain.test.mjs` locally; these tests mock OpenAI and
   do not use credits or secrets. Then, with deployment approval, deploy the
   branch, refresh the browser, sign in, and send one harmless test message.
6. Confirm that Pelo returns actual model output. Only then describe the
   connection as operational. Chat history remains local to this device and recent
   messages are sent to OpenAI when you submit. `store:false` disables saving
   the response as API application state, not all API retention.

Cloudflare Access is a separate dashboard configuration, not implemented by
these source changes. This is still a private single-user prototype, not a
production multi-user authentication or budget enforcement system.
