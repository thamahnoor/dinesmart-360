# DineSmart 360

### Restaurant QR Ordering and Kitchen Display System

Scan the QR code on your table, order from your phone, and watch your food go from the kitchen to your table. No waiting for a menu and no shouting for the waiter.

> ICT Lab Project · BS Computational Mathematics with AI · Bahria University Islamabad · Fall 2026

**Live site:** _coming soon (Vercel link goes here)_  
**Project guide (PDF):** [docs/DineSmart360_Guide.pdf](docs/DineSmart360_Guide.pdf)

---

## Team

| Member | Enrollment | Owns |
|---|---|---|
| **Mahnoor Fatima** | 01-172262-016 | Customer interface, digital menu, QR ordering, shopping cart, order tracking, split bill |
| **Hala Zainab** | 01-172262-011 | Kitchen display, waiter dashboard, admin dashboard, menu management, daily sales reports |

Shared by both: database, authentication, testing, documentation, deployment.
Hala's step-by-step guide is in [docs/PARTNER_GUIDE.md](docs/PARTNER_GUIDE.md).

---

## Features

### Customer (done)
- **QR-based ordering:** every table has its own QR code that opens the menu for that table.
- **Digital menu:** categories, search, prices, descriptions and preparation time.
- **Shopping cart:** change quantities, add a note for the kitchen, 5% service tax, estimated preparation time.
- **Live order tracking:** received → preparing → ready → served, updating without refreshing.
- **Waiter call:** call a waiter, ask for water or cutlery with one tap.
- **Split bill:** split equally, or tap who shared each dish and split by items. Printable receipt.

### Extras from the proposal (done)
- **Smart recommendations:** the cart suggests dishes, learned from what is often ordered together, plus simple meal rules (bread with curry, a drink, a dessert).
- **Budget meals:** enter a budget and the number of people, and get complete meal ideas that fit, with one tap to add them to the cart.
- **Estimated preparation time:** shown on every dish and for the whole cart.
- **Digital receipt:** receipt number, share, send by WhatsApp or email, or download.
- **Ratings and feedback:** customers rate each served order (1–5 stars) with an optional comment, stored in the `feedback` table.
- **Dark and light mode:** toggle in the header on every page.

### Staff
- **Staff login** with roles: kitchen, waiter, admin (done)
- **Kitchen display:** new, preparing and ready columns (starter version, Hala to finish)
- **Waiter dashboard:** table calls and ready-to-serve orders (starter version, Hala to finish)
- **Admin dashboard:** menu, tables, staff, daily sales report with Chart.js (to do, Hala)

### Design
- Clean **light theme** (cream background, white cards, green and orange accents) plus a **dark mode** toggle in the header; the choice is remembered and follows the device setting on first visit
- Works on phones (customers) and big screens (kitchen)

---

## How it works

```
 Customer phone                 Database (Supabase)               Staff screens
 ─────────────                 ───────────────────               ─────────────
 scan QR  ──► menu.html
 add to cart
 place order ─────────────►  place_order() checks prices
                              saves order + items  ──realtime──►  kitchen.html (new order)
                                                                  kitchen: Start preparing / Mark ready
 track.html  ◄──realtime───  order status changes  ◄───────────  waiter.html: Mark served
 call waiter ─────────────►  waiter_requests       ──realtime──►  waiter.html (table call)
 bill.html: split + request bill ─► bills
```

---

## Pages

| Page | For | Status | Owner |
|---|---|---|---|
| `index.html` | everyone | ✅ done | Mahnoor |
| `menu.html` | customer | ✅ done | Mahnoor |
| `track.html` | customer | ✅ done | Mahnoor |
| `bill.html` | customer | ✅ done | Mahnoor |
| `qr.html` | admin | ✅ done | Mahnoor |
| `login.html` | staff | ✅ done | shared |
| `kitchen.html` | kitchen | 🟡 starter | Hala |
| `waiter.html` | waiter | 🟡 starter | Hala |
| `admin.html` | admin | ⬜ to do | Hala |

---

## Tech stack

