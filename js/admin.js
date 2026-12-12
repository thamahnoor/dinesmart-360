// Admin dashboard: menu management, sales report, tables, staff and feedback.

let categories = [];
let menu = [];

const categoryName = (id) => (categories.find((c) => c.id === id) || {}).name || "-";

function thumb(item) {
  return `<div class="thumb">${item.image_url
    ? `<img src="${escapeHtml(item.image_url)}" alt="" loading="lazy">`
    : `<span class="icon">restaurant</span>`}</div>`;
}

// ---------- Menu management ----------
async function renderMenu() {
  [categories, menu] = await Promise.all([DB.getCategories(), DB.getMenu()]);
  const order = (m) => categories.findIndex((c) => c.id === m.category_id);
  const rows = menu.slice().sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name));
  qs("#menuCount").textContent = `${menu.length} dishes, ${menu.filter((m) => !m.is_available).length} sold out`;
  qs("#menuRows").innerHTML = rows.map((m) => `<tr class="${m.is_available ? "" : "off"}">
      <td>${thumb(m)}</td>
      <td><strong>${escapeHtml(m.name)}</strong><div class="muted small">${escapeHtml(m.description || "")}</div></td>
      <td>${escapeHtml(categoryName(m.category_id))}</td>
      <td class="num">${money(m.price)}</td>
      <td class="num">${Number(m.prep_minutes) || 0} min</td>
      <td>${m.is_available ? `<span class="badge badge-ready">Available</span>` : `<span class="badge badge-cancelled">Sold out</span>`}</td>
      <td class="actions">
        <button class="btn btn-sm" data-toggle="${m.id}" title="${m.is_available ? "Mark as sold out" : "Mark as available"}">${m.is_available ? "Sold out" : "Available"}</button>
        <button class="btn btn-sm" data-edit="${m.id}"><span class="icon">edit</span> Edit</button>
        <button class="btn btn-sm btn-danger" data-delete="${m.id}" title="Delete dish"><span class="icon">delete</span></button>
      </td>
    </tr>`).join("") || `<tr><td colspan="7" class="empty">No dishes yet</td></tr>`;
}

let editingId = null; // null = adding a new dish

function openDishForm(item) {
  editingId = item ? item.id : null;
  qs("#dishFormTitle").textContent = item ? "Edit " + item.name : "Add dish";
  qs("#dCategory").innerHTML = categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  qs("#dName").value = item ? item.name : "";
  qs("#dCategory").value = item ? item.category_id : categories[0] && categories[0].id;
  qs("#dPrice").value = item ? item.price : "";
  qs("#dPrep").value = item ? item.prep_minutes : 10;
  qs("#dDesc").value = item ? item.description || "" : "";
  qs("#dImage").value = item ? item.image_url || "" : "";
  qs("#dishForm").classList.remove("hidden");
  qs("#dishForm").scrollIntoView({ behavior: "smooth", block: "center" });
  qs("#dName").focus();
}

function closeDishForm() {
  editingId = null;
  qs("#dishForm").classList.add("hidden");
}

qs("#addDish").addEventListener("click", () => openDishForm(null));
qs("#cancelDish").addEventListener("click", closeDishForm);

qs("#dishForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const dish = {
    name: qs("#dName").value.trim(),
    category_id: Number(qs("#dCategory").value),
    price: Number(qs("#dPrice").value),
    prep_minutes: Math.max(1, Math.round(Number(qs("#dPrep").value) || 10)),
    description: qs("#dDesc").value.trim(),
    image_url: qs("#dImage").value.trim() || null
  };
  if (!dish.name) return toast("Please enter the dish name", "error");
  if (!(dish.price > 0)) return toast("Price must be more than 0", "error");

  const btn = qs("#dishForm button[type=submit]");
  btn.disabled = true;
  try {
    if (editingId) await DB.updateMenuItem(editingId, dish);
    else await DB.addMenuItem(dish);
    toast(editingId ? "Dish updated" : "Dish added");
    closeDishForm();
    renderMenu();
  } catch (err) {
    toast(err.message, "error");
  } finally {
    btn.disabled = false;
  }
});

