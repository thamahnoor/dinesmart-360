// Generates one QR code per restaurant table using QRCode.js

(async function () {
  showModeBanner();

  // menu.html lives next to this page, so build the link from the current address.
  // On Vercel this becomes https://your-site.vercel.app/menu.html?table=N
  const base = window.location.href.replace(/qr\.html.*$/, "") + "menu.html?table=";
  qs("#baseInfo").innerHTML = "Codes point to: <code>" + escapeHtml(base) + "N</code>" +
    (location.protocol === "file:" ? " &middot; Open the deployed site to get codes that phones can use." : "");

  let tables = [];
  try {
    tables = await DB.getTables();
  } catch (err) {
    qs("#qrGrid").innerHTML = `<p>Could not load tables: ${escapeHtml(err.message)}</p>`;
    return;
  }

  qs("#qrGrid").innerHTML = tables.map((t) => `
    <div class="card qr-card">
      <h2 style="margin:0">Table ${t.table_no}</h2>
      <span class="muted small">${t.seats} seats</span>
      <div class="qr" id="qr-${t.table_no}"></div>
      <p class="small" style="margin:0"><strong>Scan to order</strong></p>
      <a class="link no-print" href="${base + t.table_no}">${escapeHtml(base + t.table_no)}</a>
    </div>`).join("");

  if (typeof QRCode === "undefined") {
    toast("QR library could not load. Check your internet connection.", "error");
    return;
  }
  tables.forEach((t) => {
    new QRCode(document.getElementById("qr-" + t.table_no), {
      text: base + t.table_no,
      width: 160,
      height: 160,
      colorDark: "#1f2a2a",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });
  });
})();
