// Staff page guard: send people to the login page if they are not signed in.
// Usage on a staff page:  requireStaff(["kitchen", "admin"]).then(staff => { ... })

async function requireStaff(allowedRoles) {
  showModeBanner();
  const staff = await DB.currentStaff();
  if (!staff) {
    window.location.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop());
    return new Promise(() => {}); // stop the page from continuing
  }
  if (allowedRoles && !allowedRoles.includes(staff.role)) {
    document.querySelector("main").innerHTML = `<div class="card empty" style="margin-top:2rem">
      <span class="icon big">lock</span><h3>No access</h3>
      <p>You are signed in as <strong>${escapeHtml(staff.role)}</strong>. This page is for: ${allowedRoles.join(", ")}.</p>
      <button class="btn" id="switchUser">Sign in as someone else</button></div>`;
    document.getElementById("switchUser").onclick = async () => { await DB.signOut(); location.href = "login.html"; };
    return new Promise(() => {});
  }
  const who = document.getElementById("staffName");
  if (who) who.textContent = (staff.full_name || "Staff") + " · " + staff.role;
  const out = document.getElementById("signOut");
  if (out) out.onclick = async () => { await DB.signOut(); location.href = "login.html"; };
  return staff;
}

// Short two-tone beep for new orders and table calls.
// Browsers block audio until the user clicks something, so the page
// shows a button that switches the sound on (and off again).
function createAlertSound(button) {
  let ctx = null;

  function update() {
    button.innerHTML = ctx
      ? '<span class="icon">notifications_active</span> Sound on'
      : '<span class="icon">notifications_off</span> Enable sound';
    button.classList.toggle("btn-primary", Boolean(ctx));
  }

  function play() {
    if (!ctx) return;
    const start = ctx.currentTime;
    [[0, 880], [0.18, 1175]].forEach(([delay, freq]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start + delay);
      gain.gain.exponentialRampToValueAtTime(0.3, start + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + delay + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start + delay);
      osc.stop(start + delay + 0.16);
    });
  }

  button.addEventListener("click", () => {
    if (ctx) { ctx.close(); ctx = null; }
    else { ctx = new (window.AudioContext || window.webkitAudioContext)(); play(); }
    update();
  });
  update();
  return { play };
}
