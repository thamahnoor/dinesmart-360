// Order tracking page: live status of the customer's orders + waiter call.

(async function () {
  showModeBanner();

  const table = Session.table;
  qs("#tablePill").textContent = table ? "Table " + table : "No table";

  // an order id in the URL (right after checkout) is added to the session
  const justPlaced = getParam("order");
  if (justPlaced && !Session.orders.includes(justPlaced)) Session.addOrder(justPlaced);
  if (justPlaced) toast("Order sent to the kitchen!");

  const STEPS = ["pending", "preparing", "ready", "served"];

  function progress(status) {
    const idx = STEPS.indexOf(status);
    return `<div class="progress">${STEPS.map((s, i) => `
      <div class="progress-step ${i <= idx ? "done" : ""} ${i === idx ? "current" : ""}">
        <div class="dot">${i < idx ? "✓" : i + 1}</div>${STATUS_LABEL[s]}
      </div>`).join("")}</div>`;
  }

  function orderCard(o, n) {
    const rows = o.order_items.map((i) =>
      `<tr><td>${i.qty} × ${escapeHtml(i.name)}</td><td>${money(i.price * i.qty)}</td></tr>`).join("");
    return `<article class="card order-card">
      <div class="row between">
        <div><h3 style="margin:0">Order #${n}</h3><span class="muted small">Placed ${timeAgo(o.created_at)}</span></div>
        <span class="badge badge-${o.status}">${STATUS_LABEL[o.status] || o.status}</span>
      </div>
      ${o.status === "cancelled" ? `<p class="muted">This order was cancelled. Please ask a waiter if this is a mistake.</p>` : progress(o.status)}
      <table class="items-table">${rows}
        <tr><td><strong>Order total</strong></td><td><strong>${money(o.total)}</strong></td></tr>
      </table>
      ${o.note ? `<p class="small muted" style="margin-top:0.6rem">Note: ${escapeHtml(o.note)}</p>` : ""}
    </article>`;
  }

  async function render() {
    const ids = Session.orders;
    if (!ids.length) {
      qs("#orders").innerHTML = `<div class="card empty"><div class="big">🍽️</div>
        <h3>No orders yet</h3><p>Your orders will show up here once you place them.</p>
        <a class="btn btn-primary" href="menu.html">Go to menu</a></div>`;
      return;
    }
    const results = await Promise.all(ids.map((id) => DB.getOrder(id).catch(() => null)));
    const orders = results.filter(Boolean);
    qs("#orders").innerHTML = orders.map((o, i) => orderCard(o, i + 1)).reverse().join("");
  }

  await render();

  // live updates from the kitchen, plus a slow refresh to keep "x mins ago" correct
  DB.subscribe("orders", render);
  setInterval(render, 30000);

  // ---------- waiter call ----------
  qsa("[data-call]").forEach((btn) => btn.addEventListener("click", async () => {
    if (!table) { toast("Please scan your table QR code first", "error"); return; }
    btn.disabled = true;
    try {
      await DB.callWaiter(table, btn.dataset.call);
      toast("A waiter has been notified");
    } catch (err) {
      toast("Could not call waiter: " + err.message, "error");
    }
    // stop accidental repeated taps
    setTimeout(() => (btn.disabled = false), 15000);
  }));
})();
