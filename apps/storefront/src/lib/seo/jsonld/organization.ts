import type { StoreBrandingConfig, StoreLocationConfig } from "@interdispo/shared-types"
import { absoluteUrl } from "@/lib/seo/site"
import { compact, ORGANIZATION_ID_PATH, SCHEMA_CONTEXT, toAbsoluteMediaUrl, type JsonLdObject } from "./content"

export interface OrganizationJsonLdInput {
  branding: StoreBrandingConfig
  contact: StoreLocationConfig["csCard"]
  address?: string
  areaServed?: string[]
}

/** Online store with a warehouse: never LocalBusiness/openingHours/geo. */
export function organizationJsonLd(input: OrganizationJsonLdInput): JsonLdObject {
  const { branding, contact, address, areaServed } = input
  const digits = contact.whatsappNumber?.replace(/\D/g, "")
  return compact({
    "@context": SCHEMA_CONTEXT,
    "@type": ["Organization", "OnlineStore"],
    "@id": absoluteUrl(ORGANIZATION_ID_PATH),
    name: branding.storeName,
    url: absoluteUrl("/"),
    logo: toAbsoluteMediaUrl(branding.logoUrl),
    email: contact.email,
    contactPoint: digits
      ? {
          "@type": "ContactPoint",
          telephone: `+${digits}`,
          contactType: "customer service",
          availableLanguage: ["id"],
        }
      : undefined,
    address: address ? { "@type": "PostalAddress", streetAddress: address, addressCountry: "ID" } : undefined,
    areaServed,
  })
}

export function websiteJsonLd(storeName: string): JsonLdObject {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "WebSite",
    name: storeName,
    url: absoluteUrl("/"),
    potentialAction: {
      "@type": "SearchAction",
      target: absoluteUrl("/katalog?q={search_term_string}"),
      "query-input": "required name=search_term_string",
    },
  }
}
