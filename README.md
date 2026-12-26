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

For a new Supabase project, first run the files in `supabase/migrations` in the Supabase SQL
Editor, in order: 001, 002, then 003.

## Add many products with Excel

In the admin, open Products > Import from Excel. Download the template, fill it in, then upload
it. The rules for the rows are in `src/lib/productImport.js`. Photos are added on each product
after the import, up to five per product.

## See what each admin did

In the admin, open Activity. The database records every add, change, delete and Excel import by
itself, using the triggers in `supabase/migrations/003_admin_activity.sql`. Admins can read the
list but cannot edit it.

## Put changes online

Cloudflare builds and publishes the `main` branch every time it changes. Work on a new branch,
run `npm run lint` and `npm run build`, then merge the branch with a pull request.

| Cloudflare setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Deploy command | `npm run deploy` |
| Build variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