qs("#menuRows").addEventListener("click", async (e) => {
  const edit = e.target.closest("[data-edit]");
  if (edit) return openDishForm(menu.find((m) => m.id === Number(edit.dataset.edit)));

  const toggle = e.target.closest("[data-toggle]");
  const del = e.target.closest("[data-delete]");
  const btn = toggle || del;
  if (!btn) return;
  const dish = menu.find((m) => m.id === Number(btn.dataset.toggle || btn.dataset.delete));
  if (!dish) return;
  if (del && !confirm(`Delete "${dish.name}" from the menu? Old orders keep their item names.`)) return;

  btn.disabled = true;
  try {
    if (toggle) {
      await DB.updateMenuItem(dish.id, { is_available: !dish.is_available });
      toast(dish.is_available ? `${dish.name} is sold out` : `${dish.name} is available again`);
    } else {
      await DB.deleteMenuItem(dish.id);
      if (editingId === dish.id) closeDishForm();
      toast("Dish deleted");
    }
    renderMenu();
  } catch (err) {
    toast(err.message, "error");
    btn.disabled = false;
  }
});

// ---------- Daily sales report ----------
// value for <input type="date"> in local time, e.g. "2026-12-12"
const dateValue = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

async function renderSales() {
  const day = qs("#salesDate").value || dateValue(new Date());
  const [y, m, d] = day.split("-").map(Number);
  const from = new Date(y, m - 1, d);
  const to = new Date(y, m - 1, d + 1);
  const orders = await DB.ordersBetween(from.toISOString(), to.toISOString());

  const revenue = orders.reduce((sum, o) => sum + Number(o.total), 0);
  qs("#statRevenue").textContent = money(revenue);
  qs("#statOrders").textContent = orders.length;
  qs("#statAverage").textContent = orders.length ? money(revenue / orders.length) : money(0);
  drawHourChart(orders);
  renderTopDishes(orders);
}

function renderTopDishes(orders) {
  const totals = {};
  orders.forEach((o) => o.order_items.forEach((i) => {
    const t = totals[i.name] || (totals[i.name] = { name: i.name, qty: 0, revenue: 0 });
    t.qty += i.qty;
    t.revenue += i.qty * Number(i.price);
  }));
  const top = Object.values(totals).sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 5);
  qs("#topDishes").innerHTML = top.map((t) => `<li>
      <span class="name">${escapeHtml(t.name)}</span>
      <span class="muted small">${t.qty} sold · ${money(t.revenue)}</span>
    </li>`).join("") || `<li class="empty">No orders on this day</li>`;
}

// Bar chart of revenue per hour. Opening hours are shown as 10:00-23:00,
// widened if an order came in outside them.
let hourChart = null;

function drawHourChart(orders) {
  if (!window.Chart) return; // CDN not reachable (offline)
  const byHour = Array(24).fill(0);
  orders.forEach((o) => { byHour[new Date(o.created_at).getHours()] += Number(o.total); });
  const used = byHour.map((v, h) => (v ? h : null)).filter((h) => h !== null);
  const first = Math.min(10, ...used);
  const last = Math.max(23, ...used);
  const hours = [];
  for (let h = first; h <= last; h++) hours.push(h);

  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(name).trim();

  if (hourChart) hourChart.destroy();
  hourChart = new Chart(qs("#hourChart"), {
    type: "bar",
    data: {
      labels: hours.map((h) => String(h).padStart(2, "0") + ":00"),
      datasets: [{
        label: "Revenue",
        data: hours.map((h) => Math.round(byHour[h])),
        backgroundColor: color("--primary"),
        hoverBackgroundColor: color("--primary-dark"),
        borderRadius: 3,
        maxBarThickness: 36
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx) => money(ctx.parsed.y) } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: color("--muted") } },
        y: {
          beginAtZero: true,
          grid: { color: color("--border") },
          ticks: { color: color("--muted"), callback: (v) => money(v) }
        }
      }
    }
  });
}

qs("#salesDate").value = dateValue(new Date());
qs("#salesDate").addEventListener("change", renderSales);

// ---------- Tables ----------
let tables = [];

async function renderTables() {
  tables = (await DB.getTables()).slice().sort((a, b) => a.table_no - b.table_no);
  qs("#tableRows").innerHTML = tables.map((t) => `<tr>
      <td><strong>Table ${t.table_no}</strong></td>
      <td class="num">${t.seats}</td>
      <td class="actions"><button class="btn btn-sm btn-danger" data-del-table="${t.id}" title="Delete table"><span class="icon">delete</span></button></td>
    </tr>`).join("") || `<tr><td colspan="3" class="empty">No tables yet</td></tr>`;
  const next = Math.max(0, ...tables.map((t) => t.table_no)) + 1;
  qs("#tNo").placeholder = String(next);
}

