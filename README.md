# PizzaHub Client

Next.js App Router frontend for PizzaHub Assignment 9.

## Features
- Better Auth email/password and optional Google OAuth (Google registrations default to Customer; Vendor signup uses the explicit role form and requires a restaurant/business name, enforced server-side).
- Public role assignment is allow-listed to customer/vendor: sign-up can never create an admin or a pre-set subscription, and profile updates strip protected fields (`role`, `isBlocked`, `subscriptionPlan`, `subscriptionExpiresAt`). Admins are created only by the seed script below.
- Menu item detail pages are viewable without an account; placing an order still requires a customer session (enforced by the API).
- Vendor/customer role onboarding and role dashboards.
- Public approved menu catalogue with search, category/location filters, price sorting and pagination.
- Vendor menu submission with ImgBB uploads; customer order requests; admin review.
- Stripe Premium subscription redirect and webhook-driven status display.
- Responsive layout, theme toggle, toast messages and order status history UI.

## Stack
Next.js 16, React 19, TypeScript, Tailwind CSS 4, Better Auth + MongoDB adapter + JWT plugin, Framer Motion dependency, React Hook Form, Zod, Recharts, Sonner, Lucide and ShadCN-style reusable Radix/CVA UI primitives.

## Setup
1. Install Node.js 20.9+ (Node 22 LTS recommended).
2. `cp .env.example .env.local` (Windows: `Copy-Item .env.example .env.local`).
3. Fill `MONGODB_URI`, `MONGODB_DB_NAME`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_API_URL`, and optional Google credentials.
4. `npm install` then `npm run dev`.
5. Open `http://localhost:3000`.

## Environment variables
See `.env.example`. Never expose `BETTER_AUTH_SECRET`, Google client secret or MongoDB URI through `NEXT_PUBLIC_*`. The same MongoDB database must be used by the API server.

## Google OAuth
Create a Google OAuth Web application. Add `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Configure the production callback URI after deployment.

## Admin bootstrap
Run from this directory after setting `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` in `.env.local`: `npm run seed:admin`. The script creates or securely promotes the named account. Do not commit `.env.local`.

## Editable placeholders
Update the footer contact email and social profile links in `src/components/footer.tsx` before public submission. They currently point to generic placeholder destinations.

## Deployment
Deploy this app to Vercel. Configure all server-only and public environment values in Vercel. `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` must use the production origin. Add the production Google callback URL. Point `NEXT_PUBLIC_API_URL` to the deployed Express API.

## Testing / verification
```
npm run lint        # ESLint (0 errors expected)
npm run typecheck   # tsc --noEmit
npm run build       # production build
```
There are no automated unit-test scripts in this repo; verify sign-up/sign-in, menu search, ordering and Stripe return flows against a running client+server with your own MongoDB (see above).

## Troubleshooting
- `POST /api/auth/sign-up/email 500` after editing `.env.local`: restart the dev server. Env changes are cached in the running process (including the pooled MongoDB client); a stale client/socket can fail with DNS (`querySrv ECONNREFUSED`) errors even when a fresh MongoDB connection succeeds. The client DB helper also recreates its cached client when `MONGODB_URI` changes during hot reload.
- Vendor sign-up returns `400`: restaurant/business name is required for vendor accounts, and passwords need 6+ characters with one uppercase and one lowercase letter.

## Notes
The app requires a reachable MongoDB deployment and Express API. Without credentials the sign-in and business data requests cannot complete. Stripe activation is not performed by the success URL; it is performed only by the API's verified Stripe webhook.