| Part | Technology |
|---|---|
| Front end | HTML, CSS, JavaScript (no framework, no build step) |
| Database | Supabase (PostgreSQL) with Row Level Security |
| Login | Supabase Authentication |
| Live updates | Supabase Realtime |
| QR codes | QRCode.js |
| Charts | Chart.js (sales report) |
| Hosting | Vercel |
| Version control | Git + GitHub |

---

## Project structure

```
dinesmart-360/
├── index.html            landing page
├── menu.html             customer menu + cart
├── track.html            order tracking + waiter call
├── bill.html             bill + split bill
├── qr.html               printable table QR codes
├── login.html            staff login
├── kitchen.html          kitchen display        (Hala)
├── waiter.html           waiter dashboard       (Hala)
├── admin.html            admin dashboard        (Hala)
├── css/
│   └── style.css         light + dark theme for every page
├── js/
│   ├── theme.js          dark / light mode toggle
│   ├── config.js         Supabase URL + anon key (empty = demo mode)
│   ├── db.js             ALL database calls (Supabase or demo)
│   ├── utils.js          helpers, money format, table session
│   ├── seed.js           demo menu data
│   ├── cart.js           shopping cart
│   ├── recommend.js      smart dish recommendations
│   ├── budget.js         budget meal suggestions
│   ├── receipt.js        digital receipt
│   ├── menu.js           menu page logic
│   ├── track.js          tracking page logic
│   ├── bill.js           bill + split logic
│   ├── qr.js             QR code generation
│   └── staff.js          staff login guard
├── supabase/
│   └── schema.sql        tables, security rules, place_order(), seed data
└── docs/
    ├── DineSmart360_Guide.pdf
    └── PARTNER_GUIDE.md
```

---

## Run it on your computer

No installation needed. In the project folder run:

```
python -m http.server 5500
```

Then open <http://localhost:5500>.

Until Supabase keys are added, the site runs in **demo mode**: data is saved in your browser only. To see the live flow, open `menu.html?table=1` in one tab and `kitchen.html` in another. In demo mode any email and password logs in, and you pick the role.

---

## Connect the real database (Supabase)

1. Create a free project at <https://supabase.com>.
2. Open **SQL Editor → New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
3. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key into [`js/config.js`](js/config.js).
   *Never* put the `service_role` key in the website.
4. Create staff accounts in **Authentication → Users → Add user**, then give each a role:
   ```sql
   insert into profiles (id, full_name, role) values ('<user-uid>', 'Kitchen Demo', 'kitchen');
   ```

### Database tables

| Table | Stores |
|---|---|
| `categories` | menu sections (Starters, BBQ, …) |
| `menu_items` | dishes, prices, prep time, availability |
| `restaurant_tables` | table numbers and seats |
| `orders` | one row per order, with table and status |
| `order_items` | dishes inside each order (price saved at order time) |
| `waiter_requests` | "call waiter" requests from tables |
| `bills` | bill requests and how many ways they were split |
| `feedback` | star ratings and comments for served orders |
| `profiles` | staff members and their roles |

**Security:** customers never send prices. The `place_order()` function reads the real prices from the database. Row Level Security lets customers read the menu and place orders, while only signed-in staff can change orders and only the admin can edit the menu.

---

## Deploy (Vercel)

1. Sign in at <https://vercel.com> with GitHub.
2. **Add New → Project**, choose this repository and click **Deploy** (no framework, no build command).
3. Every push to `main` redeploys automatically.
4. Open `/qr.html` on the live site and print the QR codes, so they point to the live address.

---

## Demo accounts

_Filled in after the Supabase staff users are created._

| Role | Email | Password |
|---|---|---|
| Admin | | |
| Kitchen | | |
| Waiter | | |

---

## Working together

```
git pull                          # always first
# ...make your changes...
git add .
git commit -m "Short clear message"
git push
```

- Each member commits **their own** work from **their own** GitHub account.
- Small commits with clear messages, e.g. `Add sales chart to admin dashboard`.
- Mahnoor works in the customer files; Hala works in the kitchen, waiter and admin files. Talk first before editing `js/db.js` or `css/style.css` at the same time.

---

## Ideas for later

- Show customer ratings and feedback on the admin dashboard (`DB.listFeedback()` is ready)
