"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { CmsContactInfo } from "@/lib/api/types"
import { buildWhatsAppHref } from "@/lib/whatsapp"

const CmsContactContext = createContext<CmsContactInfo | null>(null)

/** Provides the CMS "Lokasi Toko & CS" contact (single source of truth) to client components. */
export function CmsContactProvider({ contact, children }: { contact: CmsContactInfo; children: ReactNode }) {
  return <CmsContactContext.Provider value={contact}>{children}</CmsContactContext.Provider>
}

/** Kontak CS dari CMS; wajib dipakai di dalam `CmsContactProvider` (StorefrontShell). */
export function useCmsContact(): CmsContactInfo {
  const contact = useContext(CmsContactContext)
  if (!contact) throw new Error("useCmsContact harus dipakai di dalam CmsContactProvider")
  return contact
}

/** WhatsApp link for the CS number; uses the CMS prefill message unless one is given. */
export function useWhatsAppHref(message?: string): string {
  const contact = useCmsContact()
  return buildWhatsAppHref(contact.whatsappNumber, message ?? contact.whatsappPrefillMessage)
}
