# FreshMate LK — Web application

A Vite + React application packaged from the supplied FreshMate LK TSX source. It includes the existing Sri Lankan B2B produce marketplace and operations portals, demo sandbox, Supabase auth/data client, and SQL schema modal.

## Run locally

1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Run `npm run dev` and open the local URL printed by Vite.
4. For a production bundle run `npm run build`; deploy the generated `dist/` folder to a static host.

## Demo mode

On the sign-in screen choose the sandbox/demo entry. The app includes clearly marked sample records for demonstration. Sandbox actions are not production records and should not be treated as live orders or inventory.

## Supabase setup

The supplied source already contains a Supabase project URL and publishable/anon key as defaults. You can override them by creating `.env` from `.env.example`. In the app, open the database setup modal and copy the included SQL schema into the Supabase SQL editor, then execute it before using live accounts.

**Important security review before production:** the supplied SQL migration enables RLS but its policies grant broad access to every authenticated user on many tables. That is not tenant isolation. Replace those policies with role- and row-scoped policies (for example, `auth.uid() = profiles.id`, and ownership checks through `shop_id`, `supplier_id`, or the related profile) before storing real customer, supplier, order, or delivery data. Do not put a Supabase service-role key in this frontend. Also configure email confirmation, password recovery URLs, storage bucket policies, backups, and production monitoring in Supabase.

## Environment variables

See `.env.example`. Only a Supabase publishable/anon key belongs in browser code; never expose service-role or other secret keys.
