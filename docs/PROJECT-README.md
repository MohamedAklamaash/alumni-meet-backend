# Alumni Meet

`alumni-meet-backend` is NestJS, Prisma, Postgres, Redis (BullMQ) and optional Keycloak. `alumini-meet-frontend` is Vite, React 19 and Tailwind v4.

## Run locally

    cd alumni-meet-backend && cp .env.example .env        # set JWT_SECRET and ADMIN_EMAILS
    docker compose up -d --build                           # db, redis, api on :5000 (migrated + seeded)
    docker compose --profile sso up -d                     # optional: Keycloak on :8080 (about 1 GB RAM)
    cd ../alumini-meet-frontend && cp .env.example .env.local
    npm install --legacy-peer-deps && npm run dev          # :5173

Without `RESEND_API_KEY`, emails are not sent: the worker logs them, and OTPs appear in `docker compose logs api`.
Leave `VITE_KEYCLOAK_URL` empty in `.env.local` to hide the SSO button.

## How the backend works

**Auth.** Two parallel ways in, both ending in the same 7-day app token, so guards and roles never change.
- Email and password with a 6-digit email OTP. Codes live in Redis for 10 minutes, are stored hashed, allow 5 attempts, and can be resent every 30 seconds.
- Single sign-on through Keycloak. The browser does the PKCE login, then `POST /auth/sso/exchange` swaps the Keycloak token for an app token. The backend checks the signature and issuer through JWKS, `azp`, and `email_verified`. It links to an existing account by email, or creates one.

**Roles.** Never taken from the request. `ADMIN_EMAILS` gives `SUPERUSER`. For SSO users, the Keycloak realm roles `alumni-admin` and `alumni-staff` map to `SUPERUSER` and `STAFF`. Roles only go up on login, never down.

**Password reset.** `POST /auth/forgot-password` then `POST /auth/reset-password`. It always answers the same way, so it does not reveal which emails exist, and it never touches the password until the code is verified.

**Email.** Every email goes through a BullMQ queue, so requests return immediately. Retries use exponential backoff (5 attempts, `MAIL_ATTEMPTS` and `MAIL_BACKOFF_MS`). Timeouts, 429s and 5xx are retried. A 4xx from Resend, such as a bad API key, is not. When an OTP email finally fails, the user gets `needsManualVerification = true` (staff list: `GET /auth/needs-attention`) and can request a fresh code with `POST /auth/resend-otp`. Celery is Python, so BullMQ is the Node equivalent here.
Templates are React Email components in `alumni-meet-backend/src/mail/templates`: OTP (verify and reset), welcome after the profile is completed, and event registration. Event wording comes from `EVENT_*` and `SPECIAL_EDITION` in `.env`.

## Google and other identity providers

1. In Google Cloud Console, create an OAuth client (Web). Add the redirect URI `<KC_PUBLIC_URL>/realms/alumni/broker/google/endpoint`. Locally that is `http://localhost:8080/realms/alumni/broker/google/endpoint`.
2. Run `./keycloak/add-idp.sh google <client-id> <client-secret>` from `alumni-meet-backend`.
3. Set `VITE_KEYCLOAK_IDP_HINT=google` in the frontend env so the button skips Keycloak's own login form.

Other providers use the same script with a different provider id (`github`, `microsoft`, `facebook`). You can also add them in the Keycloak admin console, realm `alumni`.
Keycloak admin console: `http://localhost:8080`, user `admin`. Change `KEYCLOAK_ADMIN_PASSWORD` before exposing it.

**Keycloak look and feel.** `keycloak/themes/alumni/login`: `resources/css/alumni.css` is the styling, `resources/img/crest.png` is the logo, `campus.webp` is the backdrop, and `messages/messages_en.properties` holds the wording. Edits show up on refresh in dev mode. Keycloak's own emails (such as its password-reset link) use Keycloak's default template.

## Roles and routes

Staff-only API routes: `/auth/allusers`, `/auth/needs-attention`, `/events/songs`, `/events/eventmemberscount`, `/events/user/course`, `POST|PUT|DELETE /events`.

## Content and images

Event copy, date, venue, contacts and the hero image live in `alumini-meet-frontend/src/content/event.ts`.
New photos: drop originals into `originals/site/` or `originals/gallery/`, then run `npm run images`.

## Deploy

Backend, on the laptop:
1. In `.env`: set `RESEND_API_KEY` and `MAIL_FROM` (a sender on a domain verified in Resend), a long `JWT_SECRET`, `CORS_ORIGINS=https://<vercel-domain>`, `APP_URL=https://<vercel-domain>`, `APP_ORIGIN=https://<vercel-domain>`, and a real `POSTGRES_PASSWORD`.
2. Create a Cloudflare Tunnel with two public hostnames: `api.<domain>` to `http://api:5000` and, if you use SSO, `auth.<domain>` to `http://keycloak:8080`. Put its token in `TUNNEL_TOKEN`.
3. For SSO set `KC_PUBLIC_URL=https://auth.<domain>`, `KEYCLOAK_ISSUER=https://auth.<domain>/realms/alumni`, and change the Keycloak admin password.
4. `docker compose --profile sso --profile tunnel up -d --build`. Containers restart on boot. Disable sleep and lid-close suspend.
5. Nightly backup via cron: `docker compose --profile backup run --rm backup` writes to `./backups`. Copy that folder off the laptop. Redis holds only short-lived codes and the mail queue.

Frontend, on Vercel: set `VITE_API_BASE_URL=https://api.<domain>` and, for SSO, `VITE_KEYCLOAK_URL=https://auth.<domain>`, `VITE_KEYCLOAK_REALM=alumni`, `VITE_KEYCLOAK_CLIENT_ID=alumni-web`, `VITE_KEYCLOAK_IDP_HINT=google`. These are baked in at build time, so redeploy after changing them.

Keycloak runs in `start-dev` mode here, which is fine at this scale but not hardened. If it starts swapping on the old laptop, skip the `sso` profile and use email login only.

## Admin accounts (CLI)

Organisers are created from the command line, never through public signup:

```bash
cd alumni-meet-backend
docker compose exec api node scripts/create-admin.js you@example.com "Your Name"          # SUPERUSER, prompts for a password
docker compose exec api node scripts/create-admin.js staff@example.com "Staff" --staff    # STAFF
```

Running it again for an existing email promotes that account and resets its password. Admins and staff land on `/admin` after signing in, where "Download all (Excel)" exports the summary, alumni, event participants and songs as one workbook.

## SEO and performance

- Set `VITE_SITE_URL` to the public UI URL before building; it feeds the canonical link, Open Graph tags, `robots.txt` and `sitemap.xml`.
- The landing page is served at `/` with an HTML shell, Event JSON-LD, self-hosted preloaded fonts (Fraunces, Figtree) and responsive WebP images (`npm run images`). Regenerate the share image with `node scripts/og-image.mjs`.
- Update the event date in `index.html` (meta and JSON-LD) together with `src/content/event.ts`.
