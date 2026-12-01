/* Songs by June: ad measurement (Meta pixel) + attribution capture.
 * Docs: docs/TRACKING.md.
 *
 * - PIXEL_ID is the only config. While it is the placeholder, no Meta code
 *   loads and every event call is a no-op. Attribution capture (UTMs, fbclid)
 *   always runs so orders carry their source from day one.
 * - Never loaded on the recipient page (s/) or June's Desk (admin/): the
 *   privacy policy promises no ad tracking on song and reaction pages.
 */
(function () {
  var PIXEL_ID = "1746920970111078"; // Songs by June pixel (ad account act_1249841355029367)
  var enabled = /^\d{6,20}$/.test(PIXEL_ID);
  var KEY = "sbj_attr";
  var PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "fbclid"];

  function store(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function cookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : null;
  }

  // 1. Attribution: first landing with any tracked param wins for the session.
  var attr = {};
  try { attr = JSON.parse(load(KEY) || "{}") || {}; } catch (e) { attr = {}; }
  var qs = new URLSearchParams(location.search);
  var fresh = {};
  PARAMS.forEach(function (p) { var v = qs.get(p); if (v) fresh[p] = v.slice(0, 200); });
  if (Object.keys(fresh).length && !attr.landing_url) {
    attr = fresh;
    attr.landing_url = (location.origin + location.pathname + location.search).slice(0, 500);
    attr.referrer = (document.referrer || "").slice(0, 300);
    attr.first_seen = new Date().toISOString();
    if (fresh.fbclid) attr.fbc = "fb.1." + Date.now() + "." + fresh.fbclid; // Meta fbc format
    store(KEY, JSON.stringify(attr));
  }

  // 2. Meta pixel (standard base code), only with a real ID.
  if (enabled) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
  }

  function newEventId(prefix) {
    var r = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    return (prefix || "ev") + "_" + r;
  }

  window.sbjTrack = {
    enabled: enabled,
    newEventId: newEventId,
    // Standard event. eventId lets the browser and server copies deduplicate.
    event: function (name, params, eventId) {
      if (!enabled || !window.fbq) return;
      try { window.fbq("track", name, params || {}, eventId ? { eventID: eventId } : undefined); } catch (e) {}
    },
    // Everything the order should carry for attribution + Conversions API.
    attribution: function (extra) {
      var out = {};
      Object.keys(attr).forEach(function (k) { out[k] = attr[k]; });
      out.fbp = cookie("_fbp") || null;
      out.fbc = cookie("_fbc") || attr.fbc || null;
      if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
      return out;
    }
  };
})();
