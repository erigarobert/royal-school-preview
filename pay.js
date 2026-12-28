// Parent payment journey. The browser NEVER decides a payment's outcome:
// the result page asks the server, which verifies with the payment provider.
const CAT = { admission: "Admission fees", tuition: "Tuition fees", registration: "Registration fees", materials: "Learning materials", other: "Other approved charges" };
const state = { student: null, invoices: [], fees: [], choice: null, idem: null };
const forms = { 1: $("#s1"), 2: $("#s2"), 3: $("#s3") };

api("/pay/config").then((c) => { $("#test-banner").hidden = !c.testMode; }).catch(() => {});

function go(n) {
  Object.entries(forms).forEach(([k, f]) => (f.hidden = Number(k) !== n));
  $$(".stepper li").forEach((li) => {
    const s = Number(li.dataset.s);
    li.className = s < n ? "done" : s === n ? "now" : "";
  });
  $$(".form-error").forEach((e) => (e.textContent = ""));
  forms[n].querySelector("input:not([type=hidden]):not([type=radio]):not([type=checkbox])")?.focus();
}
function fail(form, msg) { form.querySelector(".form-error").textContent = msg; }
function invalid(form) {
  let first = null;
  $$("input[required], input[pattern], input[type=email]", form).forEach((el) => {
    const ok = el.checkValidity();
    el.classList.toggle("invalid", !ok);
    if (!ok && !first) first = el;
  });
  first?.focus();
  return !!first;
}

// ---- Step 1: find learner ----
forms[1].addEventListener("submit", async (e) => {
  e.preventDefault();
  if (invalid(forms[1])) return fail(forms[1], "Please enter the admission number.");
  const btn = forms[1].querySelector("button[type=submit]");
  busy(btn, true, "Finding learner…");
  try {
    const d = await api("/pay/lookup", { admissionNo: forms[1].admissionNo.value.trim() });
    Object.assign(state, { student: d.student, invoices: d.invoices, fees: d.fees, choice: null });
    renderPayables();
    go(2);
  } catch (ex) { fail(forms[1], ex.message); }
  finally { busy(btn, false); }
});

function renderPayables() {
  const s = state.student;
  $("[data-av]").textContent = s.name[0];
  $("[data-sname]").textContent = s.name;
  $("[data-sclass]").textContent = `${s.class} · ${s.admissionNo}`;
  const inv = state.invoices.map((i) => `
    <label class="choice"><input type="radio" name="item" value="inv:${i.id}" />
      <span class="c-main"><strong>${esc(i.description)}</strong><small>${esc(i.invoice_no)}${i.paid ? ` · paid ${fmtUGX(i.paid)} of ${fmtUGX(i.amount)}` : ""}${i.due_date ? ` · due ${esc(i.due_date)}` : ""}</small></span>
      <span class="c-amt">${fmtUGX(i.balance)}</span></label>`).join("");
  const fees = state.fees.map((f) => `
    <label class="choice"><input type="radio" name="item" value="fee:${f.id}" />
      <span class="c-main"><strong>${esc(f.name)}</strong><small>${esc(CAT[f.category] || f.category)}${f.term ? ` · ${esc(f.term)}` : ""}</small></span>
      <span class="c-amt">${fmtUGX(f.amount)}</span></label>`).join("");
  $("#payables").innerHTML =
    (inv ? `<span class="choice-group-label">Outstanding invoices</span><div class="choice-list">${inv}</div>` : "") +
    (fees ? `<span class="choice-group-label">${inv ? "Other school charges" : "School charges"}</span><div class="choice-list">${fees}</div>` : "") ||
    `<div class="status-note"><p>There is nothing to pay online for this learner right now. If you believe this is wrong, please <a href="/#contact">contact the school office</a>.</p></div>`;
  forms[2].querySelector("button[type=submit]").hidden = !(inv || fees);
  $("#partial").hidden = true;
}
forms[2].addEventListener("change", (e) => {
  if (e.target.name === "item") {
    const isInv = e.target.value.startsWith("inv:");
    $("#partial").hidden = !isInv;
    if (!isInv) { forms[2].partial.checked = false; $("[data-partial-amount]").hidden = true; }
  }
  if (e.target.name === "partial") $("[data-partial-amount]").hidden = !e.target.checked;
});
$("[data-change]").addEventListener("click", () => go(1));

