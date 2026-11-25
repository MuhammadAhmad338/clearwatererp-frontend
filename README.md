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

| Route        | Purpose                                      |
| ------------ | -------------------------------------------- |
| `/login`     | Sign in (`POST /api/auth/login`)             |
| `/register`  | Sign up a company (`POST /api/auth/register`) |
| `/dashboard` | Company, plan, role and permissions (`GET /api/auth/me`) |
| `/account`   | Profile + change password (`POST /api/auth/change-password`) |
| `/logout`    | Clears the session cookie                    |
