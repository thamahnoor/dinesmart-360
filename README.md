<div align="center">

# 🍽️ DineSmart 360

### Restaurant QR Ordering & Kitchen Display System

**Scan. Order. Eat.** Guests order from their own phone, the kitchen sees it instantly,<br>
and everyone can watch the food go from the kitchen to the table.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

**🌐 Live site:** _coming soon_ &nbsp;·&nbsp; **📘 Project guide:** [DineSmart360_Guide.pdf](docs/DineSmart360_Guide.pdf)

<sub>ICT Lab Project · BS Computational Mathematics with AI · Bahria University Islamabad · Fall 2026</sub>

<br>

<img src="docs/screenshots/home.png" alt="DineSmart 360 home page" width="900">

</div>

---

## 📑 Contents

- [Team](#-team)
- [Screenshots](#-screenshots)
- [Features](#-features)
- [How it works](#%EF%B8%8F-how-it-works)
- [Pages](#-pages)
- [Tech stack](#%EF%B8%8F-tech-stack)
- [Run it locally](#-run-it-locally)
- [Connect the database](#%EF%B8%8F-connect-the-database-supabase)
- [Deploy](#-deploy-vercel)
- [Demo accounts](#-demo-accounts)
- [Project structure](#-project-structure)
- [Working together](#-working-together)

---

## 👩‍💻 Team

<table>
  <tr>
    <td align="center" width="50%">
      <h3>Mahnoor Fatima</h3>
      <code>01-172262-016</code>
      <p>🛒 Customer side</p>
      <sub>Digital menu · QR ordering · Shopping cart · Order tracking · Split bill · Smart extras</sub>
    </td>
    <td align="center" width="50%">
      <h3>Hala Zainab</h3>
      <code>01-172262-011</code>
      <p>👩‍🍳 Staff side</p>
      <sub>Kitchen display · Waiter dashboard · Admin dashboard · Menu management · Sales reports</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center"><sub>🤝 Together: database, authentication, testing, documentation and deployment</sub></td>
  </tr>
</table>

> **Note:** Hala's laptop stopped working, so the staff-side pages (kitchen, waiter and admin) were committed and pushed from Mahnoor's GitHub account. They are Hala's part of the project.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/menu.png" alt="Menu with budget meal ideas and cart suggestions"></td>
    <td width="50%"><img src="docs/screenshots/kitchen.png" alt="Kitchen display"></td>
  </tr>
  <tr>
    <td align="center"><b>Menu</b>: budget meal ideas and cart suggestions</td>
    <td align="center"><b>Kitchen display</b>: live order board</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/track.png" alt="Live order tracking"></td>
    <td><img src="docs/screenshots/bill.png" alt="Bill split and digital receipt"></td>
  </tr>
  <tr>
    <td align="center"><b>Live order tracking</b> and ratings</td>
    <td align="center"><b>Split bill</b> and digital receipt</td>
  </tr>
</table>

---

## ✨ Features

### 🛒 For customers

| | Feature | What it does |
|:-:|---|---|
| 📷 | **QR ordering** | Every table has its own QR code that opens the menu for that table. |
| 📋 | **Digital menu** | Categories, search, prices, descriptions and preparation time. Sold-out dishes grey out live. |
| 🛍️ | **Shopping cart** | Change quantities, add a note for the kitchen, 5% service tax, estimated preparation time. |
| 📡 | **Live tracking** | Received → Preparing → Ready → Served, updating without a refresh. |
| 🛎️ | **Waiter call** | Call a waiter, or ask for water or cutlery, with one tap. |
| ➗ | **Split bill** | Split equally, or tap who shared each dish and split by items. |

### 🌟 Smart extras

| | Feature | What it does |
|:-:|---|---|
| ✨ | **Recommendations** | The cart suggests dishes that are often ordered together, plus simple meal rules (naan with curry, a drink, a dessert). |
| 💰 | **Budget meals** | Enter a budget and the number of people and get complete meals that fit, ready to add in one tap. |
| ⏱️ | **Prep-time estimate** | Shown on every dish and for the whole cart. |
| 🧾 | **Digital receipt** | Receipt number, share, send by WhatsApp or email, or download. |
| ⭐ | **Ratings & feedback** | Rate each served order from 1 to 5 stars with an optional comment. |

### 👩‍🍳 For staff

| | Feature | Status |
|:-:|---|:-:|
| 🔐 | **Staff login** with roles: kitchen, waiter, admin | ✅ |
| 🍳 | **Kitchen display**: new, preparing and ready columns, sound alert for new orders, late-order timer (red after 20 min), cancel order, large-screen layout | ✅ |
| 🧑‍🍳 | **Waiter dashboard**: table calls, ready-to-serve orders and bill requests (mark as paid), sound alert, filter by table | ✅ |
| 🍽️ | **Menu management**: add, edit and delete dishes, mark sold out (the customer menu updates live) | ✅ |
| 📊 | **Daily sales report**: revenue, orders and average order, revenue-per-hour chart (Chart.js), top 5 dishes, any day | ✅ |
| 🪑 | **Tables and staff**: add or remove tables (QR codes update by themselves), staff list with roles | ✅ |
| ⭐ | **Customer feedback**: average rating, rating breakdown and latest comments | ✅ |

---

## ⚙️ How it works

```mermaid
sequenceDiagram
    autonumber
    participant C as 📱 Customer
    participant DB as 🗄️ Supabase
    participant K as 🍳 Kitchen
    participant W as 🧑‍🍳 Waiter

    C->>DB: Scan QR, place order
    Note over DB: place_order() checks the real prices
    DB-->>K: New order (realtime)
    K->>DB: Start preparing, then mark ready
    DB-->>C: Status updates live
    DB-->>W: Order ready to serve
    W->>DB: Mark served
    C->>DB: Call waiter / request bill
    DB-->>W: Table call (realtime)
    C->>DB: Rate the meal
```

---

## 🗺️ Pages

| Page | For | Status | Owner |
|---|---|:-:|---|
| `index.html` | everyone | ✅ | Mahnoor |
| `menu.html` | customer | ✅ | Mahnoor |
| `track.html` | customer | ✅ | Mahnoor |
| `bill.html` | customer | ✅ | Mahnoor |
| `qr.html` | admin | ✅ | Mahnoor |
| `login.html` | staff | ✅ | shared |
| `kitchen.html` | kitchen | ✅ | Hala |
| `waiter.html` | waiter | ✅ | Hala |
| `admin.html` | admin | ✅ | Hala |

---

## 🛠️ Tech stack

| Part | Technology |
|---|---|
| Front end | HTML, CSS and JavaScript (no framework, no build step) |
| Design | White theme, Roboto font, Material Symbols icons |
| Photos | Openly licensed images via Openverse ([credits](images/CREDITS.md)) |
| Database | Supabase (PostgreSQL) with Row Level Security |
| Login | Supabase Authentication |
| Live updates | Supabase Realtime |
| QR codes | QRCode.js |
| Charts | Chart.js (sales report) |
| Hosting | Vercel |
| Version control | Git + GitHub |

---

## 🚀 Run it locally

No installation needed. In the project folder run:

```bash
python -m http.server 5500
```

Then open **<http://localhost:5500>**.

> [!TIP]
> Until the Supabase keys are added, the site runs in **demo mode** and saves data in your browser only.
> To see the live flow, open `menu.html?table=1` in one tab and `kitchen.html` in another.
> In demo mode any email and password logs in, and you pick the role.

---

## 🗄️ Connect the database (Supabase)

1. Create a free project at <https://supabase.com>.
2. Open **SQL Editor → New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
3. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key into [`js/config.js`](js/config.js).
4. Create staff accounts in **Authentication → Users → Add user**, then give each one a role:
   ```sql
   insert into profiles (id, full_name, role) values ('<user-uid>', 'Kitchen Demo', 'kitchen');
   ```

> [!WARNING]
> Only the **anon public** key belongs in the website. Never put the `service_role` key in `config.js`.

<details>
<summary><b>📦 Database tables</b></summary>
<br>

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

</details>

<details>
<summary><b>🔒 Security</b></summary>
<br>

- Customers never send prices. The `place_order()` function reads the real prices from the database.
- Row Level Security lets customers read the menu, place orders, call a waiter and rate served orders.
- Only signed-in staff can change orders, and only the admin can edit the menu, tables and staff.

</details>

---

## ☁️ Deploy (Vercel)

1. Sign in at <https://vercel.com> with GitHub.
2. **Add New → Project**, choose this repository and click **Deploy** (no framework, no build command).
3. Every push to `main` redeploys automatically.
4. Open `/qr.html` on the live site and print the QR codes, so they point to the live address.

---

## 🔑 Demo accounts

Live site: **https://dinesmart-360.vercel.app**. Sign in at [login.html](https://dinesmart-360.vercel.app/login.html).

| Role | Email | Password |
|---|---|---|
| Admin | `admin@dinesmart360.test` | `Admin@360` |
| Kitchen | `kitchen@dinesmart360.test` | `Kitchen@360` |
| Waiter | `waiter@dinesmart360.test` | `Waiter@360` |

---

## 📁 Project structure

<details>
<summary><b>Show the folder tree</b></summary>

```
dinesmart-360/
├── index.html            landing page
├── menu.html             customer menu + cart
├── track.html            order tracking + waiter call + ratings
├── bill.html             bill + split bill + digital receipt
├── qr.html               printable table QR codes
├── login.html            staff login
├── kitchen.html          kitchen display
├── waiter.html           waiter dashboard
├── admin.html            admin dashboard
├── css/
│   └── style.css         white theme for every page
├── js/
│   ├── config.js         Supabase URL + anon key (empty = demo mode)
│   ├── db.js             ALL database calls (Supabase or demo)
│   ├── utils.js          helpers, money format, table session
│   ├── seed.js           demo menu data
│   ├── cart.js           shopping cart
│   ├── recommend.js      smart dish recommendations
│   ├── budget.js         budget meal suggestions
│   ├── receipt.js        digital receipt
│   ├── menu.js           menu page logic
│   ├── track.js          tracking + ratings page logic
│   ├── bill.js           bill + split logic
│   ├── qr.js             QR code generation
│   ├── admin.js          admin dashboard logic
│   └── staff.js          staff login guard + alert sound
├── images/
│   ├── menu/             dish photos (openly licensed)
│   └── CREDITS.md        photo authors and licences
├── supabase/
│   └── schema.sql        tables, security rules, place_order(), seed data
└── docs/
    ├── DineSmart360_Guide.pdf
    └── screenshots/
```

</details>

---

## 🤝 Working together

```bash
git pull                          # always first
# ...make your changes...
git add .
git commit -m "Short clear message"
git push
```

- Each member commits **their own** work from **their own** GitHub account.
- Small commits with clear messages, e.g. `Add sales chart to admin dashboard`.
- Talk first before editing `js/db.js` or `css/style.css` at the same time.

---

<div align="center">
<sub>Made with ☕ and 🍛 in Islamabad · DineSmart 360 · Fall 2026</sub>
</div>
