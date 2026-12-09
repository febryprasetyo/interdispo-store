// Inlined into the admin index.html <body> by medusa-config.ts.
// Dropdown "Environment" (Production / Sandbox) ala dashboard Midtrans: tiap lingkungan adalah
// stack terpisah (DB, Redis, Garage, key integrator). Memilih lingkungan lain membuka Admin
// lingkungan tersebut pada halaman yang sama. Sandbox ditandai warna kuning agar tidak tertukar.
// Keamanan: switcher HANYA tampil setelah admin login (tidak pernah tampil di /app/login) dan
// mengambil data dari endpoint terautentikasi /admin/interdispo/environment.
;(function () {
  var LABELS = { production: "Production", sandbox: "Sandbox" }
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
    var isSandbox = info.environment === "sandbox"
    var wrap = document.createElement("div")
    wrap.setAttribute(BANNER_ATTR, info.environment)
    wrap.style.cssText = [
      "position:fixed",
      "top:10px",
      "left:50%",
      "transform:translateX(-50%)",
      "z-index:60",
      "display:flex",
      "align-items:center",
      "gap:8px",
      "padding:4px 6px 4px 12px",
      "border-radius:999px",
      "font:600 12px/1 var(--id-font, system-ui, sans-serif)",
      "box-shadow:0 1px 3px rgba(15,23,42,.18)",
      isSandbox
        ? "background:#FEF3C7;color:#92400E;border:1px solid #F59E0B"
        : "background:var(--id-surface, #fff);color:var(--id-heading, #01244D);border:1px solid var(--id-border, #E2E8F0)",
    ].join(";")

    var label = document.createElement("span")
    label.textContent = isSandbox ? "SANDBOX — data uji" : "Environment"
    wrap.appendChild(label)

    var select = document.createElement("select")
    select.setAttribute("aria-label", "Pilih environment")
    select.style.cssText =
      "font:inherit;padding:4px 8px;border-radius:999px;cursor:pointer;" +
      "border:1px solid " + (isSandbox ? "#F59E0B" : "var(--id-border, #CBD5E1)") + ";" +
      "background:var(--id-surface, #fff);color:var(--id-text, #0F172A)"
    ;["production", "sandbox"].forEach(function (env) {
      var option = document.createElement("option")
      option.value = env
      option.textContent = LABELS[env]
      option.selected = env === info.environment
      option.disabled = env !== info.environment && !info.switchUrls[env]
      select.appendChild(option)
    })
    select.addEventListener("change", function () {
      var target = info.switchUrls[select.value]
      if (!target) return
      var nextPath = isAuthPage() ? "/app" : window.location.pathname
      window.location.href = target + nextPath + window.location.search
    })
    wrap.appendChild(select)

    if (!isSandbox && !info.paymentLive) {
      var warn = document.createElement("span")
      warn.textContent = "Key live Midtrans belum diisi"
      warn.style.cssText =
        "padding:3px 8px;border-radius:999px;background:var(--id-warning-soft, #FEF3C7);" +
        "color:var(--id-warning, #B45309);border:1px solid var(--id-warning-border, #FCD34D)"
      wrap.appendChild(warn)
    }

    document.body.appendChild(wrap)
    if (isSandbox) document.title = "[SANDBOX] " + document.title.replace(/^\[SANDBOX\] /, "")
  }

  function sync() {
    if (isAuthPage()) {
      loadedInfo = null
      removeBanner()
      return
    }
    if (loadedInfo && document.querySelector("[" + BANNER_ATTR + "]")) {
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