// ---- Step 2: choose item ----
forms[2].addEventListener("submit", (e) => {
  e.preventDefault();
  const sel = forms[2].querySelector("input[name=item]:checked");
  if (!sel) return fail(forms[2], "Please choose what you are paying for.");
  const [kind, id] = sel.value.split(":");
  let item, amount;
  if (kind === "inv") {
    item = state.invoices.find((i) => String(i.id) === id);
    amount = item.balance;
    if (forms[2].partial.checked) {
      const a = Number(forms[2].amount.value);
      const min = Math.min(1000, item.balance);
      if (!Number.isInteger(a) || a < min || a > item.balance) return fail(forms[2], `Enter an amount between ${fmtUGX(min)} and ${fmtUGX(item.balance)}.`);
      amount = a;
    }
    state.choice = { invoiceId: item.id, label: item.description, category: item.category, amount, partial: amount !== item.balance };
  } else {
    item = state.fees.find((f) => String(f.id) === id);
    state.choice = { feeItemId: item.id, label: item.name + (item.term ? ` – ${item.term}` : ""), category: item.category, amount: item.amount };
  }
  state.idem = crypto.randomUUID();
  $("#summary").innerHTML = `
    <div><span>Learner</span><b>${esc(state.student.name)} (${esc(state.student.admissionNo)})</b></div>
    <div><span>For</span><b>${esc(state.choice.label)}</b></div>
    <div><span>Category</span><b>${esc(CAT[state.choice.category] || state.choice.category)}</b></div>
    <div class="total"><span>Amount</span><b>${fmtUGX(state.choice.amount)}</b></div>`;
  go(3);
});
$("[data-back]").addEventListener("click", () => go(2));

// ---- Step 3: initiate & redirect to the provider's hosted checkout ----
forms[3].addEventListener("submit", async (e) => {
  e.preventDefault();
  if (invalid(forms[3])) return fail(forms[3], "Please complete the highlighted fields.");
  const btn = $("[data-paybtn]");
  busy(btn, true, "Connecting to secure payment…");
  try {
    const f = forms[3];
    const d = await api("/pay/initiate", {
      idempotencyKey: state.idem,
      admissionNo: state.student.admissionNo,
      invoiceId: state.choice.invoiceId, feeItemId: state.choice.feeItemId,
      amount: state.choice.partial ? state.choice.amount : undefined,
      method: f.method.value, payerName: f.payerName.value, payerPhone: f.payerPhone.value, payerEmail: f.payerEmail.value,
    });
    if (d.link) { location.href = d.link; return; }
    fail(f, "This payment has already been processed. Please start again if you need to make another payment.");
  } catch (ex) { fail(forms[3], ex.message); }
  busy(btn, false);
});

// ---- Return from checkout: poll the server for the verified outcome ----
const qs = new URLSearchParams(location.search);
if (location.pathname === "/pay/complete" && qs.get("tx_ref")) {
  $("#flow").hidden = true;
  const box = $("#result");
  box.hidden = false;
  const txRef = qs.get("tx_ref"), t = qs.get("t") || "";
  const hint = /cancel/i.test(qs.get("status") || "") ? "cancelled" : "";
  let tries = 0;
  const render = (d) => {
    const amount = d ? `<p><b>${fmtUGX(d.amount)}</b> · ${esc(d.description)}<br><small>Reference: ${esc(txRef)}</small></p>` : "";
    if (!d || d.status === "PENDING") {
      box.innerHTML = `<div class="result"><div class="icon wait"><span class="spinner"></span></div><h2>Confirming your payment…</h2>
        <p>Please approve the payment on your phone if asked. We are checking with the payment provider. This page updates automatically.</p>${amount}
        ${tries > 40 ? `<p class="hint">Still pending. If you approved the payment, it will be confirmed shortly and a receipt sent. You can safely close this page.</p>` : ""}</div>`;
    } else if (d.status === "SUCCESSFUL") {
      box.innerHTML = `<div class="result"><div class="icon ok">✓</div><h2>Payment successful</h2>
        <p>Your payment has been verified. Thank you!</p>${amount}
        <div class="actions"><a class="btn btn-gold" href="${esc(d.receiptUrl)}">View &amp; download receipt</a><a class="btn btn-outline" href="/">Back to website</a></div></div>`;
    } else if (d.status === "REVIEW") {
      box.innerHTML = `<div class="result"><div class="icon wait">!</div><h2>Payment under review</h2>
        <p>We received a response that needs to be checked by the school's finance office. You will be contacted. Please keep your reference.</p>${amount}</div>`;
    } else {
      const cancelled = d.status === "CANCELLED";
      box.innerHTML = `<div class="result"><div class="icon bad">✕</div><h2>Payment ${cancelled ? "cancelled" : "not completed"}</h2>
        <p>${cancelled ? "You cancelled the payment." : "The payment provider did not complete this payment."} No money was taken for this attempt.</p>${amount}
        <div class="actions"><a class="btn btn-navy" href="/pay">Try again</a><a class="btn btn-outline" href="/#contact">Contact the school</a></div></div>`;
    }
  };
  const poll = async () => {
    tries++;
    try {
      const d = await api(`/pay/status/${encodeURIComponent(txRef)}?t=${encodeURIComponent(t)}${hint ? "&hint=cancelled" : ""}`);
      $("#test-banner").hidden = !d.testMode;
      render(d);
      if (d.status === "PENDING" && tries < 60) setTimeout(poll, tries < 10 ? 3000 : 6000);
    } catch (ex) {
      box.innerHTML = `<div class="result"><div class="icon bad">?</div><h2>Payment not found</h2><p>${esc(ex.message)}</p><div class="actions"><a class="btn btn-navy" href="/pay">Start a payment</a></div></div>`;
    }
  };
  render(null);
  poll();
}
