/* Counts opens of a preview page and taps on its booking button.
   No cookies, nothing saved on a visitor's device, no personal details sent. */
(function () {
  "use strict";
  try {
    if (window.__twVisit || location.hostname !== "thinkwork.info" || window.top !== window.self) return;
    window.__twVisit = true;
    var TO = "https://highstreet.peerlab.workers.dev";
    var path = location.pathname, m, slug = "", src = "direct", id = "";
    if ((m = path.match(/^\/hi\/([a-z0-9-]+)\/?/))) { slug = "airsoft-" + m[1]; src = "qr"; }
    else if ((m = path.match(/^\/airsoft\/([a-z0-9-]+)\/?/))) { slug = "airsoft-" + m[1]; }
    else if (/^\/call\/?/.test(path) && (m = location.search.match(/[?&]src=letter-([a-z0-9-]+)/))) { slug = m[1]; }
    if (!slug) return;
    /* our own phones and computers: opened once with ?src=letter-own-device, then never counted */
    var mine = null; try { mine = localStorage.getItem("hs_own"); } catch (e) {}
    if (slug === "own-device") {
      var v = localStorage.getItem("hs_v");
      if (!v) { v = String(Date.now()) + Math.random().toString(36).slice(2, 12); localStorage.setItem("hs_v", v); }
      localStorage.setItem("hs_own", "1"); id = v;
    } else if (mine) return;
    /* a fresh random number for this page load only */
    if (!id) {
      var a = new Uint8Array(12); crypto.getRandomValues(a);
      for (var i = 0; i < a.length; i++) id += ("0" + a[i].toString(16)).slice(-2);
    }
    function post(where, extra) {
      var b = { slug: slug, v: id, src: src }; for (var k in extra) b[k] = extra[k];
      return fetch(TO + where, { method: "POST", mode: "no-cors", credentials: "omit", keepalive: true,
        headers: { "content-type": "text/plain;charset=UTF-8" }, body: JSON.stringify(b) }).catch(function () {});
    }
    function book() { post("/_e", { events: [{ kind: "cta", label: "book" }] }); }
    var opened = false, tapped = false;
    function open_() {
      if (opened) return; opened = true;
      var p = post("/_s", { ref: document.referrer || "" });
      if (path.indexOf("/call") === 0 && slug !== "own-device") p.then(book);
    }
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!t || tapped || !/calendar\.google\.com\/calendar\/|calendar\.app\.google/.test(t.href)) return;
      tapped = true; book();
    }, true);
    if (document.visibilityState === "visible") open_();
    else document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") open_(); });
  } catch (e) {}
})();
