/* =========================================================
   Royal Kindergarten & Primary School — home page script
   Content comes from the platform API (/api/site) and is
   managed by staff in the Staff portal (/admin).
   ========================================================= */
document.documentElement.classList.remove("no-js");
// The site is split into pages (home, /about, /admissions, ...), all sharing this script.
// A section that is not on this page answers with a detached stand-in, so its code runs harmlessly.
const $ = (s, el = document) => el.querySelector(s) || (el === document && /^#[\w-]+$/.test(s) ? document.createElement("div") : null);
const PAGE = document.body.dataset.page || "home";
const QS = new URLSearchParams(location.search);
// "#gallery" -> the page that holds it ("/life#gallery"), using the page map the server writes.
function pageLink(href) {
  if (!href || href[0] !== "#" || document.getElementById(href.slice(1))) return href;
  const a = document.querySelector(`#page-map a[data-id="${href.slice(1)}"]`);
  return a ? a.getAttribute("href") : href;
}
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmtUGX = (n) => "UGX " + Number(n).toLocaleString("en-UG");
const icon = (id, cls = "ic") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
let SITE = null;

async function api(path, body) {
  const res = await fetch("/api" + path, body === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

/* ---------- Campaign tracking: links like /?ref=radio-adjumani ---------- */
const CAMPAIGN_REF = (() => {
  let r = new URLSearchParams(location.search).get("ref");
  try { if (r) sessionStorage.setItem("rks_ref", r); else r = sessionStorage.getItem("rks_ref"); } catch {}
  return r && /^[A-Za-z0-9_-]{2,40}$/.test(r) ? r : null;
})();
if (CAMPAIGN_REF) {
  let sent = false;
  try { sent = sessionStorage.getItem("rks_ref_sent") === CAMPAIGN_REF; } catch {}
  if (!sent) api("/track", { ref: CAMPAIGN_REF }).then(() => { try { sessionStorage.setItem("rks_ref_sent", CAMPAIGN_REF); } catch {} }).catch(() => {});
}

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, ms = 4200) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}

/* ---------- Header, progress, back-to-top ---------- */
const header = $(".site-header"), progress = $(".scroll-progress"), toTop = $("#to-top");
function onScroll() {
  const y = scrollY;
  header.classList.toggle("scrolled", y > 20);
  const h = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  toTop.hidden = y < 900;
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();
toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" }));

/* ---------- Mobile drawer ---------- */
const navToggle = $(".nav-toggle");
function setNav(open) {
  document.body.classList.toggle("nav-open", open);
  navToggle.setAttribute("aria-expanded", open);
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
navToggle.addEventListener("click", () => setNav(!document.body.classList.contains("nav-open")));
$$(".main-nav a").forEach((a) => a.addEventListener("click", () => setNav(false)));
document.addEventListener("click", (e) => {
  if (document.body.classList.contains("nav-open") && !e.target.closest(".main-nav, .nav-toggle")) setNav(false);
});

/* Dropdown menus: click/tap to open, hover on desktop (CSS), Escape or outside click to close. */
const subToggles = $$(".sub-toggle");
function closeSubs(except) {
  subToggles.forEach((b) => { if (b !== except) b.setAttribute("aria-expanded", "false"); });
}
subToggles.forEach((b) => {
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = b.getAttribute("aria-expanded") !== "true";
    closeSubs(b);
    b.setAttribute("aria-expanded", open);
    if (open && matchMedia("(min-width: 1025px)").matches) $(".sub a", b.parentElement)?.focus({ preventScroll: true });
  });
  b.parentElement.addEventListener("keydown", (e) => {
    const links = $$(".sub a", b.parentElement), i = links.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); b.setAttribute("aria-expanded", "true"); links[(i + 1) % links.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); links[(i - 1 + links.length) % links.length]?.focus(); }
    if (e.key === "Escape" && b.getAttribute("aria-expanded") === "true") { e.stopPropagation(); closeSubs(); b.focus(); }
  });
  // Leaving a desktop dropdown with the keyboard closes it.
  b.parentElement.addEventListener("focusout", (e) => { if (!b.parentElement.contains(e.relatedTarget) && matchMedia("(min-width: 1025px)").matches) b.setAttribute("aria-expanded", "false"); });
});
document.addEventListener("click", (e) => { if (!e.target.closest(".has-sub")) closeSubs(); });
$$(".sub a").forEach((a) => a.addEventListener("click", () => closeSubs()));

