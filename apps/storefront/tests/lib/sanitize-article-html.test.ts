import { describe, expect, it } from "vitest"
import { sanitizeArticleHtml } from "@/lib/cms/sanitize-article-html"

describe("sanitizeArticleHtml (XSS allowlist)", () => {
  it("removes script tags and their content", () => {
    const out = sanitizeArticleHtml("<p>aman</p><script>alert(1)</script>")
    expect(out).toBe("<p>aman</p>")
  })

  it("strips inline event handlers", () => {
    const out = sanitizeArticleHtml('<img src="https://cdn.example/a.png" onerror="alert(1)">')
    expect(out).not.toMatch(/onerror/i)
    expect(out).toContain('src="https://cdn.example/a.png"')
  })

  it("drops javascript: and data: URLs", () => {
    expect(sanitizeArticleHtml('<a href="javascript:alert(1)">x</a>')).not.toMatch(/javascript:/i)
    expect(sanitizeArticleHtml('<img src="data:image/svg+xml;base64,PHN2Zz4=">')).not.toMatch(/data:/i)
  })

  it("removes iframes, style tags and disallowed inline styles", () => {
    const out = sanitizeArticleHtml(
      '<iframe src="https://evil.example"></iframe><style>body{}</style><p style="color:red;text-align:center">t</p>'
    )
    expect(out).not.toMatch(/iframe|<style|color:/i)
    expect(out).toContain("text-align:center")
  })

  it("hardens external links and lazy-loads images", () => {
    const out = sanitizeArticleHtml('<a href="https://example.com" target="_self">x</a><img src="https://cdn.example/a.png">')
    expect(out).toContain('target="_blank"')
    expect(out).toContain('rel="noopener noreferrer nofollow"')
    expect(out).toContain('loading="lazy"')
  })

  it("keeps internal links without forcing a new tab", () => {
    expect(sanitizeArticleHtml('<a href="/katalog">x</a>')).toBe('<a href="/katalog">x</a>')
  })
})
