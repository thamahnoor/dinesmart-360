// Bill page: combines all orders of this visit and splits the total.

(async function () {
  showModeBanner();

  const table = Session.table;
  const TAX = window.APP_CONFIG.TAX_RATE || 0;
  qs("#tablePill").textContent = table ? "Table " + table : "No table";
  qs("#taxRate").textContent = Math.round(TAX * 100) + "%";

  const ids = Session.orders;
  const orders = (await Promise.all(ids.map((id) => DB.getOrder(id).catch(() => null))))
    .filter((o) => o && o.status !== "cancelled");

  if (!orders.length) {
    qs("main").innerHTML = `<h1>Your Bill</h1><div class="card empty"><span class="icon big">receipt_long</span>
      <h3>Nothing to pay yet</h3><p>Place an order first and your bill will appear here.</p>
      <a class="btn btn-primary" href="menu.html">Go to menu</a></div>`;
    return;
  }

  // Flatten every item into single units so "split by items" can assign each one.
  // e.g. 2 x Naan becomes two separate Naan units.
  const units = [];
  orders.forEach((o) => o.order_items.forEach((i) => {
    for (let k = 0; k < i.qty; k++) units.push({ key: units.length, name: i.name, price: Number(i.price) });
  }));

  const subtotal = units.reduce((s, u) => s + u.price, 0);
  const tax = subtotal * TAX;
  const total = subtotal + tax;

  // ---------- receipt ----------
  const grouped = {};
  orders.forEach((o) => o.order_items.forEach((i) => {
    grouped[i.name] = grouped[i.name] || { qty: 0, price: Number(i.price) };
    grouped[i.name].qty += i.qty;
  }));
  qs("#billItems").innerHTML = Object.entries(grouped).map(([name, g]) =>
    `<tr><td>${g.qty} × ${escapeHtml(name)}</td><td>${money(g.qty * g.price)}</td></tr>`).join("");
  qs("#billMeta").textContent = `Table ${table} · ${new Date().toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}`;
  qs("#itemCount").textContent = units.length + " items · " + orders.length + (orders.length === 1 ? " order" : " orders");
  qs("#subtotal").textContent = money(subtotal);
  qs("#tax").textContent = money(tax);
  qs("#total").textContent = money(total);

  // ---------- digital receipt ----------
  const receipt = Receipt.build({ table, orders, grouped, subtotal, tax, total, taxRate: TAX });
  qs("#receiptNo").textContent = receipt.number;
  qs("#whatsappReceipt").href = "https://wa.me/?text=" + encodeURIComponent(receipt.text);
  qs("#emailReceipt").href = "mailto:?subject=" + encodeURIComponent("Your DineSmart 360 receipt " + receipt.number) +
    "&body=" + encodeURIComponent(receipt.text);
  qs("#downloadReceipt").addEventListener("click", () => Receipt.download(receipt));
  if (navigator.share) {
    qs("#shareReceipt").hidden = false;
    qs("#shareReceipt").addEventListener("click", () =>
      navigator.share({ title: "DineSmart 360 receipt", text: receipt.text }).catch(() => {}));
  }

  // ---------- split ----------
  let people = 2;
  let mode = "equal";
  // assignment[unitKey] = array of person indexes sharing that unit
  let assignment = {};

  function personName(i) { return "Person " + (i + 1); }

  function renderEqual() {
    // round each share up to the nearest rupee so the restaurant is never short
    const share = Math.ceil(total / people);
    qs("#equalView").innerHTML = Array.from({ length: people }, (_, i) =>
      `<div class="person-row"><span>${personName(i)}</span><span class="share-amount">${money(share)}</span></div>`).join("") +
      `<p class="muted small" style="margin-top:0.6rem">Each share is rounded up to the nearest rupee.</p>`;
  }

  function renderItems() {
    // drop people that no longer exist after reducing the count
    Object.keys(assignment).forEach((k) => {
      assignment[k] = assignment[k].filter((p) => p < people);
    });

    qs("#assignList").innerHTML = units.map((u) => {
      const who = assignment[u.key] || [];
      return `<div class="assign-item">
        <div class="row between"><span>${escapeHtml(u.name)}</span><span class="muted small">${money(u.price)}</span></div>
        <div class="people">${Array.from({ length: people }, (_, p) =>
          `<button class="person-toggle ${who.includes(p) ? "on" : ""}" data-unit="${u.key}" data-person="${p}">${personName(p)}</button>`).join("")}</div>
      </div>`;
    }).join("");

    const shares = Array(people).fill(0);
    let unassigned = 0;
    units.forEach((u) => {
      const who = assignment[u.key] || [];
      if (!who.length) { unassigned += u.price; return; }
      who.forEach((p) => { shares[p] += u.price / who.length; });
    });

    qs("#itemShares").innerHTML = shares.map((s, i) =>
      `<div class="person-row"><span>${personName(i)}</span><span class="share-amount">${money(Math.ceil(s * (1 + TAX)))}</span></div>`).join("") +
      (unassigned > 0
        ? `<p class="small" style="color:var(--danger);margin-top:0.6rem">${money(unassigned * (1 + TAX))} is not assigned to anyone yet.</p>`
        : `<p class="small" style="color:var(--primary);margin-top:0.6rem">Every item is assigned.</p>`);
  }

  function render() {
    qs("#people").textContent = people;
    qs("#equalView").classList.toggle("hidden", mode !== "equal");
    qs("#itemsView").classList.toggle("hidden", mode !== "items");
    if (mode === "equal") renderEqual(); else renderItems();
  }

  qsa(".split-tabs button").forEach((b) => b.addEventListener("click", () => {
    qsa(".split-tabs button").forEach((x) => x.classList.toggle("active", x === b));
    mode = b.dataset.mode;
    render();
  }));
  qs("#peopleMinus").addEventListener("click", () => { people = Math.max(1, people - 1); render(); });
  qs("#peoplePlus").addEventListener("click", () => { people = Math.min(20, people + 1); render(); });

  qs("#assignList").addEventListener("click", (e) => {
    const t = e.target.closest(".person-toggle");
    if (!t) return;
    const key = t.dataset.unit;
    const p = Number(t.dataset.person);
    const who = assignment[key] || [];
    assignment[key] = who.includes(p) ? who.filter((x) => x !== p) : [...who, p];
    renderItems();
  });

  // ---------- actions ----------
  qs("#requestBill").addEventListener("click", async () => {
    const btn = qs("#requestBill");
    btn.disabled = true;
    try {
      await DB.requestBill(table, orders.map((o) => o.id), people, Math.round(total));
      await DB.callWaiter(table, `Bring the bill (${money(total)}, split ${people} ways)`);
      toast("The waiter is bringing your bill");
      btn.textContent = "Bill requested";
    } catch (err) {
      toast("Could not request bill: " + err.message, "error");
      btn.disabled = false;
    }
  });

  qs("#newVisit").addEventListener("click", () => {
    if (!confirm("Clear your orders from this phone and start a new visit?")) return;
    Session.clear();
    window.location.href = "menu.html";
  });

  render();
})();
