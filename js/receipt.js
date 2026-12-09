// Digital receipts: a plain-text receipt the customer can share,
// send by WhatsApp or email, or download, instead of a paper slip.

const Receipt = {
  // short, readable receipt number from the date + first order id, e.g. DS-251209-4F2A
  number(orders) {
    const first = orders.map((o) => o.created_at).sort()[0] || new Date().toISOString();
    const d = new Date(first);
    const date = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    const id = String(orders[0].id).replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase().padStart(4, "0");
    return "DS-" + date + "-" + id;
  },

  build({ table, orders, grouped, subtotal, tax, total, taxRate }) {
    const name = window.APP_CONFIG.RESTAURANT_NAME || "DineSmart 360";
    const number = this.number(orders);
    const width = 34;
    const line = (left, right) => {
      const gap = Math.max(1, width - left.length - right.length);
      return left + " ".repeat(gap) + right;
    };
    const rows = Object.entries(grouped).map(([item, g]) => {
      const left = `${g.qty} x ${item}`;
      return line(left.length > 23 ? left.slice(0, 22) + "…" : left, money(g.qty * g.price));
    });
    const text = [
      name,
      "Receipt " + number,
      "Table " + table + " · " + new Date().toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" }),
      "-".repeat(width),
      ...rows,
      "-".repeat(width),
      line("Subtotal", money(subtotal)),
      line("Service tax (" + Math.round(taxRate * 100) + "%)", money(tax)),
      line("TOTAL", money(total)),
      "",
      "Thank you for dining with us!"
    ].join("\n");
    return { number, text };
  },

  download(receipt) {
    const blob = new Blob([receipt.text], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = receipt.number + ".txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
};
