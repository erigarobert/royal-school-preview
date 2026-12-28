// Shared helpers for secondary pages.
window.$ = (s, el = document) => el.querySelector(s);
window.$$ = (s, el = document) => [...el.querySelectorAll(s)];
window.esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
window.fmtUGX = (n) => "UGX " + Number(n || 0).toLocaleString("en-UG");
window.fmtDate = (iso) => {
  if (!iso) return "";
  const d = new Date(/Z$|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso.replace(" ", "T") + "Z");
  return d.toLocaleString("en-UG", { timeZone: "Africa/Kampala", dateStyle: "medium", timeStyle: "short" });
};
window.api = async (path, body, method) => {
  const opts = body === undefined && !method ? {} : {
    method: method || "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" }, body: body === undefined ? undefined : JSON.stringify(body),
  };
  const res = await fetch("/api" + path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong. Please try again."), { status: res.status });
  return data;
};
window.busy = (btn, on, label = "Please wait…") => {
  if (on) { btn.dataset.label = btn.innerHTML; btn.innerHTML = `<span class="spinner"></span> ${label}`; btn.disabled = true; }
  else if (btn.dataset.label) { btn.innerHTML = btn.dataset.label; btn.disabled = false; }
};
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
