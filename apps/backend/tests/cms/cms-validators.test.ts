import {
  normalizeWhatsAppDigits,
  validateArticleUpsertPayload,
  validateSectionPayload,
} from "../../src/lib/cms/validators"
import {
  CMS_SECTION_KEYS,
  DEFAULT_CMS_ARTICLES,
  DEFAULT_CMS_SECTIONS,
} from "../../src/lib/cms/defaults"

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

describe("CMS section validators", () => {
  test.each(CMS_SECTION_KEYS.map((k) => [k]))("default %s payload is valid", (key) => {
    const result = validateSectionPayload(key, clone(DEFAULT_CMS_SECTIONS[key]))
    expect(result.success).toBe(true)
  })

  test("rejects unsafe hero slide hrefs and image sources", () => {
    const hero = clone(DEFAULT_CMS_SECTIONS.hero_slider)
    hero.slides[0].cta1Href = "javascript:alert(1)"
    expect(validateSectionPayload("hero_slider", hero).success).toBe(false)

    const hero2 = clone(DEFAULT_CMS_SECTIONS.hero_slider)
    hero2.slides[0].imgSrc = "data:text/html,<script>alert(1)</script>"
    expect(validateSectionPayload("hero_slider", hero2).success).toBe(false)

    const hero3 = clone(DEFAULT_CMS_SECTIONS.hero_slider)
    hero3.slides[0].cta1Href = "//evil.example.com"
    expect(validateSectionPayload("hero_slider", hero3).success).toBe(false)
  })

  test("accepts empty secondary CTA on hero slides", () => {
    const hero = clone(DEFAULT_CMS_SECTIONS.hero_slider)
    hero.slides[0].cta2Label = ""
    hero.slides[0].cta2Href = ""
    expect(validateSectionPayload("hero_slider", hero).success).toBe(true)
  })

  test("rejects unsafe showcase banner and top utility bar href", () => {
    const showcases = clone(DEFAULT_CMS_SECTIONS.category_showcases)
    showcases.items[0].bannerImage = "javascript:void(0)"
    expect(validateSectionPayload("category_showcases", showcases).success).toBe(false)

    const bar = clone(DEFAULT_CMS_SECTIONS.top_utility_bar)
    bar.items[0].href = "vbscript:msgbox"
    expect(validateSectionPayload("top_utility_bar", bar).success).toBe(false)
  })

  test("rejects invalid hex colors", () => {
    const hero = clone(DEFAULT_CMS_SECTIONS.hero_slider)
    hero.slides[0].bgColor = "#123"
    expect(validateSectionPayload("hero_slider", hero).success).toBe(false)
    hero.slides[0].bgColor = "red"
    expect(validateSectionPayload("hero_slider", hero).success).toBe(false)
  })

  test("best_deals fixed_deadline requires a valid countdownEndAt", () => {
    const deals = clone(DEFAULT_CMS_SECTIONS.best_deals)
    deals.countdownMode = "fixed_deadline"
    deals.countdownEndAt = null
    expect(validateSectionPayload("best_deals", deals).success).toBe(false)
    deals.countdownEndAt = "bukan-tanggal"
    expect(validateSectionPayload("best_deals", deals).success).toBe(false)
    deals.countdownEndAt = "2026-12-31T16:59:00.000Z"
    expect(validateSectionPayload("best_deals", deals).success).toBe(true)
  })

  test("best_deals maxItems is capped to 1..5", () => {
    const deals = clone(DEFAULT_CMS_SECTIONS.best_deals)
    deals.maxItems = 6
    expect(validateSectionPayload("best_deals", deals).success).toBe(false)
    deals.maxItems = 0
    expect(validateSectionPayload("best_deals", deals).success).toBe(false)
  })

  test("store_location normalizes WhatsApp number to 62 prefix", () => {
    const loc = clone(DEFAULT_CMS_SECTIONS.store_location)
    loc.csCard.whatsappNumber = "0811-2000-4700"
    const result = validateSectionPayload("store_location", loc)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.csCard.whatsappNumber).toBe("6281120004700")
    }
  })

  test("store_location without faqSection parses to an empty FAQ", () => {
    const loc = clone(DEFAULT_CMS_SECTIONS.store_location) as unknown as Record<string, unknown>
    delete loc.faqSection
    const result = validateSectionPayload("store_location", loc)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.faqSection).toEqual({ heading: "Pertanyaan Umum", items: [] })
    }
  })

  test("store_location FAQ allows 15 items, rejects 16 and empty questions", () => {
    const faq = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ id: `f${i}`, question: `Q${i}?`, answer: `A${i}` }))
    const loc = clone(DEFAULT_CMS_SECTIONS.store_location)
    loc.faqSection = { heading: "Pertanyaan Umum", items: faq(15) }
    expect(validateSectionPayload("store_location", loc).success).toBe(true)
    loc.faqSection.items = faq(16)
    expect(validateSectionPayload("store_location", loc).success).toBe(false)
    loc.faqSection.items = [{ id: "f", question: "  ", answer: "A" }]
    expect(validateSectionPayload("store_location", loc).success).toBe(false)
  })
})

describe("CMS article validators", () => {
  test("default articles are valid", () => {
    for (const article of DEFAULT_CMS_ARTICLES) {
      expect(validateArticleUpsertPayload(clone(article)).success).toBe(true)
    }
  })

  test("rejects invalid slugs", () => {
    const article = clone(DEFAULT_CMS_ARTICLES[0])
    article.slug = "Hello World!"
    expect(validateArticleUpsertPayload(article).success).toBe(false)
    article.slug = "ab"
    expect(validateArticleUpsertPayload(article).success).toBe(false)
  })

  test("rejects unsafe cover image and external href", () => {
    const article = clone(DEFAULT_CMS_ARTICLES[0])
    article.coverImage = "javascript:alert(1)"
    expect(validateArticleUpsertPayload(article).success).toBe(false)

    const article2 = clone(DEFAULT_CMS_ARTICLES[0])
    article2.externalHref = "data:text/html,abc"
    expect(validateArticleUpsertPayload(article2).success).toBe(false)
  })

  test("partial payload validates only provided fields", () => {
    expect(validateArticleUpsertPayload({ status: "draft" }, true).success).toBe(true)
    expect(validateArticleUpsertPayload({ slug: "AB" }, true).success).toBe(false)
  })
})

describe("normalizeWhatsAppDigits", () => {
  test("converts local and formatted numbers to 62 prefix", () => {
    expect(normalizeWhatsAppDigits("0811-2000-4700")).toBe("6281120004700")
    expect(normalizeWhatsAppDigits("+62 811-2000-4700")).toBe("6281120004700")
    expect(normalizeWhatsAppDigits("811 2000 4700")).toBe("6281120004700")
  })
})
