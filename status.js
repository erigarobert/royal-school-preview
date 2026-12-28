// Application status lookup (reference + phone must both match).
const LABEL = { SUBMITTED: "Submitted", UNDER_REVIEW: "Under review", INFO_REQUESTED: "More information needed", APPROVED: "Approved", REJECTED: "Not successful", ENROLLED: "Enrolled" };
const EXPLAIN = {
  SUBMITTED: "We have received the application. Our admissions team will review it soon.",
  UNDER_REVIEW: "Our admissions team is reviewing the application.",
  INFO_REQUESTED: "We need a little more information. Please see the note below or contact the school office.",
  APPROVED: "Congratulations! The application has been approved. The school will contact you about registration.",
  REJECTED: "We are unable to offer a place at this time. Please contact the school office if you have questions.",
  ENROLLED: "Welcome to the Royal family! Your child has been enrolled.",
};
const form = $("#status-form"), out = $("#status-result");
const qs = new URLSearchParams(location.search);
if (qs.get("ref")) form.ref.value = qs.get("ref");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = form.querySelector(".form-error");
  err.textContent = "";
  if (!form.ref.checkValidity() || !form.phone.checkValidity()) { err.textContent = "Please enter your reference and a valid phone number."; return; }
  const btn = form.querySelector("button");
  busy(btn, true, "Checking…");
  try {
    const d = await api("/admissions/status", { ref: form.ref.value, phone: form.phone.value });
    out.hidden = false;
    out.innerHTML = `
      <p class="choice-group-label">Application ${esc(d.ref)}</p>
      <h2 class="st-title">${esc(d.child)} · ${esc(d.programme)}</h2>
      <span class="status-badge st-${esc(d.status)}">${esc(LABEL[d.status] || d.status)}</span>
      <p class="st-explain">${esc(EXPLAIN[d.status] || "")}</p>
      ${d.note && ["INFO_REQUESTED", "APPROVED", "REJECTED"].includes(d.status) ? `<div class="status-note"><p><b>Note from the school:</b> ${esc(d.note)}</p></div>` : ""}
      <ol class="timeline">${d.events.map((ev) => `<li><strong>${esc(LABEL[ev.status] || ev.status)}</strong><small>${fmtDate(ev.created_at)}</small>${ev.note ? `<p>${esc(ev.note)}</p>` : ""}</li>`).join("")}</ol>`;
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (ex) {
    out.hidden = true;
    err.textContent = ex.message;
  } finally { busy(btn, false); }
});
if (qs.get("ref")) form.phone.focus();
