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

- API calls use **axios** (`lib/api.ts`): one server-side instance with the base URL from `API_URL` and a 15 s
  timeout. `apiFetch()` wraps it and turns errors into `ApiError` (message, field errors, `code`).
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

### ERP modules

| Route | API | Permission |
| ----- | --- | ---------- |
| `/products`, `/products/new`, `/products/[id]` | `/api/products` (+ `by-code` barcode lookup) | `inventory.view` / `inventory.manage` |
| `/stock`, `/stock/low`, `/stock/movements` | `/api/stock/levels`, `/low`, `/movements` | `inventory.view` |
| `/stock/adjust` | `POST /api/stock/adjustments` (opening stock + adjustments) | `stock.adjust` |
| `/stock/transfer` | `POST /api/stock/transfers` | `stock.transfer` |
| `/warehouses` | `/api/warehouses` | `inventory.view` / `inventory.manage` |
| `/catalog` | `/api/categories`, `/api/units` | `inventory.view` / `inventory.manage` |
| `/customers`, `/customers/[id]`, `/customers/payments` | `/api/customers` (statement, payments, void, adjustments) | `customers.*` |
| `/suppliers`, `/suppliers/[id]`, `/suppliers/payments` | `/api/suppliers` (same screens as customers) | `suppliers.*` |
| `/purchases/orders` (+ `new`, `[id]`, `[id]/edit`) | `/api/purchases/orders` (approve, cancel, close, "Receive goods" → draft bill) | `purchases.view` / `purchases.manage` |
| `/purchases/bills` (+ `new`, `[id]`, `[id]/edit`) | `/api/purchases/bills` (save draft / save & post, post, void, delete draft) | `purchases.manage`; posting & voiding need `purchases.post` |
| `/purchases/returns` (+ `new?billId=`, `[id]`) | `/api/purchases/returns` | creating needs `purchases.post` |
| `/users` | `/api/users` | `users.view` / `users.manage` |
| `/roles`, `/roles/new`, `/roles/[id]` | `/api/roles` | `roles.view` / `roles.manage` |
| `/company` | `/api/tenant`, `/api/tenant/subscription` | rename needs `tenant.manage` |

- Pages check the user's permissions first and show "No access" instead of calling the API; write buttons are disabled
  (with the reason on hover) when the role lacks the permission or the subscription has expired.
- All writes go through server actions in `app/actions/erp.ts`; API validation errors appear on the matching field.
- Customers and suppliers share one implementation (`components/erp/party/*`), configured by `lib/party.ts`.

### Client state (Redux Toolkit)

Pages still load data on the server and save through server actions. Redux (`lib/store/`) holds browser-side state only:

| Slice | What it holds | Used by |
| ----- | ------------- | ------- |
| `session` | The signed-in user, permissions and subscription, synced from the server by `<SessionSync>` | `selectCan`, `selectIsReadOnly`: dialogs, forms and confirm buttons disable writes when the subscription has expired |
| `ui` | Mobile menu state and toast notifications | `AppFrame`, `<Toaster>`; dialogs and confirm buttons show a toast after a successful save |
| `drafts` | Unposted stock adjustment / transfer lines | `/stock/adjust`, `/stock/transfer`; saved to localStorage **per user**, cleared after posting and on sign-out |

- The store is created per tab in `<StoreProvider>` (root layout), never as a module singleton.
- Use the typed hooks from `lib/store/hooks.ts` (`useAppSelector`, `useAppDispatch`).
- Don't create random values (`nanoid()`, `Math.random()`) while the store is being built: Next.js prerenders client
  components and rejects them. That is why drafts persistence is a plain middleware, not RTK's listener middleware.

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
