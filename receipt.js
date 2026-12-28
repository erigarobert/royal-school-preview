// Official receipt (only exists for server-verified payments).
const no = decodeURIComponent(location.pathname.split("/").pop());
const t = new URLSearchParams(location.search).get("t") || "";
const box = $("#receipt");
$("#print-btn").addEventListener("click", () => window.print());

api(`/receipts/${encodeURIComponent(no)}?t=${encodeURIComponent(t)}`).then((r) => {
  document.title = `Receipt ${r.receiptNo} · ${r.school.name}`;
  box.innerHTML = `
    ${r.testMode ? `<div class="test-banner"><b>TEST</b><span>Test-mode receipt. No real money was received.</span></div>` : ""}
    <header class="rc-head">
      <img src="/logo.jpeg" alt="${esc(r.school.name)} crest" width="84" height="84" />
      <div>
        <h1>${esc(r.school.name)}</h1>
        <p>${esc(r.school.address)}${r.school.phone ? ` · ${esc(r.school.phone)}` : ""}${r.school.email ? ` · ${esc(r.school.email)}` : ""}</p>
        <p class="rc-motto">${esc(r.school.motto)}</p>
      </div>
      <div class="rc-stamp"><span>PAID</span><small>Verified</small></div>
    </header>
    <div class="rc-title"><h2>Official Payment Receipt</h2><div><small>Receipt no.</small><b>${esc(r.receiptNo)}</b></div></div>
    <div class="rc-grid">
      <div><small>Learner</small><b>${esc(r.student.name)}</b></div>
      <div><small>Admission no.</small><b>${esc(r.student.admissionNo)}</b></div>
      <div><small>Class</small><b>${esc(r.student.class)}</b></div>
      <div><small>Paid by</small><b>${esc(r.payer.name)}</b></div>
      <div><small>Payment date</small><b>${fmtDate(r.verifiedAt)}</b></div>
      <div><small>Method</small><b>${esc(r.method)}</b></div>
    </div>
    <table class="rc-table"><thead><tr><th>Description</th><th>Category</th><th>Amount</th></tr></thead>
      <tbody><tr><td>${esc(r.description)}</td><td>${esc(r.category)}</td><td>${fmtUGX(r.amount)}</td></tr></tbody>
      <tfoot><tr><td colspan="2">Total paid</td><td>${fmtUGX(r.amount)}</td></tr></tfoot></table>
    <div class="rc-verify">
      <div><small>Transaction reference</small><b>${esc(r.txRef)}</b></div>
      <div><small>Gateway reference</small><b>${esc(r.providerRef || "—")}</b></div>
      <div><small>Verification status</small><b class="ok">✓ ${esc(r.status)} by payment gateway</b></div>
    </div>
    <p class="rc-foot">${esc(r.school.footer)} This receipt was generated automatically after the payment was verified with the payment provider.</p>`;
}).catch((ex) => {
  box.innerHTML = `<div class="result"><div class="icon bad">✕</div><h2>Receipt not available</h2><p>${esc(ex.message)}</p></div>`;
  $("#print-btn").hidden = true;
});
