/* Counts opens of a preview page, which parts of it are looked at and for how long, and taps on its booking button.
   No cookies, no personal details sent. */
(function () {
  "use strict";
  try {
    if (window.__twVisit || location.hostname !== "thinkwork.info" || window.top !== window.self) return;
    window.__twVisit = true;
    var TO = "https://highstreet.peerlab.workers.dev";
    var path = location.pathname, m, slug = "", src = "direct", id = "", where = "";
    if ((m = path.match(/^\/hi\/([a-z0-9-]+)\/?/))) { slug = "airsoft-" + m[1]; src = "qr"; where = "landing"; }
    else if ((m = path.match(/^\/airsoft\/([a-z0-9-]+)\/?/))) { slug = "airsoft-" + m[1]; where = "screens"; }
    else if ((m = path.match(/^\/p\/([a-z0-9-]+)\/?/))) { slug = m[1]; where = "sections"; }
    else if (/^\/call\/?/.test(path) && (m = location.search.match(/[?&]src=letter-([a-z0-9-]+)/))) { slug = m[1]; where = "call"; }
    if (!slug) return;
    /* our own phones and computers: opened once with ?src=letter-own-device, then never counted */
    var mine = null; try { mine = localStorage.getItem("hs_own"); } catch (e) {}
    if (slug === "own-device") {
      var v = localStorage.getItem("hs_v");
      if (!v) { v = String(Date.now()) + Math.random().toString(36).slice(2, 12); localStorage.setItem("hs_v", v); }
      localStorage.setItem("hs_own", "1"); id = v;
    } else if (mine) return;
    var counted = where === "sections"; /* these pages already report their own opens */
    /* a fresh random number for this page load only */
    if (!id && !counted) {
      var a = new Uint8Array(12); crypto.getRandomValues(a);
      for (var i = 0; i < a.length; i++) id += ("0" + a[i].toString(16)).slice(-2);
    }
    function post(to, extra) {
      if (counted) { try { id = localStorage.getItem("hs_v") || ""; } catch (e) {} }
      if (!id) return Promise.resolve();
      var b = { slug: slug, v: id, src: src }; for (var k in extra) b[k] = extra[k];
      return fetch(TO + to, { method: "POST", mode: "no-cors", credentials: "omit", keepalive: true,
        headers: { "content-type": "text/plain;charset=UTF-8" }, body: JSON.stringify(b) }).catch(function () {});
    }
    function book() { post("/_e", { events: [{ kind: "cta", label: "book" }] }); }
    var opened = false, tapped = false;
    function open_() {
      if (opened) return; opened = true;
      if (counted) return;
      var p = post("/_s", { ref: document.referrer || "" });
      if (where === "call" && slug !== "own-device") p.then(book);
    }
    if (!counted) document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!t || tapped || !/calendar\.google\.com\/calendar\/|calendar\.app\.google/.test(t.href)) return;
      tapped = true; book();
    }, true);
    if (document.visibilityState === "visible") open_();
    else document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") open_(); });
    if (slug === "own-device") return;

    /* a finished booking on the call page */
    var box = where === "call" && document.getElementById("book-call");
    if (box && window.MutationObserver) {
      var watch = new MutationObserver(function () {
        if (!box.querySelector(".bk-done")) return;
        watch.disconnect(); post("/_e", { events: [{ kind: "claim", label: "booked" }] });
      });
      watch.observe(box, { childList: true, subtree: true });
    }

    /* seconds on each part of the page: only while it is on screen and somebody has touched it in the last 90 seconds */
    var spent = {}, active = Date.now(), last = "top", ticks = 0;
    function part() {
      var b = document.body;
      if (where === "screens") return b.dataset.screen || "home";
      if (where !== "sections") return where;
      if (b.classList.contains("tw-view-prop")) return "prop";
      if (b.classList.contains("tw-view-back")) return "back";
      var t = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      var s = t && t.closest ? t.closest("#tw-app section[id], #tw-app footer, #tw-app header") : null;
      if (s) last = s.id || (s.tagName === "FOOTER" ? "footer" : "top");
      return last;
    }
    function send() {
      var ev = [];
      for (var k in spent) if (spent[k] > 0) ev.push({ kind: "demo", label: "page:" + k.slice(0, 50), value: spent[k] });
      if (!ev.length) return;
      spent = {};
      for (var n = 0; n < ev.length; n += 20) post("/_e", { events: ev.slice(n, n + 20) });
    }
    ["scroll", "touchstart", "pointerdown", "pointermove", "keydown", "wheel"].forEach(function (k) {
      addEventListener(k, function () { active = Date.now(); }, { passive: true, capture: true });
    });
    setInterval(function () {
      if (document.visibilityState !== "visible" || Date.now() - active > 90000) return;
      var p = part(); spent[p] = (spent[p] || 0) + 1;
      if (++ticks % 60 === 0) send();
    }, 1000);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") send(); else active = Date.now(); });
    addEventListener("pagehide", send);
  } catch (e) {}
})();
