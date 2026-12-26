# BGC Directory

Directory of businesses, products and services in Guiguinto, Bulacan. Visitors browse
without an account. Only admins can add or change data, at `/admin`.

Built with React and Vite. The data, images and admin login are in Supabase. The website is
hosted on Cloudflare Workers.

## Run it on your computer

1. Install Node.js 22.12 or newer.
2. Run `npm install`.
3. Copy `.env.example`, name the copy `.env.local`, and fill in the two Supabase values.
4. Run `npm run dev` and open http://localhost:5173.

For a new Supabase project, first run `supabase/migrations/001_initial_schema.sql` in the
Supabase SQL Editor.

## Put changes online

Cloudflare builds and publishes the `main` branch every time it changes. Work on a new branch,
run `npm run lint` and `npm run build`, then merge the branch with a pull request.

| Cloudflare setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Deploy command | `npm run deploy` |
| Build variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
