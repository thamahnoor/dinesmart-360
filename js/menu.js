// Customer menu page: categories, search, add to cart, place order.

(async function () {
  showModeBanner();

  // The table number comes from the QR code link: menu.html?table=3
  const fromUrl = Number(getParam("table"));
  if (fromUrl) Session.table = fromUrl;
  const table = Session.table;

  if (!table) {
    qs("#menu").innerHTML = `<div class="card empty"><span class="icon big">qr_code_scanner</span>
      <h3>Please scan the QR code on your table</h3>
      <p>The code tells us where to bring your food.</p>
      <a class="btn btn-primary" href="menu.html?table=1">Continue as Table 1 (demo)</a></div>`;
    qs("#cartPanel").classList.add("hidden");
    qs("#mobileCartBar").classList.add("hidden");
    return;
  }

  qs("#tablePill").textContent = "Table " + table;
  qs("#cartTable").textContent = "Ordering for Table " + table;

  let categories = [];
  let menu = [];
  let activeCat = "all";

  try {
    [categories, menu] = await Promise.all([DB.getCategories(), DB.getMenu()]);
  } catch (err) {
    qs("#menu").innerHTML = `<div class="card empty">Could not load the menu: ${escapeHtml(err.message)}</div>`;
    return;
  }

  // past orders teach the recommender which dishes go together
  let pairs = {};
  DB.listOrders().then((orders) => { pairs = Recommend.learn(orders.slice(-200)); renderCart(); }).catch(() => {});

  // ---------- render category chips ----------
  function renderChips() {
    const chips = [{ id: "all", name: "All" }, ...categories];
    qs("#chips").innerHTML = chips.map((c) =>
      `<button class="chip ${String(c.id) === String(activeCat) ? "active" : ""}" data-cat="${c.id}">${escapeHtml(c.name)}</button>`
    ).join("");
  }

  qs("#chips").addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    activeCat = btn.dataset.cat;
    renderChips();
    renderMenu();
  });

  // ---------- render menu items ----------
  function itemCard(item) {
    const q = Cart.qty(item.id);
    const control = !item.is_available
      ? `<span class="badge">Sold out</span>`
      : q === 0
        ? `<button class="btn btn-primary btn-sm" data-add="${item.id}">Add</button>`
        : `<div class="qty"><button data-minus="${item.id}" aria-label="Remove one">−</button><span>${q}</span><button data-add="${item.id}" aria-label="Add one">+</button></div>`;

    return `<article class="item-card ${item.is_available ? "" : "unavailable"}">
      <div class="item-thumb">${item.image_url ? `<img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" loading="lazy">` : `<span class="icon">restaurant</span>`}</div>
      <div class="item-body">
        <h3>${escapeHtml(item.name)}</h3>
        <p>${escapeHtml(item.description || "")}</p>
        <div class="item-meta">
          <div><div class="price">${money(item.price)}</div><div class="prep">~${item.prep_minutes || 10} min</div></div>
          ${control}
        </div>
      </div>
    </article>`;
  }

  function renderMenu() {
    const term = qs("#search").value.trim().toLowerCase();
    const matches = menu.filter((m) =>
      (activeCat === "all" || String(m.category_id) === String(activeCat)) &&
      (!term || m.name.toLowerCase().includes(term) || (m.description || "").toLowerCase().includes(term))
    );

    if (!matches.length) {
      qs("#menu").innerHTML = `<div class="empty"><span class="icon big">search_off</span>No dishes found.</div>`;
      return;
    }

    // group by category so the menu reads like a real one
    qs("#menu").innerHTML = categories
      .map((c) => {
        const items = matches.filter((m) => m.category_id === c.id);
        if (!items.length) return "";
        return `<h2 class="cat-heading">${escapeHtml(c.name)}</h2><div class="menu-grid">${items.map(itemCard).join("")}</div>`;
      })
      .join("");
  }

  qs("#search").addEventListener("input", renderMenu);

  // ---------- cart ----------
  function renderCart() {
    const t = Cart.totals(menu);
    if (!t.lines.length) {
      qs("#cartList").innerHTML = `<li class="empty"><span class="icon big">shopping_cart</span>Your cart is empty.<br><span class="small">Add something tasty from the menu.</span></li>`;
      qs("#cartFooter").classList.add("hidden");
    } else {
      qs("#cartList").innerHTML = t.lines.map((l) => `
        <li class="cart-line">
          <div><div class="name">${escapeHtml(l.name)}</div><div class="muted small">${money(l.price)} each</div></div>
          <div class="row">
            <div class="qty"><button data-minus="${l.id}" aria-label="Remove one">−</button><span>${l.qty}</span><button data-add="${l.id}" aria-label="Add one">+</button></div>
          </div>
        </li>`).join("");
      qs("#cartFooter").classList.remove("hidden");
    }
    renderSuggestions(t.lines);
    qs("#subtotal").textContent = money(t.subtotal);
    qs("#tax").textContent = money(t.tax);
    qs("#total").textContent = money(t.total);
    qs("#eta").textContent = t.eta ? `Estimated preparation time: about ${t.eta} minutes` : "";
    qs("#mobileCount").textContent = t.count + (t.count === 1 ? " item" : " items");
    qs("#mobileTotal").textContent = money(t.total);
  }

  function renderSuggestions(lines) {
    const picks = Recommend.forCart(lines, menu, categories, pairs);
    qs("#suggestions").innerHTML = picks.length ? `<div class="suggest-box">
      <div class="suggest-title">You might also like</div>
      ${picks.map((p) => `<div class="suggest-line">
        <span class="suggest-thumb">${p.item.image_url ? `<img src="${escapeHtml(p.item.image_url)}" alt="">` : ""}</span>
        <div class="suggest-text"><div class="name">${escapeHtml(p.item.name)}</div><div class="muted small">${escapeHtml(p.reason)} · ${money(p.item.price)}</div></div>
        <button class="btn btn-sm" data-add="${p.item.id}" aria-label="Add ${escapeHtml(p.item.name)}">+ Add</button>
      </div>`).join("")}</div>` : "";
  }

  document.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    const minus = e.target.closest("[data-minus]");
    if (!add && !minus) return;
    Cart.change(add ? add.dataset.add : minus.dataset.minus, add ? 1 : -1);
    renderMenu();
    renderCart();
  });

  // ---------- budget meal ideas ----------
  let budgetPlans = [];
  qs("#budgetForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const budget = Number(qs("#budgetAmount").value);
    const people = Math.min(12, Math.max(1, Number(qs("#budgetPeople").value) || 1));
    const result = Budget.plans(budget, people, menu, categories, window.APP_CONFIG.TAX_RATE || 0);
    budgetPlans = result.plans;
    if (!budgetPlans.length) {
      qs("#budgetResults").innerHTML = `<p class="muted small">No full meal fits that budget for ${people}. ` +
        `The lowest is about ${money(result.cheapestMeal)}.</p>`;
      return;
    }
    qs("#budgetResults").innerHTML = `<div class="budget-plans">${budgetPlans.map((p, i) => `
      <div class="budget-plan">
        <ul>${p.lines.map((l) => `<li>${l.qty} × ${escapeHtml(l.item.name)}</li>`).join("")}</ul>
        <div class="row between">
          <div><strong>${money(p.total)}</strong><div class="muted small">${money(budget - p.total)} left</div></div>
          <button class="btn btn-accent btn-sm" type="button" data-plan="${i}">Add to cart</button>
        </div>
      </div>`).join("")}</div>`;
  });

  qs("#budgetResults").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-plan]");
    if (!btn) return;
    budgetPlans[Number(btn.dataset.plan)].lines.forEach((l) => Cart.change(l.item.id, l.qty));
    renderMenu();
    renderCart();
    toast("Meal added to your cart");
    if (window.innerWidth <= 900) qs("#cartPanel").classList.add("open");
  });

  // mobile cart drawer
  qs("#mobileCartBar").addEventListener("click", () => qs("#cartPanel").classList.add("open"));
  qs("#closeCart").addEventListener("click", () => qs("#cartPanel").classList.remove("open"));

  // ---------- place order ----------
  qs("#placeOrder").addEventListener("click", async () => {
    const t = Cart.totals(menu);
    if (!t.lines.length) return;
    const btn = qs("#placeOrder");
    btn.disabled = true;
    btn.textContent = "Sending to kitchen...";
    try {
      const orderId = await DB.placeOrder(table, t.lines.map((l) => ({ id: l.id, qty: l.qty })), qs("#note").value.trim());
      Session.addOrder(orderId);
      Cart.clear();
      window.location.href = "track.html?order=" + encodeURIComponent(orderId);
    } catch (err) {
      toast("Could not place order: " + err.message, "error");
      btn.disabled = false;
      btn.textContent = "Place order";
    }
  });

  renderChips();
  renderMenu();
  renderCart();

  // keep menu availability fresh (admin can mark items sold out)
  DB.subscribe("menu_items", async () => {
    menu = await DB.getMenu();
    renderMenu();
    renderCart();
  });
})();
