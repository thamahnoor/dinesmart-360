// Dark / light mode.
// Loaded in <head> so the saved theme is applied before the page paints
// (no white flash). Adds a toggle button to the header nav on every page.

(function () {
  const KEY = "ds360_theme";
  const root = document.documentElement;

  function saved() {
    const t = localStorage.getItem(KEY);
    if (t === "dark" || t === "light") return t;
    // first visit: follow the phone / computer setting
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function apply(theme) {
    root.setAttribute("data-theme", theme);
    const btn = document.getElementById("themeToggle");
    if (btn) {
      btn.textContent = theme === "dark" ? "☀️" : "🌙";
      btn.title = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
      btn.setAttribute("aria-label", btn.title);
    }
  }

  apply(saved());

  document.addEventListener("DOMContentLoaded", () => {
    const nav = document.querySelector(".site-header .nav");
    if (!nav) return;
    const btn = document.createElement("button");
    btn.id = "themeToggle";
    btn.type = "button";
    btn.className = "theme-toggle no-print";
    nav.appendChild(btn);
    apply(root.getAttribute("data-theme"));
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      localStorage.setItem(KEY, next);
      apply(next);
    });
  });

  // receipts and QR codes always print on white paper
  let beforePrint = null;
  window.addEventListener("beforeprint", () => {
    beforePrint = root.getAttribute("data-theme");
    root.setAttribute("data-theme", "light");
  });
  window.addEventListener("afterprint", () => {
    if (beforePrint) apply(beforePrint);
  });
})();
