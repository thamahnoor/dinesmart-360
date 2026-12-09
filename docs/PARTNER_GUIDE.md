# Partner Guide: Hala's half of DineSmart 360

Hi Hala! This file explains, step by step, how to get the project on your laptop, which parts are yours, how to build them, and how to commit them **from your own GitHub account** so your work shows in the history.

---

## Part 1: One-time setup (about 15 minutes)

### 1. Accept the GitHub invitation
Mahnoor has invited **halazainab0786** to the repository. Open the invitation email from GitHub (or go to <https://github.com/notifications>) and click **Accept invitation**.

### 2. Install Git
Download from <https://git-scm.com/download/win> and install with the default options.

### 3. Tell Git who you are
Open **PowerShell** and run these, using the **same email as your GitHub account** (otherwise your commits won't link to your profile):

```
git config --global user.name "Hala Zainab"
git config --global user.email "your-github-email@example.com"
```

### 4. Download (clone) the project
```
cd Desktop
git clone https://github.com/<mahnoor-username>/dinesmart-360.git
cd dinesmart-360
```
The first time you push, a GitHub sign-in window opens. Sign in with **your** account.

### 5. Open it in VS Code and run it
```
code .
python -m http.server 5500
```
Open <http://localhost:5500>. The site runs in **demo mode** (data saved in the browser), so you can build everything before the database is connected.

To test your pages: open `menu.html?table=1` in one tab and place an order, then open `kitchen.html` in another tab. In demo mode any email and password logs you in, and you choose the role.

---

## Part 2: Your daily routine

Every time you sit down to work:

```
git pull
```

When you finish a small piece (one feature, one fix):

```
git add .
git commit -m "Add sound alert for new kitchen orders"
git push
```

Rules that keep us out of trouble:
- **Always `git pull` first.** If you skip it, `git push` will be rejected. Then run `git pull` and push again.
- **Commit small and often.** Five commits with clear messages are better than one huge "final" commit, and the instructor can see the progress.
- **Stay in your files** (list below). If you need to change `js/db.js` or `css/style.css`, message Mahnoor first so you don't both edit the same lines.
- Write messages as "Add …", "Fix …", "Update …" and say what changed.

---

## Part 3: Your files and tasks

| File | What's there now | What you build |
|---|---|---|
| `kitchen.html` | working starter: 3 columns, move orders along | improvements below |
| `waiter.html` | working starter: table calls + ready orders | improvements below |
| `admin.html` | layout only (4 "To do" boxes) | menu, tables, staff, sales report |
| `js/admin.js` | does not exist yet | create it for the admin logic |
| `js/db.js` | shared data layer | add the new admin functions (tell Mahnoor) |

Each starter page has a `TODO` comment at the top with the same list.

### How the code talks to the database
Pages **never** call Supabase directly. They call functions on `window.DB` in `js/db.js`, for example:

```js
const orders = await DB.listOrders(["pending", "preparing"]);
await DB.updateOrderStatus(orderId, "ready");
DB.subscribe("orders", render);   // run render() whenever orders change
```

`db.js` has **two versions** of every function: one for Supabase (`supabaseDB`) and one for demo mode (`demoDB`). When you add a new function, add it to **both**, so it works with and without the database.

---

### Task 1: Kitchen display improvements (`kitchen.html`)
Suggested commits, one each:
1. **Sound on new order.** Remember how many `pending` orders there were; if the number goes up, play a short sound:
   ```js
   new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg").play();
   ```
2. **Late-order timer.** Show minutes since `created_at` on each ticket and add a red border when it's over 20 minutes (add a `.ticket.late` style).
3. **Cancel order.** Add a small "Cancel" button that calls `DB.updateOrderStatus(id, "cancelled")` after a `confirm()`.
4. **Big-screen layout.** Larger text for a wall-mounted screen.

### Task 2: Waiter dashboard improvements (`waiter.html`)
1. **Sound** when a new table call arrives (same idea as the kitchen).
2. **Bill requests.** Add `listBills()` and `markBillPaid(id)` to `db.js` (both versions, `bills` table), show unpaid bills and add a "Paid" button.
3. **Filter by table** with a small dropdown.

### Task 3: Admin dashboard (`admin.html` + new `js/admin.js`)
Replace each "To do" box with the real feature.

**a) Menu management**
- Show all dishes in a table (`DB.getMenu()`, `DB.getCategories()`).
- Add to `db.js`: `addMenuItem(item)`, `updateMenuItem(id, changes)`, `deleteMenuItem(id)`.
  Supabase version, for example:
  ```js
  addMenuItem: (item) => run(sb.from("menu_items").insert(item)),
  updateMenuItem: (id, changes) => run(sb.from("menu_items").update(changes).eq("id", id)),
  deleteMenuItem: (id) => run(sb.from("menu_items").delete().eq("id", id)),
  ```
  Demo version: change `db.menu_items` and call `save(db, "menu_items")`.
- Form to add or edit: name, category, price, description, prep minutes, icon.
- "Sold out" toggle: `updateMenuItem(id, { is_available: false })`. The customer menu already greys out sold-out dishes live.

**b) Daily sales report (Chart.js)**
- Add to `db.js`: `ordersBetween(fromISO, toISO)` returning orders with items (`status` not `cancelled`).
- Show cards: **Today's revenue**, **Orders today**, **Average order**.
- Bar chart of revenue per hour, plus a "Top 5 dishes" list. Load Chart.js in `admin.html`:
  ```html
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  ```
  ```js
  new Chart(document.getElementById("salesChart"), {
    type: "bar",
    data: { labels: hours, datasets: [{ label: "Revenue (Rs.)", data: totals, backgroundColor: "#1f6f5c" }] }
  });
  ```
- Keep the light theme: green `#1f6f5c` and orange `#e07a2f`, white background.

**c) Tables:** list `restaurant_tables`, add or remove a table (`addTable`, `deleteTable` in `db.js`). The QR page updates by itself.

**d) Staff:** list rows from `profiles` (name + role). Staff accounts themselves are created in the Supabase dashboard.

**e) Customer feedback:** `DB.listFeedback()` already exists (both versions) and returns `{ order_id, table_no, rating, comment, created_at }`, newest first. Show the average rating and the latest comments.

---

## Part 4: Shared work (both of us)
- Create the Supabase project and run `supabase/schema.sql` (see README).
- Create demo staff accounts and fill the **Demo accounts** table in the README.
- Deploy on Vercel and put the live link in the README.
- Test everything on a phone before the viva.

---

## Part 5: If something goes wrong

| Problem | Fix |
|---|---|
| `git push` says *rejected / fetch first* | Run `git pull`, then `git push` again |
| *Merge conflict* after pull | Open the file, keep the right lines, delete the `<<<<<<<`, `=======` and `>>>>>>>` markers, then `git add .`, `git commit`, `git push`. Ask Mahnoor if unsure. |
| Commits don't show on your GitHub profile | Your `user.email` doesn't match your GitHub email. Fix it with the command in step 3 (it applies to new commits). |
| Page shows old data | Demo mode keeps data in the browser. Clear it in DevTools → Application → Local Storage. |
| "Permission denied" on push | Accept the invitation first (step 1). |

Good luck! 🚀
