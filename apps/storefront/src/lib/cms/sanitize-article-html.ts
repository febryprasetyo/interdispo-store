import sanitizeHtml from "sanitize-html"

/**
 * Allowlist sanitizer for CMS article HTML produced by the Admin WYSIWYG editor.
 * Strips scripts, event handlers, iframes, inline styles (except text-align) and unsafe URL schemes.
 */
export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "br", "hr", "img", "code", "pre"],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height", "loading"],
      p: ["style"],
      h2: ["style"],
      h3: ["style"],
      h4: ["style"],
    },
    allowedStyles: { "*": { "text-align": [/^(left|right|center|justify)$/] } },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? ""
        const external = /^https?:\/\//i.test(href)
        const next: Record<string, string> = { href }
        if (external) Object.assign(next, { target: "_blank", rel: "noopener noreferrer nofollow" })
        return { tagName, attribs: next }
      },
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
    },
  })
}
