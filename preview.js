// Test preview helper: serves the saved site data and explains what needs the live server.
(function () {
  var BASE = "/royal-school-preview";
  var PAGES = {"/":"/","/pay":"/pay.html","/status":"/status.html","/receipt":"/receipt.html","/about":"/about.html","/academics":"/academics.html","/life":"/life.html","/people":"/people.html","/news":"/news.html","/admissions":"/admissions.html","/parents":"/parents.html","/donate":"/donate.html","/contact":"/contact.html"};
  var NOTE = "This is a test preview of the website. Sending forms, the chat assistant and fee payment work on the live site. For now, please call or WhatsApp the school on +256 774 002272.";
  function fix(u) {
    if (typeof u !== "string" || u.charAt(0) !== "/" || u.indexOf("//") === 0 || u.indexOf(BASE + "/") === 0) return u;
    var m = u.match(/^([^?#]*)(.*)$/), p = m[1];
    if (p === "/admin" || p.indexOf("/admin/") === 0) return "#";
    return BASE + (PAGES[p] || p) + m[2];
  }
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, opts) {
    var url = typeof input === "string" ? input : input.url;
    var method = ((opts && opts.method) || "GET").toUpperCase();
    if (url.indexOf("/api/site") === 0 && method === "GET") return realFetch(BASE + "/api/site.json");
    if (url.indexOf("/api/") === 0) {
      return Promise.resolve(new Response(JSON.stringify({ error: NOTE }), { status: 503, headers: { "Content-Type": "application/json" } }));
    }
    return realFetch(typeof input === "string" ? fix(input) : input, opts);
  };
  // Links written by scripts (e.g. "/status?ref=…") open inside the preview.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href^='/']");
    if (a && a.getAttribute("href").indexOf(BASE + "/") !== 0) a.setAttribute("href", fix(a.getAttribute("href")));
  }, true);
  // A slim banner so reviewers know what they are looking at.
  document.addEventListener("DOMContentLoaded", function () {
    var bar = document.createElement("div");
    bar.setAttribute("role", "note");
    bar.style.cssText = "position:relative;z-index:1000;padding:8px 14px;background:#ffd21f;color:#160c4a;font:600 14px/1.4 system-ui,sans-serif;text-align:center";
    bar.textContent = "Test preview for review: forms, the chat assistant and payments are switched off here.";
    document.body.insertBefore(bar, document.body.firstChild);
  });
})();
