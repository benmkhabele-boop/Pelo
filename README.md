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
