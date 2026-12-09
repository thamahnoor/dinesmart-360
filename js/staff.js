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
