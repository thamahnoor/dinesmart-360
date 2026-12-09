# DineSmart 360

**Restaurant QR Ordering and Kitchen Display System**
ICT Lab Project, BS Computational Mathematics with AI, Bahria University Islamabad, Fall 2026

| Member | Enrollment | Responsibilities |
|---|---|---|
| Mahnoor Fatima | 01-172262-016 | Customer interface, digital menu, QR ordering, cart, order tracking, split bill |
| Hala Zainab | 01-172262-011 | Kitchen display, waiter dashboard, admin dashboard, menu management, daily sales reports |

Shared: database, authentication, testing, documentation, deployment.

**Live site:** _add the Vercel link here after deployment_

## What it does

1. Each table has its own QR code (`qr.html`). Scanning it opens `menu.html?table=N`.
2. The customer browses the menu, adds dishes to the cart and places the order.
3. The order appears instantly on the kitchen display (`kitchen.html`).
4. The customer follows progress on `track.html`: received → preparing → ready → served.
5. The customer can call a waiter, request the bill and split it equally or item by item (`bill.html`).
6. Waiters see table calls and ready orders (`waiter.html`); the admin manages everything (`admin.html`).

## Pages

| Page | Who | Status |
|---|---|---|
| `index.html` | everyone | done |
| `menu.html` | customer | done |
| `track.html` | customer | done |
| `bill.html` | customer | done |
| `qr.html` | admin | done |
| `login.html` | staff | done |
| `kitchen.html` | kitchen | starter (Hala) |
| `waiter.html` | waiter | starter (Hala) |
| `admin.html` | admin | to do (Hala) |

## Tech

HTML, CSS, JavaScript · Supabase (PostgreSQL, Auth, Realtime) · QRCode.js · Chart.js · GitHub · Vercel

## Project structure

```
css/style.css        light theme for every page
js/config.js         Supabase URL + anon key (empty = demo mode)
js/db.js             all database calls (Supabase or demo localStorage)
js/utils.js          shared helpers, table session
js/cart.js           shopping cart
js/menu.js           menu page
js/track.js          order tracking + waiter call
js/bill.js           bill + split bill
js/qr.js             table QR codes
js/staff.js          staff login guard
js/seed.js           demo menu data
supabase/schema.sql  database tables, security rules, seed data
```

## Run it locally

No build step. Either open `index.html` in the browser, or (better) run a tiny local server from the project folder:

```
npx serve .
```

Without Supabase keys the site runs in **demo mode** (data saved in the browser only). Open the menu in one tab and the kitchen in another to see live updates.

## Connect Supabase

1. Create a free project at supabase.com.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and run it.
3. Open **Project Settings → API**, copy the **Project URL** and **anon public** key into `js/config.js`.
4. Create staff users in **Authentication → Users**, then add a row for each in the `profiles` table (see the end of `schema.sql`).

## Deploy to Vercel

1. Sign in to vercel.com with GitHub.
2. **Add New → Project**, pick this repository, keep the defaults (no framework, no build command) and deploy.
3. Every push to `main` redeploys automatically.

## Demo accounts

_Add after creating the staff users in Supabase:_

| Role | Email | Password |
|---|---|---|
| Admin | | |
| Kitchen | | |
| Waiter | | |

## Team workflow

- Pull before you start: `git pull`
- Commit small, clear steps: `git add . ; git commit -m "Add sales chart to admin"`
- Push when done: `git push`
