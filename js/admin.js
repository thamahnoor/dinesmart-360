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
    </tr>`).join("") || `<tr><td colspan="6" class="empty">No dishes yet</td></tr>`;
}

requireStaff(["admin"]).then(() => {
  renderMenu();
  DB.subscribe("menu_items", renderMenu);
});
