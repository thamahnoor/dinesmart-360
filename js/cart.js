// Shopping cart - saved in localStorage so it survives a page refresh.
// Shape: { "<menuItemId>": quantity }

const Cart = {
  KEY: "ds360_cart",

  read() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { return {}; }
  },

  write(cart) {
    localStorage.setItem(this.KEY, JSON.stringify(cart));
  },

  qty(id) {
    return this.read()[id] || 0;
  },

  change(id, delta) {
    const cart = this.read();
    const next = (cart[id] || 0) + delta;
    if (next <= 0) delete cart[id];
    else cart[id] = Math.min(next, 20); // simple safety limit per item
    this.write(cart);
  },

  clear() {
    localStorage.removeItem(this.KEY);
  },

  // Joins the cart with menu data -> [{ id, name, price, qty, lineTotal, prep_minutes }]
  lines(menu) {
    const cart = this.read();
    return Object.entries(cart)
      .map(([id, qty]) => {
        const item = menu.find((m) => String(m.id) === String(id));
        return item ? { ...item, qty, lineTotal: item.price * qty } : null;
      })
      .filter(Boolean);
  },

  totals(menu) {
    const lines = this.lines(menu);
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const tax = subtotal * (window.APP_CONFIG.TAX_RATE || 0);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    // dishes cook in parallel, so estimate = slowest dish + a small buffer per extra item
    const eta = lines.length ? Math.max(...lines.map((l) => l.prep_minutes || 10)) + Math.min(count - 1, 10) : 0;
    return { lines, subtotal, tax, total: subtotal + tax, count, eta };
  }
};
