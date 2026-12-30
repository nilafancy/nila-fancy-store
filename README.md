# NILA FANCY STORE

<p align="center">
  <img src="public/images/nila-logo.png" alt="NILA FANCY STORE Logo" width="110" />
</p>

<p align="center"><strong>Shop • Shine • Smile</strong></p>

Complete production-ready **E-Commerce Storefront + Retail POS Billing + Admin Management Platform + Android App** built with **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Supabase PostgreSQL**, **Cloudinary**, and **Cloudflare Workers**.

---

## Live Links & Android App

| Link | Purpose |
| :--- | :--- |
| **[Open Live Store](https://nila-fancy-store.prakash-637.workers.dev/)** | Original online shopping boutique |
| **[Open 3D Boutique (White & Dark Pink)](https://nila-fancy-store.nilafancystore.workers.dev/)** | Real-time Three.js WebGL2 3D diamonds & crystal hearts storefront |
| **[Retail POS Billing](https://nila-fancy-store.prakash-637.workers.dev/admin/pos)** | Barcode scanner, thermal/A4 receipts & WhatsApp bills |
| **[Admin Panel](https://nila-fancy-store.prakash-637.workers.dev/admin)** | Dashboard, products, pricing, orders, inventory, staff RBAC & audit logs |
| **[Download Android APK 3D (`nila-fancy-store-3d.apk`)](https://nila-fancy-store.nilafancystore.workers.dev/nila-fancy-store-3d.apk)** | New signed **NILA FANCY 3D** app (`v2.0.0`, 546 KB, Android 7.0–15, WebGL2) |
| **[GitHub 3D APK (`releases/nila-fancy-store-3d.apk`)](releases/nila-fancy-store-3d.apk)** | Signed 3D APK stored in GitHub (`v2.0.0-3d`, SHA-256 `50d47071...`) |
| **[Download Original APK (`nila-fancy-store.apk`)](https://nila-fancy-store.prakash-637.workers.dev/nila-fancy-store.apk)** | Original **NILA FANCY STORE** app (`v1.0.0`, 558 KB) |
| **[GitHub Original APK (`releases/nila-fancy-store.apk`)](releases/nila-fancy-store.apk)** | Signed original APK stored in GitHub (`v1.0.0`, SHA-256 `7f29441f...`) |
| **[GitHub Pages Launcher (`docs/`)](https://nilafancy.github.io/nila-fancy-store/)** | Public app launcher & QR portal *(enable in Settings → Pages → `gh-pages` branch on a public repo)* |

---

## Key Features

- **Customer Online Storefront**: Home, Shop, Categories, Product Details (multi-image gallery & variants), Wishlist, Cart, Guest & Account Checkout, Customer Login/Register, My Account, Order Tracking, About, and Contact.
- **Admin Panel (`/admin`)**:
  - Server-side scrypt password hashing, HMAC-SHA256 HTTP-only session cookies, 12-hour expiration, login rate limiting (5 attempts / 15 min), RBAC (`super_admin`, `manager`, `cashier`, `staff`), credential updater, and audit logs.
  - **Initial Demo Admin Credentials** (change immediately after login!):
    - Username: `ADMIN`
    - Password: `1234`
- **Live Business Dashboard**: 12 real-data KPI cards, 6 Recharts visualizations (Daily Revenue, Monthly Revenue, Sales by Category, Online vs POS, Best-Selling Products, Payment Methods), date range presets (Today, Yesterday, Week, Month, Year, Custom).
- **Product & Category Management**: Add/edit/archive products, multi-image uploads & deletion (Cloudinary WebP), variations, SKU, barcode, GST %, purchase price, discounts, minimum stock alerts, Excel/CSV import & export.
- **Payment Management**: Configure UPI ID, custom QR upload or auto-generated dynamic UPI QR, enable/disable UPI QR, Cash on Delivery, and Pay at Store. Manual UPI orders remain `verification_pending` until admin explicitly approves or rejects.
- **Retail POS Billing (`/admin/pos`)**: Barcode scanner support, SKU/name search, cart, discount, configurable GST override, Cash / UPI / Split payment, cash received & balance return, atomic stock deduction, and **58mm thermal / 80mm thermal / A4 / PDF invoices**.
- **Inventory & Purchases (`/admin/inventory`)**: Stock in/out/adjustments, suppliers, purchase orders (auto stock-in), low-stock alerts, stock movement ledger, negative inventory protection.
- **Reports & Exports (`/admin/reports`)**: Sales, product sales, category sales, GST summary, gross profit, inventory valuation, customer spend, payment methods, and returns exported to Excel (`.xlsx`), CSV, and PDF.
- **Website CMS (`/admin/content`)**: Edit announcement bar, hero banner & copy, promo banner, about page, and footer live.
- **Money Precision**: All monetary values are stored in **integer paise** (`₹1.00 = 100 paise`).

---

## Technology Stack

- **Frontend**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend**: Next.js Server API Routes, Zod validation, ExcelJS, jsPDF
- **Database**: Supabase PostgreSQL + Row Level Security + Atomic RPC Transactions
- **Media Storage**: Cloudinary (signed server-side uploads, automatic WebP delivery, secure deletion)
- **Hosting**: Cloudflare Workers (`@opennextjs/cloudflare`) + GitHub Pages launcher (`docs/` / `gh-pages`)
- **Android App**: Native WebView wrapper (`android/`, signed APK)
- **Source Control**: GitHub

---

## Environment Variables

Copy `.env.example` to `.env.local` and populate all values:

| Variable | Visibility | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Supabase service role key (never expose to browser) |
| `CLOUDINARY_CLOUD_NAME` | Server-only | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Server-only | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | **Server-only** | Cloudinary API secret (never expose to browser) |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical URL (e.g. `https://nilafancystore.vercel.app`) |
| `SESSION_SECRET` | **Server-only** | Random 32+ byte secret (`openssl rand -hex 32`) |

> **Local dev note**: When `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are unset locally, the app uses a persistent local store (`.data/nila-store.json`) and local upload folder (`public/uploads/`, both gitignored) so all flows can be tested end-to-end before connecting live Supabase and Cloudinary accounts. Production on Vercel requires real Supabase & Cloudinary credentials.

---

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Visit:
- Online Store: `http://localhost:3000`
- Admin & POS Portal: `http://localhost:3000/admin`

---

## Supabase Database Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run these migrations in order:
   1. `supabase/migrations/0001_initial_schema.sql` (19 core tables + indexes + integer paise)
   2. `supabase/migrations/0002_rls_policies.sql` (Row Level Security)
   3. `supabase/migrations/0003_functions_triggers.sql` (Triggers + atomic stock/order RPCs)
3. Run the TypeScript seed script to create the hashed `ADMIN` / `1234` account plus initial catalog, suppliers, settings, and CMS content:

```bash
NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/seed-supabase.ts
```

4. Immediately sign in to `/admin` and change the default password under **Settings & Security**.

---

## Cloudinary Setup

1. Create an account at [cloudinary.com](https://cloudinary.com).
2. Copy `Cloud Name`, `API Key`, and `API Secret` from the Cloudinary Dashboard into `.env.local` and Vercel Environment Variables.
3. All uploads go through server-side signed endpoints (`/api/upload` and `/api/cloudinary/sign`) enforcing MIME allow-list, 5 MB file size limit, automatic WebP delivery, and authenticated deletion.

---

## GitHub Upload Instructions

```bash
git init
git add .
git commit -m "Initial commit: NILA FANCY STORE e-commerce, POS & admin platform"
git branch -M main
git remote add origin https://github.com/<your-username>/nila-fancy-store.git
git push -u origin main
```

---

## Vercel Deployment Guide

1. Push the repository to GitHub (confirm `.env.local` is NOT committed).
2. Go to [vercel.com/new](https://vercel.com/new) and import `nila-fancy-store`.
3. Keep the default **Next.js** framework preset (`npm run build`).
4. Add all environment variables from `.env.example` in **Project Settings → Environment Variables**.
5. Set `NEXT_PUBLIC_SITE_URL` to your production domain (e.g. `https://nilafancystore.vercel.app`).
6. Click **Deploy** and verify:
   - Storefront loads with seeded categories & products.
   - `/admin/login` signs in and redirects to dashboard.
   - Image uploads save to Cloudinary (`res.cloudinary.com`).
   - Online checkout, UPI QR verification, and POS billing create real rows in Supabase.

---

## Production Checklist

- [ ] Changed default `ADMIN` / `1234` password
- [ ] Set strong random `SESSION_SECRET` (32+ bytes)
- [ ] Ran migrations `0001`–`0003` on Supabase PostgreSQL
- [ ] Confirmed RLS is enabled on all tables
- [ ] Configured Cloudinary credentials on Vercel
- [ ] Updated Store UPI ID, Payment QR image, GSTIN, Address, Phone & WhatsApp
- [ ] Verified `npm run build` succeeds with zero errors