// Highlight the menu (and its parent dropdown) for the section on screen.
const navLinks = $$(".main-nav .menu a[href^='#']");
const sectionObs = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${en.target.id}`));
    subToggles.forEach((b) => b.classList.toggle("active", !!$(".sub a.active", b.parentElement)));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
navLinks.forEach((a) => { const s = $(a.getAttribute("href")); if (s) sectionObs.observe(s); });

/* ---------- Reveal on scroll ---------- */
const revealObs = new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); revealObs.unobserve(en.target); } });
}, { threshold: .1, rootMargin: "0px 0px -30px 0px" });
function observeReveals(root = document) { $$(".reveal:not(.in), .bars:not(.in)", root).forEach((el) => revealObs.observe(el)); }

/* ---------- Hero slideshow ---------- */
(function hero() {
  const slides = $$(".hero-slide"), dots = $$(".hero-dots button"), cap = $("#hero-caption"), pauseBtn = $("#hero-pause");
  let i = 0, timer = null, paused = prefersReduced;
  const show = (n) => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle("is-on", k === i));
    dots.forEach((d, k) => d.setAttribute("aria-current", k === i ? "true" : "false"));
    cap.textContent = slides[i].dataset.caption;
    const img = $("img", slides[(i + 1) % slides.length]); if (img) img.loading = "eager"; // warm the next photo
  };
  const play = () => { clearInterval(timer); if (!paused) timer = setInterval(() => show(i + 1), 6500); };
  const setPaused = (p) => {
    paused = p;
    pauseBtn.innerHTML = icon(p ? "i-play" : "i-pause");
    pauseBtn.setAttribute("aria-label", p ? "Play slideshow" : "Pause slideshow");
    play();
  };
  dots.forEach((d, k) => d.addEventListener("click", () => { show(k); play(); }));
  pauseBtn.addEventListener("click", () => setPaused(!paused));
  document.addEventListener("visibilitychange", () => (document.hidden ? clearInterval(timer) : play()));
  setPaused(paused);
})();

/* ---------- Animated counters ---------- */
const countObs = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    countObs.unobserve(en.target);
    const el = en.target, to = Number(el.dataset.count), suffix = el.dataset.suffix || "";
    if (prefersReduced) return;
    const from = el.hasAttribute("data-plain") ? to - 40 : 0, t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      el.textContent = v + (p === 1 ? suffix : "");
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}, { threshold: .6 });
$$("[data-count]").forEach((el) => countObs.observe(el));


/* ---------- Accessible tabs (academics, parents' corner) ---------- */
$$("[role=tablist]").forEach((list) => {
  const tabs = $$("[role=tab]", list);
  const select = (btn, focus) => {
    tabs.forEach((t) => {
      const on = t === btn;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      $("#" + t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) btn.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") select(tabs[(i + 1) % tabs.length], true);
      if (e.key === "ArrowLeft") select(tabs[(i - 1 + tabs.length) % tabs.length], true);
    });
  });
  list._select = (id) => { const t = tabs.find((x) => x.id === id); if (t) select(t); };
});

/* ---------- Lightbox ---------- */
// Video captions are stored as "Video: …"; the play badge already says it is a video.
const capText = (c) => { const t = String(c).replace(/^Video: /, ""); return t.charAt(0).toUpperCase() + t.slice(1); };
const lb = $("#lightbox"), lbImg = $(".lb-img", lb), lbVideo = $(".lb-video", lb);
let lbItems = [], lbIndex = 0, lbReturn = null;
function lbShow(i) {
  lbIndex = (i + lbItems.length) % lbItems.length;
  const g = lbItems[lbIndex];
  lbVideo.pause();
  if (g.video) {
    lbImg.hidden = true; lbImg.removeAttribute("src");
    lbVideo.hidden = false; lbVideo.poster = g.poster || ""; lbVideo.src = g.src;
    lbVideo.play().catch(() => {}); // starts when the browser allows; otherwise the play button is there
  } else {
    lbVideo.hidden = true; lbVideo.removeAttribute("src"); lbVideo.load();
    lbImg.hidden = false; lbImg.src = g.src; lbImg.alt = g.caption;
  }
  $(".lb-label", lb).textContent = g.event || g.album || "";
  $(".lb-cap", lb).textContent = capText(g.caption);
  $(".lb-count", lb).textContent = lbItems.length > 1 ? `${lbIndex + 1} / ${lbItems.length}` : "";
  $$(".lb-prev, .lb-next", lb).forEach((b) => (b.hidden = lbItems.length < 2));
  const next = lbItems[(lbIndex + 1) % lbItems.length]; if (next && !next.video) new Image().src = next.src;
}
function openLightbox(items, i = 0) {
  if (!items.length) return;
  lbItems = items; lbReturn = document.activeElement;
  lbShow(i); lb.hidden = false; document.body.style.overflow = "hidden";
  $(".lb-close", lb).focus();
}
function closeLightbox() { if (lb.hidden) return; lbVideo.pause(); lb.hidden = true; document.body.style.overflow = ""; lbReturn?.focus?.(); }
lb.addEventListener("click", (e) => {
  if (e.target === lb || e.target.closest(".lb-close")) closeLightbox();
  else if (e.target.closest(".lb-prev")) lbShow(lbIndex - 1);
  else if (e.target.closest(".lb-next")) lbShow(lbIndex + 1);
});
let touchX = null;
lb.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
lb.addEventListener("touchend", (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX; touchX = null;
  if (Math.abs(dx) > 50) lbShow(lbIndex + (dx < 0 ? 1 : -1));
});
addEventListener("keydown", (e) => {
  if (lb.hidden) return;
  if (e.key === "ArrowRight") lbShow(lbIndex + 1);
  if (e.key === "ArrowLeft") lbShow(lbIndex - 1);
  if (e.key === "Tab") { e.preventDefault(); $(".lb-close", lb).focus(); }
});

/* ---------- Gallery: albums, filters, load more ---------- */
const GALLERY_STEP = matchMedia("(max-width: 600px)").matches ? 6 : 12; // fewer photos at a time on phones
let gallery = [], galleryFilter = "All", galleryShown = GALLERY_STEP;
// "All" interleaves albums so the first screen shows a mix of school life.
function interleave(list) {
  const groups = [];
  list.forEach((g) => { let grp = groups.find((x) => x.album === g.album); if (!grp) groups.push((grp = { album: g.album, items: [] })); grp.items.push(g); });
  const out = [];
  for (let i = 0; out.length < list.length; i++) groups.forEach((grp) => grp.items[i] && out.push(grp.items[i]));
  return out;
}
const galleryView = () => (galleryFilter === "All" ? interleave(gallery) : gallery.filter((g) => g.album === galleryFilter));
function renderGalleryFilters() {
  const counts = gallery.reduce((m, g) => ((m[g.album] = (m[g.album] || 0) + 1), m), {});
  const order = (SITE?.albums || []).filter((a) => counts[a]).concat(Object.keys(counts).filter((a) => !(SITE?.albums || []).includes(a)));
  $("#gallery-filters").innerHTML = ["All", ...order].map((a) =>
    `<button type="button" class="chip" data-filter="${esc(a)}" aria-pressed="${a === galleryFilter}">${esc(a)}<small>${a === "All" ? gallery.length : counts[a]}</small></button>`).join("");
}
function renderGallery() {
  const view = galleryView();
  $("#gallery-grid").innerHTML = view.slice(0, galleryShown).map((g, i) => `
    <button type="button" class="g-item${g.video ? " is-video" : ""}" data-i="${i}" style="animation-delay:${(i % 12) * 30}ms" aria-label="${g.video ? "Play video" : "View photo"}: ${esc(capText(g.caption))}">
      <img src="${esc(g.thumb || g.poster || g.src)}" alt="${esc(g.caption)}" loading="lazy" data-shape />
      ${g.video ? `<span class="g-play" aria-hidden="true">${icon("i-play", "ic ic-fill")}</span>` : ""}
      <span class="g-tag">${esc(g.event || g.album || "")}</span>
      <span class="g-cap">${esc(capText(g.caption))}</span>
    </button>`).join("") || `<p class="muted">Photos will appear here soon.</p>`;
  // Portrait photos take two rows, panoramas two columns, once their size is known.
  $$("#gallery-grid img[data-shape]").forEach((img) => {
    const shape = () => { const r = img.naturalWidth / img.naturalHeight; const b = img.closest(".g-item"); b.classList.toggle("tall", r < .85); b.classList.toggle("wide", r > 1.9); };
    img.complete && img.naturalWidth ? shape() : img.addEventListener("load", shape, { once: true });
  });
  const more = $("#gallery-more");
  more.hidden = view.length <= galleryShown;
  more.textContent = `Show more photos (${view.length - galleryShown})`;
}
function setGalleryFilter(a) {
  galleryFilter = a; galleryShown = GALLERY_STEP;
  $$("#gallery-filters .chip").forEach((c) => c.setAttribute("aria-pressed", c.dataset.filter === a));
  renderGallery();
}
$("#gallery-filters").addEventListener("click", (e) => { const c = e.target.closest("[data-filter]"); if (c) setGalleryFilter(c.dataset.filter); });
$("#gallery-more").addEventListener("click", () => { galleryShown += GALLERY_STEP; renderGallery(); });
$("#gallery-grid").addEventListener("click", (e) => {
  const item = e.target.closest(".g-item"); if (!item) return;
  openLightbox(galleryView(), Number(item.dataset.i));
});
document.addEventListener("click", (e) => {
  const albumLink = e.target.closest("a[data-album]");
  if (albumLink && gallery.some((g) => g.album === albumLink.dataset.album)) setGalleryFilter(albumLink.dataset.album);
  const opener = e.target.closest("[data-open-album]");
  if (opener) { const items = gallery.filter((g) => g.album === opener.dataset.openAlbum); if (items.length) openLightbox(items); }
});

/* ---------- Staff ---------- */
let staff = [], staffFilter = "All";
const initials = (n) => n.replace(/[^\p{L}\s]/gu, "").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
// Two sections, each led by a head who reports to the Board of Directors.
const STAFF_BRANCHES = [
  { name: "Nursery section", lead: "Nursery – Lead Caregiver", tone: "tier-nursery", groups: [["Nursery – Teaching staff", "Teachers"]] },
  { name: "Primary section", lead: "Primary – Head Teacher", tone: "tier-2", groups: [["Primary – Teaching staff", "Teaching staff"], ["Primary – Non-teaching staff", "Non-teaching staff"]] },
];
// Sections saved before the two-section layout.
const OLD_SECTIONS = { "Nursery section": "Nursery – Teaching staff", "Primary section": "Primary – Teaching staff", "Teaching staff": "Primary – Teaching staff", "Support staff": "Primary – Non-teaching staff" };
const staffSection = (t) => {
  const s = t.section || "Primary – Teaching staff";
  if (s === "Leadership") return /caregiver|nursery/i.test(t.role) ? "Nursery – Lead Caregiver" : "Primary – Head Teacher";
  return OLD_SECTIONS[s] || s;
};
// Staff flow chart: Board of Directors → four branches (PTA, SMC, Nursery, Primary) → their members.
// Committees report to the Board; their chairperson heads the branch.
const COMMITTEES = [
  { name: "PTA Committee", label: "PTA", tone: "tier-pta", about: "Parents and teachers working together for the learners.", members: [["Drapikpwe Kamilo", "Chairperson"], ["Abio Hellen", "Vice Chairperson"], ["Eimani Jilda", "Treasurer"], ["Minzira Kevin", "Secretary"], ["Ayikodru Hilda", "Teachers' Representative"], ["Mazakpwe Hellen", "Member"], ["Eriga Bosco", "Member"], ["Wale Jacob", "Member"]] },
  { name: "School Management Committee", label: "SMC", tone: "tier-smc", about: "Oversees the running of the school for the community.", members: [["Obumai Simon", "Chairperson"], ["Murra Kanta", "Vice Chairperson"], ["Kandaruku Saviour", "Secretary"], ["Idrifua Kasim", "Member"], ["Mukosa Robert", "Member"]] },
];
const avatar = (t, cls = "") => `<span class="fl-av ${cls}" aria-hidden="true">${t.photo ? `<img src="${esc(t.photo)}" alt="" loading="lazy" />` : esc(initials(t.name))}</span>`;
// "DoS · Tr." → a duty tag and a teacher tag; a plain job ("Guard") → one tag.
const roleTags = (role) => String(role || "").split(/\s*·\s*/).filter(Boolean)
  .map((r) => `<span class="fl-tag${/^Tr\.(\s|$)/.test(r) ? " is-tr" : ""}">${esc(r)}</span>`).join("");
// One slim row per person: name, then the role in plain text ("DoS · Tr.").
const flowPerson = (t) => `<li class="fl-person"><b class="fl-pname">${esc(t.name)}</b><span class="fl-role">${esc(String(t.role || "").split(/\s*·\s*/).filter(Boolean).join(" · "))}</span></li>`;
const flowHead = (t, br) => {
  const about = String(t.bio || "").replace(/\s*Reports to the Board of Directors\.?/i, "").trim();
  return `<article class="fl-node fl-head">
          <span class="fl-section">${esc(br.label || br.name)}</span>
          ${avatar(t, "fl-av-lg")}
          <b class="fl-name">${esc(t.name)}</b>
          <span class="fl-title">${esc(t.role)}</span>
          <span class="fl-reports">Reports to the Board</span>
        </article>`;
};
function renderStaff() {
  $("#staff-filters").hidden = true; // the flow chart shows every section at once
  const chair = (GOV.board?.tiers?.[0]?.[1]?.[0] || [])[0];
  const branches = STAFF_BRANCHES.map((br) => ({
    ...br,
    heads: staff.filter((t) => staffSection(t) === br.lead),
    groups: br.groups.map(([g, label]) => [label, staff.filter((t) => staffSection(t) === g)]).filter(([, p]) => p.length),
  })).filter((br) => br.heads.length || br.groups.length);
  const committees = COMMITTEES.map((c) => ({ ...c, heads: [{ name: c.members[0][0], role: c.members[0][1], bio: c.about }],
    groups: [["Committee members", c.members.slice(1).map(([name, role]) => ({ name, role }))]] }));
  const all = [...committees, ...branches];
  $("#staff-grid").innerHTML = `
    <div class="flow">
      <div class="fl-node fl-board">
        <span class="fl-board-text"><span class="fl-kicker">Governance</span><b>Board of Directors</b>${chair ? `<small>Chaired by ${esc(chair)}</small>` : ""}</span>
        <a class="fl-board-link" href="#governance">Meet the Board</a>
      </div>
      <ul class="fl-children fl-branches">${all.map((br) => `
        <li class="fl-child fl-branch ${br.tone}">
          ${br.heads.map((t) => flowHead(t, br)).join("")}
          <ul class="fl-children fl-groups${br.groups.length > 1 ? " is-split" : ""}">${br.groups.map(([label, people]) => `
            <li class="fl-child">
              <section class="fl-node fl-group${people.length > 4 ? " is-wide" : ""}" aria-label="${esc(br.name)}: ${esc(label)}">
                <header class="fl-group-head"><span class="fl-group-title">${esc(label)}</span><span class="fl-count">${people.length}</span></header>
                <ul class="fl-people">${people.map(flowPerson).join("")}</ul>
              </section>
            </li>`).join("")}</ul>
        </li>`).join("")}</ul>
    </div>`;
}
/* ---------- Honour roll (Academics page): outstanding candidates, grouped by year ---------- */
let honours = [], honYear = null;
function renderHonours() {
  const grid = $("#hon-grid"), yearsEl = $("#hon-years");
  const years = [...new Set(honours.map((p) => p.year))].sort((a, b) => b - a);
  $("#hon-empty").hidden = honours.length > 0;
  if (!years.length) { grid.innerHTML = ""; yearsEl.hidden = true; return; }
  if (!years.includes(honYear)) honYear = years[0];
  yearsEl.hidden = years.length < 2;
  yearsEl.innerHTML = years.map((y) => `<button type="button" class="chip" data-hon-year="${y}" aria-pressed="${y === honYear}">${y}</button>`).join("");
  grid.innerHTML = honours.filter((p) => p.year === honYear).map((p) => `
    <li class="hon-card">
      <span class="hon-photo">${p.photo ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" />` : `<span aria-hidden="true">${esc(initials(p.name))}</span>`}<span class="hon-year">${p.year}</span></span>
      <span class="hon-text"><b>${esc(p.name)}</b>${p.class ? `<span class="hon-class">${esc(p.class)}</span>` : ""}${p.award ? `<span class="hon-award">${esc(p.award)}</span>` : ""}${p.note ? `<small>${esc(p.note)}</small>` : ""}</span>
    </li>`).join("");
}
$("#hon-years").addEventListener("click", (e) => { const c = e.target.closest("[data-hon-year]"); if (c) { honYear = Number(c.dataset.honYear); renderHonours(); } });

/* ---------- Governance ---------- */
const GOV = {
  board: {
    about: "",
    tiers: [
      ["Chair", [["Nyoyonyi Paul", "Board Chairman", "Internal Auditor"]]],
      ["Executive officers", [["Chandiga Gabriel Lali C.", "Chief Executive Officer"], ["Okudra Richard Simon", "Managing Director", "Admin & Finance"], ["Unzimai Franco", "Board Secretary General", "Education Advisor"], ["Ojolu Christine", "Vice Secretary General", "GBV Focal Person"]]],
      ["Advisors & officers", [["Dagula Michael", "Finance & Admin Assistant"], ["Izati John", "Health Advisor"], ["Amba James", "In charge of infrastructure"]]],
    ],
  },
};
$$("[data-gov]").forEach((panel) => {
  const g = GOV[panel.dataset.gov];
  const count = g.tiers.reduce((n, [, people]) => n + people.length, 0);
  const countEl = $(`[data-gov-count="${panel.dataset.gov}"]`);
  if (countEl) countEl.textContent = `${count} members`;
  panel.innerHTML = (g.about ? `<p class="org-about">${esc(g.about)}</p>` : "") + g.tiers.map(([label, people], t) => `
    <div class="org-tier tier-${t + 1}">
      <p class="org-label"><span>${esc(label)}</span></p>
      <ul class="org-row">${people.map(([name, role, extra]) => `
        <li class="person">
          <span class="person-av" aria-hidden="true">${esc(initials(name))}</span>
          <span class="person-text"><b>${esc(name)}</b><span class="person-role">${esc(role)}</span>${extra ? `<small>${esc(extra)}</small>` : ""}</span>
        </li>`).join("")}</ul>
    </div>`).join("");
});

/* ---------- Contact details ---------- */
const telHref = (p) => "tel:" + String(p).replace(/[^\d+]/g, "");
function applyContacts(c) {
  if (c.phone) $$("[data-contact='phone']").forEach((a) => (a.href = telHref(c.phone)));
  if (c.phone) $$("[data-contact-text='phone']").forEach((a) => { a.textContent = c.phone; if (a.tagName === "A") a.href = telHref(c.phone); });
  if (c.email) { $$("[data-contact='email']").forEach((a) => (a.href = "mailto:" + c.email)); $$("[data-contact-text='email']").forEach((a) => (a.textContent = c.email)); }
  const waText = encodeURIComponent(`Hello ${SITE.school.name}, I would like to enquire about admission for my child.`);
  $$("[data-wa]").forEach((a) => { if (c.whatsapp) a.href = `https://wa.me/${c.whatsapp}?text=${waText}`; else a.hidden = true; });
  if (c.mapUrl) $("#map-link").href = c.mapUrl;

  const pending = `<span class="muted">Being updated</span>`;
  const phones = [c.phone, c.phone2].filter(Boolean).map((p) => `<a href="${telHref(p)}">${esc(p)}</a>`).join("<br>");
  const rows = [
    ["i-pin", "Location", `<strong>${esc(c.address)}</strong>${c.directions ? `<span class="sub">${esc(c.directions)}</span>` : ""}${c.poBox ? `<span class="sub">${esc(c.poBox)}</span>` : ""}`],
    ["i-phone", "Phone", phones || pending],
    ["i-mail", "Email", c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : pending],
    ["i-clock", "Office hours", c.hours ? `<strong>${esc(c.hours)}</strong>` : pending],
  ];
  $("#contact-list").innerHTML = rows.map(([i, l, v]) => `<li><span class="ci" aria-hidden="true">${icon(i)}</span><div><small>${l}</small>${v}</div></li>`).join("");
  $("#footer-contact").innerHTML = [
    c.phone && `<li>${icon("i-phone")}<a href="${telHref(c.phone)}">${esc(c.phone)}</a></li>`,
    c.email && `<li>${icon("i-mail")}<a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>`,
    `<li>${icon("i-pin")}<span>${esc(c.poBox || c.address)}</span></li>`,
  ].filter(Boolean).join("");
}

