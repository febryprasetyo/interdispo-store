import type {
  CmsArticleRecord,
  StoreBrandingConfig,
  StoreLocationConfig,
  StoreNavLinkItem,
} from "@/lib/api/types"
import type { Category } from "@/lib/data/types"
import { categoryHref } from "@/lib/seo/category-href"
import { absoluteUrl } from "@/lib/seo/site"
import { infoSlugsFromLinks } from "@/lib/seo/sitemap-entries"

export interface LlmsTextInput {
  branding: StoreBrandingConfig
  contact: StoreLocationConfig["csCard"]
  location: StoreLocationConfig
  categories: Category[]
  articles: CmsArticleRecord[]
  infoLinks: StoreNavLinkItem[]
}

const oneLine = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim()

function link(label: string, path: string, note?: string): string {
  const text = oneLine(label).replace(/[[\]]/g, "")
  const desc = oneLine(note)
  return `- [${text}](${absoluteUrl(path)})${desc ? `: ${desc}` : ""}`
}

/** Plain-text Markdown summary of the site for AI assistants (llms.txt). */
export function buildLlmsText(input: LlmsTextInput): string {
  const { branding, contact, location, categories, articles, infoLinks } = input
  const out: string[] = [`# ${oneLine(branding.storeName)}`, ""]
  const summary = oneLine(branding.defaultSeoDescription)
  if (summary) out.push(`> ${summary}`, "")

  out.push(
    "## Tentang",
    "",
    `${oneLine(branding.storeName)} adalah toko online produk medis dan alat kesehatan. Seluruh pesanan dilakukan melalui situs web ini. Harga sama untuk setiap pembeli, dan klinik dipersilakan berbelanja sebagai pembeli umum.`,
    "",
    "## Cara Pesan",
    "",
    "- Pesanan hanya diterima secara online melalui situs web.",
    "- Gudang kami tidak melayani kunjungan langsung maupun pengambilan barang di tempat.",
  )
  const whatsapp = oneLine(contact?.whatsappDisplay)
  if (whatsapp) out.push(`- WhatsApp layanan pelanggan: ${whatsapp}`)
  const email = oneLine(contact?.email)
  if (email) out.push(`- Email layanan pelanggan: ${email}`)
  const address = oneLine(location?.warehouseCard?.address)
  if (address) out.push(`- Alamat gudang (tidak menerima kunjungan): ${address}`)
  const rules = location?.warehouseCard?.sameDayRules ?? []
  if (rules.length) {
    out.push("- Pengiriman same-day (batas waktu pemesanan):")
    rules.forEach((r) => out.push(`  - ${oneLine(r.courierLabel)}: ${oneLine(r.cutoffTime)}`))
  }
  out.push("", "## Kategori Produk", "")
  categories.forEach((c) => out.push(link(c.name, categoryHref(c.slug), c.description)))
  out.push("", "## Edukasi", "")
  articles
    .filter((a) => a.status === "published")
    .forEach((a) => out.push(link(a.title, `/edukasi/${encodeURIComponent(a.slug)}`, a.excerpt)))

  const slugs = new Set(infoSlugsFromLinks(infoLinks))
  out.push("", "## Informasi & Kebijakan", "")
  for (const l of infoLinks) {
    if (!l.isActive || !l.href.startsWith("/info/")) continue
    const slug = l.href.slice("/info/".length).split(/[?#]/)[0].replace(/\/+$/, "")
    if (!slugs.delete(slug)) continue
    out.push(link(l.label, `/info/${encodeURIComponent(slug)}`))
  }
  return `${out.join("\n")}\n`
}