qs("#tableForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const tableNo = Number(qs("#tNo").value || qs("#tNo").placeholder);
  const seats = Number(qs("#tSeats").value);
  if (!Number.isInteger(tableNo) || tableNo < 1) return toast("Enter a valid table number", "error");
  if (!Number.isInteger(seats) || seats < 1) return toast("Seats must be at least 1", "error");
  try {
    await DB.addTable(tableNo, seats);
    toast(`Table ${tableNo} added`);
    qs("#tNo").value = "";
    renderTables();
  } catch (err) {
    toast(err.message, "error");
  }
});

qs("#tableRows").addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-del-table]");
  if (!btn) return;
  const t = tables.find((x) => x.id === Number(btn.dataset.delTable));
  if (!t || !confirm(`Delete table ${t.table_no}? Its QR code will stop working.`)) return;
  btn.disabled = true;
  try {
    await DB.deleteTable(t.id);
    toast(`Table ${t.table_no} deleted`);
    renderTables();
  } catch (err) {
    toast(err.message, "error");
    btn.disabled = false;
  }
});

// ---------- Staff ----------
const ROLE_BADGE = { admin: "badge-brand", kitchen: "badge-preparing", waiter: "badge-pending" };

async function renderStaff() {
  try {
    const staff = await DB.listStaff();
    qs("#staffRows").innerHTML = staff.map((p) => `<tr>
        <td>${escapeHtml(p.full_name || "No name")}${p.you ? ` <span class="muted small">(you)</span>` : ""}</td>
        <td><span class="badge ${ROLE_BADGE[p.role] || ""}">${escapeHtml(p.role)}</span></td>
      </tr>`).join("") || `<tr><td colspan="2" class="empty">No staff accounts yet</td></tr>`;
  } catch (err) {
    qs("#staffRows").innerHTML = `<tr><td colspan="2" class="empty">${escapeHtml(err.message)}</td></tr>`;
  }
}

// ---------- Customer feedback ----------
const starsText = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);

async function renderFeedback() {
  let list;
  try { list = await DB.listFeedback(); }
  catch (err) { qs("#ratingSummary").innerHTML = `<p class="muted">${escapeHtml(err.message)}</p>`; return; }

  if (!list.length) {
    qs("#ratingSummary").innerHTML = `<p class="muted">No ratings yet. Customers can rate an order on the tracking page once it is served.</p>`;
    qs("#feedbackList").innerHTML = "";
    return;
  }
  const avg = list.reduce((sum, f) => sum + f.rating, 0) / list.length;
  const counts = [5, 4, 3, 2, 1].map((n) => [n, list.filter((f) => f.rating === n).length]);
  qs("#ratingSummary").innerHTML = `
    <div class="rating-big">
      <strong>${avg.toFixed(1)}</strong><span class="muted">out of 5</span>
      <div class="rating-stars" aria-hidden="true">${starsText(Math.round(avg))}</div>
      <span class="muted small">${list.length} rating${list.length > 1 ? "s" : ""}</span>
    </div>
    <div class="rating-bars">${counts.map(([n, c]) => `<div class="rating-bar">
        <span class="small">${n} ★</span>
        <div class="bar"><span style="width:${(c / list.length) * 100}%"></span></div>
        <span class="small muted">${c}</span>
      </div>`).join("")}</div>`;

  qs("#feedbackList").innerHTML = list.slice(0, 10).map((f) => `<li>
      <div class="row between wrap">
        <span class="rating-stars" aria-label="${f.rating} out of 5">${starsText(f.rating)}</span>
        <span class="muted small">Table ${f.table_no} · ${timeAgo(f.created_at)}</span>
      </div>
      ${f.comment ? `<p>${escapeHtml(f.comment)}</p>` : `<p class="muted small">No comment</p>`}
    </li>`).join("");
}

requireStaff(["admin"]).then(() => {
  renderSales();
  renderMenu();
  renderTables();
  renderStaff();
  renderFeedback();
  DB.subscribe("orders", renderSales);
  DB.subscribe("menu_items", renderMenu);
  DB.subscribe("restaurant_tables", renderTables);
  DB.subscribe("feedback", renderFeedback);
});