/* ---------- Render API content ---------- */
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
let FAQS = [];
// The 5 most useful questions show first; "Show all" or a search reveals the rest.
const FAQ_FIRST = 5;
let faqAll = false;
function renderFaqs(q = "") {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const list = words.length ? FAQS.filter((f) => words.every((w) => (f.question + " " + f.answer).toLowerCase().includes(w))) : FAQS;
  const shown = words.length || faqAll ? list : list.slice(0, FAQ_FIRST);
  $("#faq-list").innerHTML = shown.map((f, i) => `<details class="acc"><summary>${esc(f.question)}<span aria-hidden="true"></span></summary><p>${esc(f.answer)}</p></details>`).join("");
  $("#faq-empty").hidden = list.length > 0;
  const more = $("#faq-more");
  more.hidden = !!words.length || list.length <= FAQ_FIRST;
  more.textContent = faqAll ? "Show fewer questions" : `Show all ${list.length} questions`;
}
$("#faq-search").addEventListener("input", (e) => renderFaqs(e.target.value));
$("#faq-more").addEventListener("click", () => {
  faqAll = !faqAll; renderFaqs($("#faq-search").value);
  if (!faqAll) $("#parents").scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
});

// News: the three latest items, with a button for the rest (six at most).
let newsAll = false;
function renderNews() {
  const items = SITE.announcements.slice(0, 6);
  const full = newsAll || PAGE === "news";
  $("#news-grid").innerHTML = items.slice(0, full ? 6 : 3).map((n, i) => {
    const d = n.event_date ? new Date(n.event_date + "T00:00") : null;
    const dateBox = d && !isNaN(d) ? `<div class="news-date"><b>${MONTHS[d.getMonth()]}</b><span>${d.getDate()}</span></div>` : `<div class="news-date"><b>NEWS</b><span>✦</span></div>`;
    const isVisit = n.link_href === "#contact";
    return `<article class="news-card" style="animation-delay:${(i % 3) * 60}ms">
        <div class="news-top">${dateBox}<span class="news-tag">${esc(n.tag)}</span></div>
        <h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>
        ${n.link_href ? `<a class="news-link" href="${esc(pageLink(n.link_href))}" ${isVisit ? "data-visit" : ""} ${/^https:/.test(n.link_href) ? 'target="_blank" rel="noopener"' : ""}>${esc(n.link_label || "Learn more")} ${icon("i-arrow")}</a>` : ""}
      </article>`;
  }).join("") || `<p class="muted">No announcements right now. Check back soon.</p>`;
  const more = $("#news-more");
  more.hidden = items.length <= 3 || PAGE === "news";
  more.innerHTML = newsAll ? "Show fewer" : `More news (${items.length - 3}) ${icon("i-arrow")}`;
}
$("#news-more").addEventListener("click", () => {
  newsAll = !newsAll; renderNews();
  if (!newsAll) $("#news").scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
});

