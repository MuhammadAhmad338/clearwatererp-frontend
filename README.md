# ClearwaterERP — Frontend

Next.js 16 (App Router, Cache Components) + Tailwind CSS v4 frontend for the ClearwaterERP .NET API.

## Getting started

```bash
cp .env.local.example .env.local   # set API_URL if the API isn't on http://localhost:5089
npm install
npm run dev
```

Start the API first (`dotnet run` in `ClearwaterERP.Api`), then open http://localhost:3000.

## How auth works

- The browser never talks to the API directly. Server Actions (`app/actions/auth.ts`) and Server Components call it
  from the Next.js server, so the API needs no CORS setup.
- The JWT from `/api/auth/login` / `/api/auth/register` is stored in an **httpOnly** cookie (`cw_session`) that expires
  with the token (`lib/session.ts`).
- `proxy.ts` does optimistic redirects based on whether the cookie exists. The real check is `getCurrentUser()` in
  `lib/auth.ts`, which calls `/api/auth/me`. If the API says 401, the user goes to `/logout?reason=expired`, which clears
  the cookie.
- Sidebar items are filtered by the permissions from `/api/auth/me` (`lib/nav.ts`).

| Route              | Purpose |
| ------------------ | ------- |
| `/login`           | Sign in (`POST /api/auth/login`) |
| `/register`        | Self sign-up, or a "contact us" panel while the API has `Registration:Enabled = false` |
| `/change-password` | Forced after signing in with a temporary password (`mustChangePassword`) |
| `/dashboard`       | Company, plan, paid-until, plan usage and permissions |
| `/account`         | Profile + change password |
| `/logout`          | Clears the session cookie |

### Subscriptions

- A banner shows when the subscription ends within 7 days, and a red read-only banner once it has expired
  (`subscriptionStatus === "Expired"`). Writes are rejected by the API with `code: "subscription_expired"`.
- The "Contact us / Renew" links use `Platform:SupportWhatsApp` (or `Platform:SupportEmail`) from the API's
  appsettings via `GET /api/public/config`. Until one is set, the pages just say "contact us".

## Platform admin (`/admin`)

Your own console as the software owner. It has a separate login and cookie (`cw_admin_session`); the admin token only
works on `/api/admin/*`. Dev login: `admin@clearwater.local` / `DevAdminPassw0rd!` (seeded by the API).

| Route                  | Purpose |
| ---------------------- | ------- |
| `/admin/login`         | Admin sign in |
| `/admin`               | All companies: search, filter by status, "expiring in 7 days" |
| `/admin/tenants/new`   | Create a company + owner login; shows the temporary password once with a ready-to-send WhatsApp message |
| `/admin/tenants/[id]`  | Change plan / renew paid-until / notes, switch the company off or on, reset a user's password |

Typical flow: the customer messages you and pays → create the company in `/admin/tenants/new` → copy the message to
WhatsApp → they sign in and must choose their own password → renew later from the company page.
