// Inlined into the admin index.html <head> by medusa-config.ts (runs before the dashboard boots).
// Locks the admin to Bahasa Indonesia for every user, in every browser locale:
// 1. i18next reads `lng` from cookie/localStorage first, so we pin it to "id" on every load.
// 2. Medusa formats money/dates with Intl and an empty locale list (= browser locale);
//    we make "id-ID" the default so amounts always read "Rp 88.000".
// 3. The profile language selector is hidden (there is nothing to choose).
;(function () {
  var LOCALE = "id-ID"
  var LANGUAGE_LABEL = "Bahasa"

  try {
    localStorage.setItem("lng", "id")
  } catch (e) {}
  document.cookie = "lng=id; path=/; max-age=31536000; SameSite=Strict"

  function pick(locales) {
    if (locales === undefined || locales === null) return LOCALE
    if (Array.isArray(locales) && locales.length === 0) return LOCALE
    return locales
  }

  function wrapIntl(name) {
    var Original = Intl[name]
    if (!Original) return
    var Wrapped = function (locales, options) {
      return new Original(pick(locales), options)
    }
    Wrapped.prototype = Original.prototype
    Wrapped.supportedLocalesOf = Original.supportedLocalesOf
    Intl[name] = Wrapped
  }

  function wrapMethod(proto, name) {
    var original = proto[name]
    proto[name] = function (locales, options) {
      return original.call(this, pick(locales), options)
    }
  }

  try {
    wrapIntl("NumberFormat")
    wrapIntl("DateTimeFormat")
    wrapMethod(Number.prototype, "toLocaleString")
    wrapMethod(Date.prototype, "toLocaleString")
    wrapMethod(Date.prototype, "toLocaleDateString")
    wrapMethod(Date.prototype, "toLocaleTimeString")
  } catch (e) {}

  function hideLanguageControls() {
    if (location.pathname.indexOf("/app/settings/profile") === -1) return
    var nodes = document.querySelectorAll("p, label, span")
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i]
      if (el.textContent.trim() !== LANGUAGE_LABEL) continue
      var row = el.closest(".grid-cols-2") || el.closest(".gap-y-4")
      if (row && row.style.display !== "none") row.style.display = "none"
    }
  }

  function start() {
    hideLanguageControls()
    new MutationObserver(hideLanguageControls).observe(document.body, {
      childList: true,
      subtree: true,
    })
  }

  if (document.body) start()
  else document.addEventListener("DOMContentLoaded", start)
})()