function renderSite(site) {
  SITE = site;
  applyContacts(site.contact);

  renderNews();

  $("#testi-wrap").innerHTML = site.testimonials.length
    ? site.testimonials.map((t) => `<blockquote class="testi"><p>${esc(t.quote)}</p><footer>— ${esc(t.author)}</footer></blockquote>`).join("")
    : ""; // parents' words appear only when the school adds them

  gallery = site.gallery.filter((g) => !g.video); // homepage shows photos only, no video or sound
  renderGalleryFilters(); renderGallery();
  const album = QS.get("album");
  if (album && gallery.some((g) => g.album === album)) setGalleryFilter(album);
  staff = site.teachers;
  $("#staff").hidden = !staff.length;
  renderStaff();
  honours = site.honours || [];
  renderHonours();

  if (site.fees.length) {
    const wrap = $("#fee-table");
    wrap.hidden = false;
    wrap.innerHTML = `<table class="fee-table"><thead><tr><th>Item</th><th>Class</th><th>Amount</th></tr></thead><tbody>${
      site.fees.map((f) => `<tr><td>${esc(f.name)}${f.term ? `<small>${esc(f.term)}</small>` : ""}</td><td>${esc(f.class || "All classes")}</td><td>${fmtUGX(f.amount)}</td></tr>`).join("")}</tbody></table>`;
  }

  FAQS = site.faqs; renderFaqs($("#faq-search").value);


  const labels = { facebook: "Fb", instagram: "Ig", tiktok: "Tt", youtube: "Yt", linkedin: "In" };
  $("#socials").innerHTML = Object.entries(site.socials).filter(([, u]) => u)
    .map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${k}">${labels[k]}</a>`).join("");
  observeReveals();
}

