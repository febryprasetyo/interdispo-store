// Inlined into the admin index.html <body> by medusa-config.ts.
// Penanda lingkungan: di SANDBOX tampil badge kuning kecil "SANDBOX — data uji" (tanpa dropdown) agar
// data uji tidak tertukar dengan production. Pindah Production/Sandbox ada di menu logo Interdispo
// (khusus Super Admin, lihat src/admin/lib/environment-menu.ts).
// Keamanan: hanya tampil setelah admin login (tidak pernah di /app/login) dan mengambil data dari
// endpoint terautentikasi /admin/interdispo/environment.
;(function () {
  var AUTH_PATH_RE = /^\/app\/(login|invite|reset-password)(\/|$)/i
  var BANNER_ATTR = "data-interdispo-environment"
  var loadedInfo = null
  var inFlight = false

  function isAuthPage() {
    return AUTH_PATH_RE.test(window.location.pathname || "")
  }

  function removeBanner() {
    var existing = document.querySelector("[" + BANNER_ATTR + "]")
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing)
    }
  }

  function build(info) {
    removeBanner()
    if (info.environment !== "sandbox") return
    var badge = document.createElement("div")
    badge.setAttribute(BANNER_ATTR, info.environment)
    badge.setAttribute("role", "status")
    badge.textContent = "SANDBOX — data uji"
    badge.style.cssText = [
      "position:fixed",
      "top:12px",
      "left:50%",
      "transform:translateX(-50%)",
      "z-index:60",
      "padding:5px 12px",
      "border-radius:999px",
      "font:700 11px/1 var(--id-font, system-ui, sans-serif)",
      "letter-spacing:.04em",
      "pointer-events:none",
      "background:#FEF3C7",
      "color:#92400E",
      "border:1px solid #F59E0B",
      "box-shadow:0 1px 3px rgba(15,23,42,.18)",
    ].join(";")
    document.body.appendChild(badge)
    document.title = "[SANDBOX] " + document.title.replace(/^\[SANDBOX\] /, "")
  }

  function sync() {
    if (isAuthPage()) {
      loadedInfo = null
      removeBanner()
      return
    }
    if (loadedInfo) {
      if (loadedInfo.environment === "sandbox" && !document.querySelector("[" + BANNER_ATTR + "]")) build(loadedInfo)
      return
    }
    if (inFlight) return
    inFlight = true
    fetch("/admin/interdispo/environment", { credentials: "include", cache: "no-store" })
      .then(function (res) {
        return res.ok ? res.json() : null
      })
      .then(function (info) {
        if (!isAuthPage() && info && info.environment) {
          loadedInfo = info
          build(info)
        } else {
          loadedInfo = null
          removeBanner()
        }
      })
      .catch(function () {
        loadedInfo = null
        removeBanner()
      })
      .finally(function () {
        inFlight = false
      })
  }

  function watchNavigation() {
    var origPush = history.pushState
    var origReplace = history.replaceState
    history.pushState = function () {
      var ret = origPush.apply(this, arguments)
      setTimeout(sync, 0)
      return ret
    }
    history.replaceState = function () {
      var ret = origReplace.apply(this, arguments)
      setTimeout(sync, 0)
      return ret
    }
    window.addEventListener("popstate", function () {
      setTimeout(sync, 0)
    })
  }

  function start() {
    watchNavigation()
    sync()
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start)
  else start()
})()
