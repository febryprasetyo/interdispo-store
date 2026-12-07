import type { StaticPageUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { POLICY_PAGE_CONTENT } from "../../../../lib/cms/policy-page-content"

export type PolicyPageSlug =
  | "syarat-ketentuan"
  | "kebijakan-pengiriman"
  | "kebijakan-privasi"

export interface PolicyPagePreset {
  slug: PolicyPageSlug
  menuLabel: string
  headerSubtitle: string
  defaultPayload: StaticPageUpsertPayload
}

export const POLICY_PAGE_PRESETS: Record<PolicyPageSlug, PolicyPagePreset> = {
  "syarat-ketentuan": {
    slug: "syarat-ketentuan",
    menuLabel: "Syarat & Ketentuan",
    headerSubtitle: "Pengaturan konten halaman /info/syarat-ketentuan di storefront.",
    defaultPayload: POLICY_PAGE_CONTENT["syarat-ketentuan"],
  },
  "kebijakan-pengiriman": {
    slug: "kebijakan-pengiriman",
    menuLabel: "Kebijakan Pengiriman & Retur",
    headerSubtitle: "Pengaturan konten halaman gabungan /info/kebijakan-pengiriman di storefront.",
    defaultPayload: POLICY_PAGE_CONTENT["kebijakan-pengiriman"],
  },
  "kebijakan-privasi": {
    slug: "kebijakan-privasi",
    menuLabel: "Kebijakan Privasi",
    headerSubtitle: "Pengaturan konten halaman /info/kebijakan-privasi di storefront.",
    defaultPayload: POLICY_PAGE_CONTENT["kebijakan-privasi"],
  },
}