api("/site").then(renderSite).catch(() => {
  $("#news-grid").innerHTML = `<p class="muted">News could not be loaded right now.</p>`;
  $("#gallery-grid").innerHTML = `<p class="muted">Photos could not be loaded right now. Please refresh the page.</p>`;
  // Opened as a file or through a plain file server (e.g. VS Code Live Server) instead of the school server:
  // photos, videos, news and staff cannot load, so say so clearly instead of showing empty sections.
  if (location.protocol === "file:" || !["80", "443", "", "3080"].includes(location.port)) {
    const bar = document.createElement("div");
    bar.className = "server-notice";
    bar.setAttribute("role", "alert");
    bar.innerHTML = `<b>Photos and school news can't load here.</b> This page needs the school server. Start it with <code>npm start</code> and open <a href="http://localhost:3080/">http://localhost:3080</a>.`;
    document.body.prepend(bar);
  }
  observeReveals();
});

/* ---------- Contact form modes & prefill ---------- */
const contactForm = $("#contact-form");
function setKind(kind) {
  if (!contactForm.elements) return; // no contact form on this page
  $(`input[name=kind][value="${kind}"]`, contactForm).checked = true;
  const visitOnly = $(".visit-only", contactForm); // visit booking is no longer offered on the homepage
  if (visitOnly) visitOnly.hidden = kind !== "School visit request";
}
$$("input[name=kind]", contactForm).forEach((r) => r.addEventListener("change", () => setKind(r.value)));
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-visit]")) setKind("School visit request");
  if (e.target.closest("[data-partner]")) { setKind("Partnership or support"); if (!contactForm.message.value) contactForm.message.value = "I would like to support Royal Kindergarten & Primary School with: "; }
  if (e.target.closest("[data-fee-request]")) { setKind("General enquiry"); contactForm.message.value = "Please send me the current fee structure, term dates and requirements for class: "; }
  if (e.target.closest("[data-story]")) { setKind("General enquiry"); contactForm.message.value = "I would like to share my experience as a Royal parent: "; }
});

/* ---------- Validation helpers ---------- */
function validate(container) {
  let ok = true, first;
  $$("input:not([type=file]):not(.hp), select, textarea", container).forEach((el) => {
    const valid = el.checkValidity();
    const target = el.type === "checkbox" ? el.closest(".check") : el;
    target.classList.toggle("invalid", !valid);
    if (!valid && !first) first = el;
    ok = ok && valid;
    const clear = () => target.classList.remove("invalid");
    el.addEventListener("input", clear, { once: true });
    el.addEventListener("change", clear, { once: true });
  });
  first?.focus();
  return ok;
}
function busy(btn, on, label) {
  if (on) { btn.dataset.label = btn.innerHTML; btn.innerHTML = `<span class="spinner"></span> ${label || "Sending…"}`; btn.disabled = true; }
  else { btn.innerHTML = btn.dataset.label; btn.disabled = false; }
}

