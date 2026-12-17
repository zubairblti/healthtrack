# Current application routes

| Route | Behavior |
| --- | --- |
| `/api/auth/[...nextauth]` | Auth.js credential sign-in, session, CSRF and sign-out endpoints |
| `GET /api/account/export` | Download a signed-in user's records as JSON with private, no-store caching |
| `POST /api/reports` | Create an owned report from a same-origin authenticated multipart form, with an optional validated original |
| `GET /api/reports/files/:fileId` | Download an owned original. Use `?preview=1` for an authenticated image preview or first-page PDF raster |

Account, profile, report and food forms use authenticated Server Actions where appropriate. A resource ID does not grant access. The server scopes health records and private files to the authenticated owner. The account export omits credential hashes, tokens and internal storage keys. Medical originals are available from the authorized file route.

Set `NEXTAUTH_SECRET` to a unique random value of at least 32 bytes and `NEXTAUTH_URL` to the application's canonical origin. Use HTTPS in production. Password recovery is optional locally. Set `RESEND_API_KEY` and `HEALTHTRACK_EMAIL_FROM` using a verified sending domain. A reset sends the recipient address and a short-lived link to the configured email service. Disable click tracking for the sending domain and verify a real delivery before production. The browser submits the token from a URL fragment, and the database stores its hash. No real email was sent during the local tests. [Resend email API](https://resend.com/features/email-api)
