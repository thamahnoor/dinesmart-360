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
      ${o.status === "served" ? feedbackBox(o) : ""}
    </article>`;
  }

  // ---------- ratings & feedback (after the food is served) ----------
  const drafts = {}; // orderId -> { rating, comment } so a refresh keeps what was typed

  function feedbackBox(o) {
    if (Session.rated.includes(o.id)) {
      return `<p class="feedback-done"><span class="icon">check_circle</span> Thanks for rating this order!</p>`;
    }
    const d = drafts[o.id] || { rating: 0, comment: "" };
    return `<form class="feedback-form" data-order="${escapeHtml(o.id)}">
      <div class="small"><strong>How was your food?</strong></div>
      <div class="stars" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) =>
        `<button type="button" class="star ${n <= d.rating ? "on" : ""}" data-star="${n}" role="radio"
          aria-checked="${n === d.rating}" aria-label="${n} star${n > 1 ? "s" : ""}">★</button>`).join("")}</div>
      <textarea name="comment" maxlength="500" placeholder="Anything we should know? (optional)">${escapeHtml(d.comment)}</textarea>
      <button class="btn btn-primary btn-sm" type="submit">Send feedback</button>
    </form>`;
  }

  qs("#orders").addEventListener("click", (e) => {
    const star = e.target.closest("[data-star]");
    if (!star) return;
    const form = star.closest(".feedback-form");
    const id = form.dataset.order;
    drafts[id] = { rating: Number(star.dataset.star), comment: form.comment.value };
    qsa(".star", form).forEach((s) => {
      const on = Number(s.dataset.star) <= drafts[id].rating;
      s.classList.toggle("on", on);
      s.setAttribute("aria-checked", String(Number(s.dataset.star) === drafts[id].rating));
    });
  });

  qs("#orders").addEventListener("input", (e) => {
    const form = e.target.closest(".feedback-form");
    if (!form) return;
    const id = form.dataset.order;
    drafts[id] = { rating: (drafts[id] || {}).rating || 0, comment: form.comment.value };
  });

  qs("#orders").addEventListener("submit", async (e) => {
    const form = e.target.closest(".feedback-form");
    if (!form) return;
    e.preventDefault();
    const id = form.dataset.order;
    const d = drafts[id] || {};
    if (!d.rating) { toast("Please tap a star first", "error"); return; }
    const btn = form.querySelector("[type=submit]");
    btn.disabled = true;
    try {
      await DB.submitFeedback(id, table, d.rating, (d.comment || "").trim());
      Session.markRated(id);
      delete drafts[id];
      toast("Thank you for your feedback!");
      render();
    } catch (err) {
      // already rated from another phone at this table: treat as done
      if (/already|duplicate/i.test(err.message)) { Session.markRated(id); render(); return; }
      toast("Could not send feedback: " + err.message, "error");
      btn.disabled = false;
    }
  });

  async function render() {
    // don't redraw while the customer is typing feedback
    if (document.activeElement && document.activeElement.closest(".feedback-form")) {
      setTimeout(render, 5000);
      return;
    }
    const ids = Session.orders;
    if (!ids.length) {
      qs("#orders").innerHTML = `<div class="card empty"><span class="icon big">restaurant</span>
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