/* ---------- Admissions multi-step form (draft saved on this device) ---------- */
// Only the Admissions page has the form.
if (document.getElementById("adm-form")) {
  const adm = $("#adm-form");
  const steps = $$(".form-step", adm);
  const DRAFT_KEY = "rks_admission_draft";
  let step = 0;
  function showStep(i) {
    step = i;
    steps.forEach((s, k) => s.classList.toggle("is-active", k === i));
    $("[data-step-now]", adm).textContent = i + 1;
    $(".form-progress span", adm).style.width = `${((i + 1) / steps.length) * 100}%`;
    $$(".form-steps-nav li", adm).forEach((li, k) => li.classList.toggle("on", k <= i));
    $("[data-prev]", adm).hidden = i === 0;
    $("[data-next]", adm).hidden = i === steps.length - 1;
    $("[data-submit]", adm).hidden = i !== steps.length - 1;
    $(".form-error", adm).textContent = "";
  }
  function saveDraft() {
    const data = {};
    $$("input:not([type=file]):not([type=checkbox]):not(.hp):not([readonly]), select, textarea", adm).forEach((el) => { if (el.name && el.value) data[el.name] = el.value; });
    if (Object.keys(data).length) store.set(DRAFT_KEY, data); else store.del(DRAFT_KEY);
  }
  (function restoreDraft() {
    const d = store.get(DRAFT_KEY);
    if (!d || typeof d !== "object") return;
    for (const [k, v] of Object.entries(d)) { const el = adm.elements[k]; if (el && typeof v === "string" && el.type !== "file") el.value = v; }
  })();
  adm.addEventListener("input", saveDraft);
  adm.addEventListener("change", saveDraft);
  // Previous school and last report card: only for Middle Class and above (not Baby Class).
  const prevBox = $("[data-prev-box]", adm);
  // The last six school terms, newest first (Term 1: Feb–Apr, Term 2: May–Aug, Term 3: Sep–Dec).
  (function fillPrevTerms() {
    const sel = $("[data-prev-terms]", adm), now = new Date();
    let y = now.getFullYear(), t = now.getMonth() < 4 ? 1 : now.getMonth() < 8 ? 2 : 3;
    for (let i = 0; i < 6; i++) {
      sel.insertAdjacentHTML("beforeend", `<option value="Term ${t} ${y}">Term ${t}, ${y}</option>`);
      if (--t === 0) { t = 3; y--; }
    }
  })();
  const CLASS_ORDER = ["Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];
  function syncPrevSchool() {
    const cls = adm.programme.value;
    const need = !!cls && cls !== "Baby Class";
    prevBox.hidden = !need;
    $$("input, select", prevBox).forEach((el) => { el.disabled = !need; });
    // Suggest the class below the one applied for (the parent can change it).
    const below = CLASS_ORDER[CLASS_ORDER.indexOf(cls) - 1];
    if (need && below && !adm.prevClass.dataset.touched) adm.prevClass.value = below;
  }
  adm.prevClass.addEventListener("change", () => { adm.prevClass.dataset.touched = "1"; });
  adm.programme.addEventListener("change", syncPrevSchool);
  syncPrevSchool();
  // Age is worked out from the date of birth (years and months, as of today).
  function ageText(dob) {
    const d = new Date(dob + "T00:00:00"), now = new Date();
    if (isNaN(d) || d > now) return "";
    let m = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
    if (now.getDate() < d.getDate()) m--;
    const y = Math.floor(m / 12), mo = m % 12;
    return `${y} year${y === 1 ? "" : "s"}${mo ? `, ${mo} month${mo === 1 ? "" : "s"}` : ""}`;
  }
  function syncAge() { $("[data-age]", adm).value = adm.dob.value ? ageText(adm.dob.value) || "Please check the date" : ""; }
  adm.dob.addEventListener("input", syncAge);
  adm.dob.addEventListener("change", syncAge);
  syncAge();
  adm.dob.max = new Date().toISOString().slice(0, 10);
  function reportCardOk() {
    const input = $("[data-report]", adm);
    if (input.disabled) return true;
    const f = input.files[0];
    const box = input.closest(".file-field");
    const msg = !f ? "Please attach your child's last report card." : f.size > 3 * 1024 * 1024 ? "The report card file must be 3 MB or smaller." : "";
    box.classList.toggle("invalid", !!msg);
    if (msg) { $(".form-error", adm).textContent = msg; input.addEventListener("change", () => box.classList.remove("invalid"), { once: true }); }
    return !msg;
  }
  $("[data-next]", adm).addEventListener("click", () => {
    if (!validate(steps[step])) { $(".form-error", adm).textContent = "Please complete the highlighted fields."; return; }
    if (step === 0 && !reportCardOk()) return;
    showStep(step + 1);
    $("input, select", steps[step])?.focus();
  });
  $("[data-prev]", adm).addEventListener("click", () => showStep(step - 1));

  const readFile = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res({ name: f.name, data: r.result }); r.onerror = rej; r.readAsDataURL(f); });
  adm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $(".form-error", adm);
    if (!validate(steps[step])) { err.textContent = "Please complete the highlighted fields."; return; }
    const files = [...$("[data-files]", adm).files];
    if (files.length > 3) { err.textContent = "Please attach at most 3 files."; return; }
    if (files.some((f) => f.size > 3 * 1024 * 1024)) { err.textContent = "Each file must be 3 MB or smaller."; return; }
    const fd = new FormData(adm);
    const body = Object.fromEntries([...fd.entries()].filter(([k]) => k !== "files" && k !== "reportCard" && k !== "ageShown"));
    if (!reportCardOk()) { showStep(0); return; }
    const report = $("[data-report]", adm);
    body.consent = fd.get("consent") === "on";
    const btn = $("[data-submit]", adm);
    busy(btn, true, "Submitting…");
    try {
      body.files = await Promise.all(files.map(readFile));
      if (!report.disabled && report.files[0]) body.reportCard = await readFile(report.files[0]);
      if (CAMPAIGN_REF) body.ref = CAMPAIGN_REF;
      const { ref } = await api("/admissions", body);
      store.del(DRAFT_KEY);
      steps.forEach((s) => s.classList.remove("is-active"));
      $$(".form-nav, .form-top, .form-note", adm).forEach((el) => (el.hidden = true));
      err.textContent = "";
      const success = $(".form-success", adm);
      $("[data-ref]", success).textContent = ref;
      $("[data-track]", success).href = `/status?ref=${encodeURIComponent(ref)}`;
      success.hidden = false;
      success.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "center" });
    } catch (ex) {
      err.textContent = ex.message;
    } finally {
      busy(btn, false);
    }
  });
  adm.addEventListener("click", async (e) => {
    if (e.target.closest("[data-copy]")) {
      const ref = $("[data-ref]", adm).textContent;
      try { await navigator.clipboard.writeText(ref); toast("Reference copied."); } catch { toast("Your reference: " + ref); }
    }
    if (e.target.closest("[data-reset]")) {
      adm.reset(); store.del(DRAFT_KEY); delete adm.prevClass.dataset.touched; syncPrevSchool(); syncAge();
      $(".form-success", adm).hidden = true;
      $$(".form-nav, .form-top, .form-note", adm).forEach((el) => (el.hidden = false));
      showStep(0);
    }
  });
  // "Apply for Nursery" and the other class buttons choose the class; links from other pages use ?program=.
  function chooseClass(cls) {
    if (![...adm.programme.options].some((o) => o.value === cls)) return;
    adm.programme.value = cls; syncPrevSchool(); saveDraft();
  }
  document.addEventListener("click", (e) => { const prog = e.target.closest("[data-program]"); if (prog) chooseClass(prog.dataset.program); });
  if (QS.get("program")) chooseClass(QS.get("program"));
}

