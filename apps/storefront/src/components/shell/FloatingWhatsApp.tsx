"use client"

import { MessageCircle } from "lucide-react"
import { useWhatsAppHref } from "@/context/CmsContactContext"
import { useStoreName } from "@/context/StoreSettingsContext"

export function FloatingWhatsApp() {
  const href = useWhatsAppHref()
  const storeName = useStoreName()
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Konsultasi produk medis via WhatsApp CS ${storeName}`}
      className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-30 inline-flex items-center gap-2 min-h-[48px] min-w-[48px] px-3.5 md:px-4 py-2.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white shadow-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
    >
      <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="hidden md:inline text-xs font-bold tracking-tight">Tanya CS Medis</span>
    </a>
  )
}
