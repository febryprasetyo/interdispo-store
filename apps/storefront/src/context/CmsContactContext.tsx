"use client"

import { createContext, useContext, type ReactNode } from "react"
import { MOCK_STORE_LOCATION } from "@/lib/api/mocks/cms-mock"
import type { CmsContactInfo } from "@/lib/api/types"
import { buildWhatsAppHref } from "@/lib/whatsapp"

const CmsContactContext = createContext<CmsContactInfo>(MOCK_STORE_LOCATION.csCard)

/** Provides the CMS "Lokasi Toko & CS" contact (single source of truth) to client components. */
export function CmsContactProvider({ contact, children }: { contact: CmsContactInfo; children: ReactNode }) {
  return <CmsContactContext.Provider value={contact}>{children}</CmsContactContext.Provider>
}

export function useCmsContact(): CmsContactInfo {
  return useContext(CmsContactContext)
}

/** WhatsApp link for the CS number; uses the CMS prefill message unless one is given. */
export function useWhatsAppHref(message?: string): string {
  const contact = useCmsContact()
  return buildWhatsAppHref(contact.whatsappNumber, message ?? contact.whatsappPrefillMessage)
}