/* ---------- Contact form ---------- */
contactForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $(".form-error", contactForm);
  if (!validate(contactForm)) { err.textContent = "Please complete the highlighted fields."; return; }
  err.textContent = "";
  const btn = $("button[type=submit]", contactForm);
  busy(btn, true);
  try {
    await api("/enquiries", { ...Object.fromEntries(new FormData(contactForm)), ...(CAMPAIGN_REF ? { ref: CAMPAIGN_REF } : {}) });
    toast("Thank you! Your message has been sent. The school will get back to you soon.");
    contactForm.reset(); setKind("General enquiry");
  } catch (ex) { err.textContent = ex.message; }
  finally { busy(btn, false); }
});

/* ---------- Donation pledge ---------- */
const donateForm = document.getElementById("donate-form");
if (donateForm) {
  const err = $(".form-error", donateForm), done = $(".df-success", donateForm);
  donateForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validate(donateForm) || !donateForm.checkValidity()) { err.textContent = "Please complete all the highlighted fields."; donateForm.reportValidity?.(); return; }
    err.textContent = "";
    const btn = $("button[type=submit]", donateForm);
    busy(btn, true);
    try {
      await api("/donations", { ...Object.fromEntries(new FormData(donateForm)), ...(CAMPAIGN_REF ? { ref: CAMPAIGN_REF } : {}) });
      donateForm.classList.add("is-done"); done.hidden = false;
      done.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "center" });
    } catch (ex) { err.textContent = ex.message; }
    finally { busy(btn, false); }
  });
  $("[data-donate-again]", donateForm).addEventListener("click", () => { donateForm.reset(); donateForm.classList.remove("is-done"); done.hidden = true; });
  // "Sponsor a pupil", "Volunteer"… (menu items and the cards beside the form) choose the gift in the form.
  const chooseGift = (g, scroll) => {
    const sel = donateForm.elements.gift;
    if (![...sel.options].some((o) => o.value === g)) return;
    sel.value = g;
    sel.closest(".field")?.classList.remove("invalid");
    $$(".give-way").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.gift === g)));
    if (scroll) { donateForm.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" }); setTimeout(() => donateForm.elements.amount.focus({ preventScroll: true }), 400); }
  };
  document.addEventListener("click", (e) => { const g = e.target.closest("[data-gift]"); if (g) { if (g.tagName === "A") e.preventDefault(); setNav(false); closeSubs(); chooseGift(g.dataset.gift, true); } });
  donateForm.elements.gift.addEventListener("change", (e) => chooseGift(e.target.value, false));
  if (QS.get("gift")) chooseGift(QS.get("gift"), false);
}

/* ---------- Newsletter ---------- */
$("#newsletter").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("#nl-email");
  if (!input.checkValidity() || !input.value) { input.focus(); toast("Please enter a valid email address."); return; }
  try { await api("/newsletter", { email: input.value }); toast("You're subscribed to school news. Thank you!"); input.value = ""; }
  catch (ex) { toast(ex.message); }
});

