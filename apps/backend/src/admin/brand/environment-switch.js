// Inlined into the admin index.html <body> by medusa-config.ts.
// Dropdown "Environment" (Production / Sandbox) ala dashboard Midtrans: tiap lingkungan adalah
// stack terpisah (DB, Redis, Garage, key integrator). Memilih lingkungan lain membuka Admin
// lingkungan tersebut pada halaman yang sama. Sandbox ditandai warna kuning agar tidak tertukar.
;(function () {
  var LABELS = { production: "Production", sandbox: "Sandbox" }

  function build(info) {
    var isSandbox = info.environment === "sandbox"
    var wrap = document.createElement("div")
    wrap.setAttribute("data-interdispo-environment", info.environment)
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
      window.location.href = target + window.location.pathname + window.location.search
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

  function start() {
    fetch("/interdispo/environment", { credentials: "omit", cache: "no-store" })
      .then(function (res) {
        return res.ok ? res.json() : null
      })
      .then(function (info) {
        if (info && info.environment) build(info)
      })
      .catch(function () {})
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start)
  else start()
})()
