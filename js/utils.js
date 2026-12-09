// Small helpers shared by all pages

const money = (n) => (window.APP_CONFIG.CURRENCY || "Rs.") + " " + Math.round(Number(n) || 0).toLocaleString("en-PK");

const qs = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function timeAgo(iso) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins === 1) return "1 min ago";
  if (mins < 60) return mins + " mins ago";
  return Math.floor(mins / 60) + " h ago";
}

function toast(message, type = "ok") {
  let box = qs(".toast-box");
  if (!box) {
    box = document.createElement("div");
    box.className = "toast-box";
    document.body.appendChild(box);
  }
  const t = document.createElement("div");
  t.className = "toast toast-" + type;
  t.textContent = message;
  box.appendChild(t);
  setTimeout(() => t.classList.add("hide"), 2600);
  setTimeout(() => t.remove(), 3000);
}

// Shows a small banner when the site is running without Supabase
function showModeBanner() {
  if (window.DB.mode !== "demo") return;
  const b = document.createElement("div");
  b.className = "demo-banner";
  b.innerHTML = "Demo mode: data is saved only in this browser. Add your Supabase keys in <code>js/config.js</code> to go live.";
  document.body.prepend(b);
}

// Table session: remembers which table the customer is sitting at
// and which orders they placed, so tracking and billing work.
const Session = {
  get table() { return Number(localStorage.getItem("ds360_table")) || null; },
  set table(n) { localStorage.setItem("ds360_table", String(n)); },
  get orders() {
    try { return JSON.parse(localStorage.getItem("ds360_my_orders")) || []; } catch (e) { return []; }
  },
  addOrder(id) {
    const list = Session.orders;
    list.push(id);
    localStorage.setItem("ds360_my_orders", JSON.stringify(list));
  },
  // orders this phone has already rated
  get rated() {
    try { return JSON.parse(localStorage.getItem("ds360_rated")) || []; } catch (e) { return []; }
  },
  markRated(id) {
    localStorage.setItem("ds360_rated", JSON.stringify([...Session.rated, id]));
  },
  clear() {
    localStorage.removeItem("ds360_my_orders");
    localStorage.removeItem("ds360_cart");
  }
};

const STATUS_LABEL = {
  pending: "Order received",
  preparing: "Preparing",
  ready: "Ready to serve",
  served: "Served",
  cancelled: "Cancelled"
};