/* ---------- Royal School Assistant ---------- */
const chatPanel = $("#chat-panel"), chatBody = $("#chat-body"), chatToggle = $("#chat-toggle");
const CHIPS = ["Tell me about the school", "How do I apply for admission?", "Where is the school located?", "What are the school hours?", "How can I pay school fees?", "Who leads the school?"];
const chatHistory = [];
function setChips(list) {
  const chips = (list && list.length ? list : CHIPS).slice(0, 4);
  $("#chat-chips").innerHTML = chips.map((c) => `<button type="button">${esc(c)}</button>`).join("");
}
function linkify(text) {
  return esc(text)
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|[\s(])(\/(?:pay|status|admin|uploads\/[\w.-]+)\b)/g, '$1<a href="$2">$2</a>')
    .replace(/(^|[\s(])#(admissions|contact|news|fees|academics|parents|about|support|gallery|people|life)\b/g, '$1<a href="#$2" data-chat-link>#$2</a>')
    .replace(/\n/g, "<br>");
}
function addMsg(html, who = "bot") {
  const m = document.createElement("div");
  m.className = `msg msg-${who}`;
  m.innerHTML = html;
  chatBody.appendChild(m);
  chatBody.scrollTop = chatBody.scrollHeight;
  return m;
}
let asking = false;
async function ask(q) {
  q = q.trim();
  if (!q || asking) return;
  asking = true;
  addMsg(esc(q), "user");
  chatHistory.push({ role: "user", content: q });
  const t = addMsg(`<span class="typing"><i></i><i></i><i></i></span>`);
  try {
    const { text, suggestions } = await api("/chat", { messages: chatHistory.slice(-12) });
    chatHistory.push({ role: "assistant", content: text });
    t.innerHTML = linkify(text);
    setChips(suggestions);
  } catch (ex) {
    chatHistory.pop();
    t.innerHTML = esc(ex.message || "Sorry, I couldn't answer right now. Please use the contact form.");
  } finally {
    asking = false;
    chatBody.scrollTop = chatBody.scrollHeight;
  }
}
let chatStarted = false;
function openChat(question) {
  chatPanel.hidden = false;
  document.body.classList.add("chat-open");
  chatToggle.setAttribute("aria-expanded", "true");
  if (!chatStarted) {
    chatStarted = true;
    addMsg(`Welcome to <b>Royal Kindergarten &amp; Primary School</b>, Dzaipi! 👋 Ask me about our classes, admissions, fees and payments, school hours, location, our teachers or how to support the school.`);
    setChips(CHIPS);
  }
  if (question) ask(question); else $("#chat-text").focus();
}
function closeChat() {
  if (chatPanel.hidden) return;
  chatPanel.hidden = true;
  document.body.classList.remove("chat-open");
  chatToggle.setAttribute("aria-expanded", "false");
}
chatToggle.addEventListener("click", () => (chatPanel.hidden ? openChat() : closeChat()));
$(".chat-close").addEventListener("click", () => { closeChat(); chatToggle.focus(); });
document.addEventListener("click", (e) => { if (e.target.closest("[data-open-chat]")) { e.preventDefault(); chatPanel.hidden ? openChat() : $("#chat-text").focus(); } });
chatBody.addEventListener("click", (e) => { if (e.target.closest("[data-chat-link]") && innerWidth < 760) closeChat(); });
$("#chat-chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) ask(b.textContent); });
$("#chat-form").addEventListener("submit", (e) => { e.preventDefault(); const i = $("#chat-text"); ask(i.value); i.value = ""; });

/* ---------- Quick find (Ctrl+K) ---------- */
const finder = $("#finder"), finderQ = $("#finder-q"), finderList = $("#finder-list");
const PAGES = [
  ["About Royal", "Our story, mission, vision, values and the crest", "#about", "i-sun"],
  ["Our journey", "Milestones since 2016", "#journey", "i-flag"],
  ["Academics", "Nursery, Lower and Upper Primary", "#academics", "i-book"],
  ["Learner life", "Football, scouts, cultural dance, clubs, learning tours", "#life", "i-ball"],
  ["Gallery", "Photos of graduations, candidates, sports and school life", "#gallery", "i-star"],
  ["Our people", "Board of Directors, head teacher, teachers and staff", "#people", "i-users"],
  ["Board of Directors", "The founding Board that governs the school", "#governance", "i-building"],
  ["Child safety", "Zero tolerance for corporal punishment, care and discipline", "#campus", "i-shield"],
  ["News & events", "The latest from Royal", "#news", "i-calendar"],
  ["Admissions", "Admissions for 2027 are open: apply online in three steps", "#admissions", "i-pencil"],
  ["Parents' corner", "Answers to common questions", "#parents", "i-doc"],
  ["Donate", "Support Royal: pledge a gift of money, materials or time", "#donate", "i-heart"],
  ["Sponsor a pupil", "Keep a child from a vulnerable family in school", "#donate", "i-cap"],
  ["Volunteer", "Teach, mentor, coach or share your expertise", "#donate", "i-users"],
  ["Projects", "Support school projects: classrooms, buildings, football and sports", "#donate", "i-building"],
  ["Contact", "Phone, WhatsApp, email and location", "#contact", "i-phone"],
  ["Partner with us", "Organisations and well-wishers: contact the school", "#contact", "i-heart"],
  ["Track an application", "Check status with your reference", "/status", "i-search"],
  ["Staff portal", "Sign in for staff", "/admin", "i-building"],
];
let finderItems = [], finderSel = 0;
function finderResults(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (...t) => words.every((w) => t.join(" ").toLowerCase().includes(w));
  const out = [];
  PAGES.filter(([t, d]) => !words.length || match(t, d)).forEach(([t, d, href, ic]) => out.push({ group: "Pages & actions", title: t, desc: d, href, ic }));
  if (words.length) {
    staff.filter((s) => match(s.name, s.role, s.section || "")).slice(0, 5).forEach((s) => out.push({ group: "People", title: s.name, desc: s.role, href: "#people", ic: "i-users" }));
    FAQS.filter((f) => match(f.question, f.answer)).slice(0, 6).forEach((f) => out.push({ group: "Questions", title: f.question, desc: f.answer, faq: f.question, ic: "i-chat" }));
    out.push({ group: "Ask", title: `Ask the assistant: “${q}”`, desc: "Get an answer from school information", ask: q, ic: "i-chat" });
  }
  return out;
}
function renderFinder() {
  finderItems = finderResults(finderQ.value.trim());
  finderSel = Math.min(finderSel, Math.max(0, finderItems.length - 1));
  let last = "";
  finderList.innerHTML = finderItems.map((it, i) => {
    const head = it.group !== last ? `<li class="f-group" role="presentation">${esc(it.group)}</li>` : "";
    last = it.group;
    const inner = `<span class="f-ic">${icon(it.ic)}</span><span><b>${esc(it.title)}</b><small>${esc(it.desc)}</small></span>`;
    return head + `<li role="option" id="fi-${i}" aria-selected="${i === finderSel}">${it.href ? `<a href="${esc(it.href)}" data-fi="${i}">${inner}</a>` : `<button type="button" data-fi="${i}">${inner}</button>`}</li>`;
  }).join("") || `<li class="finder-empty">Nothing found.</li>`;
  finderQ.setAttribute("aria-activedescendant", finderItems.length ? `fi-${finderSel}` : "");
}
function openFinder() { finder.hidden = false; finderQ.value = ""; finderSel = 0; renderFinder(); finderQ.focus(); document.body.style.overflow = "hidden"; }
function closeFinder() { if (finder.hidden) return; finder.hidden = true; document.body.style.overflow = ""; }
function runFinder(i) {
  const it = finderItems[i]; if (!it) return;
  closeFinder();
  if (it.ask) return openChat(it.ask);
  if (it.faq) {
    if (PAGE !== "parents") { location.href = pageLink("#parents"); return; }
    $("#faq-search").value = it.faq; renderFaqs(it.faq);
    $("#faq-list details")?.setAttribute("open", "");
    return $("#parents").scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  }
  const to = pageLink(it.href);
  if (to.startsWith("#")) { document.querySelector(to)?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" }); window.history.replaceState(null, "", to); }
  else location.href = to;
}
$$("[data-find]").forEach((b) => b.addEventListener("click", openFinder));
finderQ.addEventListener("input", () => { finderSel = 0; renderFinder(); });
finderQ.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); finderSel = Math.min(finderItems.length - 1, finderSel + 1); renderFinder(); $(`#fi-${finderSel}`)?.scrollIntoView({ block: "nearest" }); }
  if (e.key === "ArrowUp") { e.preventDefault(); finderSel = Math.max(0, finderSel - 1); renderFinder(); $(`#fi-${finderSel}`)?.scrollIntoView({ block: "nearest" }); }
  if (e.key === "Enter") { e.preventDefault(); runFinder(finderSel); }
});
finderList.addEventListener("click", (e) => { const a = e.target.closest("[data-fi]"); if (a) { e.preventDefault(); runFinder(Number(a.dataset.fi)); } });
finder.addEventListener("click", (e) => { if (e.target === finder) closeFinder(); });

/* ---------- Global keys ---------- */
addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); finder.hidden ? openFinder() : closeFinder(); }
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && finder.hidden) { e.preventDefault(); openFinder(); }
  if (e.key === "Escape") { closeSubs(); setNav(false); closeLightbox(); closeFinder(); closeChat(); }
});

/* ---------- Share & refer ---------- */
const SHARE_URL = `${location.origin}/?ref=share`;
const SHARE_TEXT = "Have a look at Royal Kindergarten & Primary School in Dzaipi, Adjumani: a registered nursery and primary school where every child is welcome. Effort Achieves!";
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-share]");
  if (!b) return;
  e.preventDefault();
  const kind = b.dataset.share;
  if (kind === "whatsapp") window.open(`https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT}\n${SHARE_URL}`)}`, "_blank", "noopener");
  if (kind === "facebook") window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}`, "_blank", "noopener");
  if (kind === "copy") {
    try { await navigator.clipboard.writeText(SHARE_URL); toast("Link copied. Paste it in any chat or group to share!"); }
    catch { toast(SHARE_URL); }
  }
  if (kind === "native") {
    if (navigator.share) navigator.share({ title: "Royal Kindergarten & Primary School", text: SHARE_TEXT, url: SHARE_URL }).catch(() => {});
    else toast("Use the WhatsApp, Facebook or Copy link buttons to share.");
  }
});

/* ---------- Home links glide to the top ---------- */
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-home], a[data-top]");
  if (!a || location.pathname !== "/") return;
  e.preventDefault();
  setNav(false);
  window.history.replaceState(null, "", "/");
  scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
});

/* ---------- Misc ---------- */
$("#year").textContent = new Date().getFullYear();
if (/Mac|iPhone|iPad/.test(navigator.platform)) $("[data-find]").title = "Quick find (⌘K)";
observeReveals();
