"use client"

import React, { useState } from "react"
import { CheckCircle2, Film, Loader2, Upload, X } from "lucide-react"
import type { ReturnClaimRecord } from "@interdispo/shared-types"
import { ModalDialog } from "@/components/ui"
import { useStoreSettings } from "@/context/StoreSettingsContext"

export interface ReturnClaimItemOption {
  sku: string
  title: string
  quantity: number
}

export interface ReturnClaimModalProps {
  open: boolean
  onClose: () => void
  displayId: string
  items: ReturnClaimItemOption[]
  guestToken?: string
  defaultContact?: string
  onSubmitted?: (claim: ReturnClaimRecord) => void
}

const MAX_VIDEO_BYTES = 50 * 1024 * 1024

export function ReturnClaimModal({
  open,
  onClose,
  displayId,
  items,
  guestToken,
  defaultContact = "",
  onSubmitted,
}: ReturnClaimModalProps) {
  const { branding, policies } = useStoreSettings()
  // Alasan retur & SLA tinjauan dikelola di CMS Kebijakan.
  const returnReasons = policies.returnReasons ?? []
  const [reason, setReason] = useState(returnReasons[0] ?? "")
  const [description, setDescription] = useState("")
  const [contact, setContact] = useState(defaultContact)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [selectedSkus, setSelectedSkus] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const item of items) {
      init[item.sku] = true
    }
    return init
  })
  const [submitting, setSubmitting] = useState(false)
  const [uploadStep, setUploadStep] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submittedClaim, setSubmittedClaim] = useState<ReturnClaimRecord | null>(null)

  function toggleSku(sku: string) {
    setSelectedSkus((prev) => ({ ...prev, [sku]: !prev[sku] }))
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setError(null)
    if (!file) {
      setVideoFile(null)
      return
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError("Ukuran video maksimal 50 MB.")
      setVideoFile(null)
      return
    }
    setVideoFile(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!videoFile) {
      setError("Video unboxing paket wajib diunggah (MP4 / WebM / MOV, maks 50 MB).")
      return
    }
    if (!description.trim()) {
      setError("Jelaskan kondisi produk atau kendala yang Anda alami.")
      return
    }

    const claimedItems = items.filter((item) => selectedSkus[item.sku] !== false)
    if (claimedItems.length === 0) {
      setError("Pilih minimal 1 produk yang ingin diklaim.")
      return
    }

    setSubmitting(true)
    try {
      setUploadStep("Mengunggah video unboxing...")
      const formData = new FormData()
      formData.append("file", videoFile)
      formData.append("displayId", displayId)
      if (guestToken) formData.append("token", guestToken)
      if (contact.trim()) formData.append("contact", contact.trim())

      const uploadRes = await fetch("/api/store/interdispo/returns/upload-video", {
        method: "POST",
        headers: guestToken ? { "x-guest-token": guestToken } : undefined,
        body: formData,
      })
      const uploadData = (await uploadRes.json().catch(() => ({}))) as {
        url?: string
        error?: string
      }

      if (!uploadRes.ok || !uploadData.url) {
        setError(uploadData.error || "Gagal mengunggah video unboxing.")
        setSubmitting(false)
        setUploadStep(null)
        return
      }

      setUploadStep("Mengirim pengajuan klaim retur...")
      const claimRes = await fetch("/api/store/interdispo/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayId,
          contact: contact.trim() || undefined,
          guestToken: guestToken || undefined,
          reason,
          description: description.trim(),
          unboxingVideoUrl: uploadData.url,
          items: claimedItems.map((item) => ({
            sku: item.sku,
            title: item.title,
            quantity: item.quantity,
          })),
        }),
      })
      const claimData = (await claimRes.json().catch(() => ({}))) as {
        claim?: ReturnClaimRecord
        error?: string
      }

      if (!claimRes.ok || !claimData.claim) {
        setError(claimData.error || "Gagal mengajukan klaim retur.")
        setSubmitting(false)
        setUploadStep(null)
        return
      }

      setSubmittedClaim(claimData.claim)
      onSubmitted?.(claimData.claim)
    } catch {
      setError("Klaim retur gagal terkirim. Periksa koneksi Anda, lalu coba lagi.")
    } finally {
      setSubmitting(false)
      setUploadStep(null)
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`Ajukan Komplain / Retur — ${displayId}`}
      maxWidthClassName="max-w-lg"
    >
      {submittedClaim ? (
        <div className="space-y-4 py-2 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#01244D]">
              Klaim Retur Berhasil Diajukan
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              ID Klaim:{" "}
              <span className="font-mono font-bold text-[#014EA2]">
                {submittedClaim.id}
              </span>
            </p>
            <p className="text-xs text-slate-600 mt-2">
              Tim QA &amp; Layanan Pelanggan {branding.storeName} akan meninjau video unboxing Anda
              {policies.returnReviewSla ? ` dalam ${policies.returnReviewSla}` : ""}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Alasan Komplain / Retur
            </label>
            <select
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] bg-white focus:border-[#014EA2] focus:outline-none"
            >
              {returnReasons.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {!guestToken && (
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Email atau Nomor WhatsApp Pemesan (untuk verifikasi)
              </label>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="nama@email.com atau 0812xxxxxxxx"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
              />
            </div>
          )}

          {items.length > 0 && (
            <div>
              <p className="text-xs font-bold text-[#0F172A] mb-1.5">
                Produk yang Diklaim
              </p>
              <div className="space-y-1.5 max-h-32 overflow-y-auto border border-slate-200 rounded-lg p-2.5 bg-[#F8FAFC]">
                {items.map((item) => (
                  <label
                    key={item.sku}
                    className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedSkus[item.sku] !== false}
                      onChange={() => toggleSku(item.sku)}
                      className="mt-0.5 w-3.5 h-3.5 rounded text-[#014EA2]"
                    />
                    <span>
                      <strong className="text-[#01244D]">{item.title}</strong>{" "}
                      <span className="text-slate-500">
                        ({item.quantity}x · {item.sku})
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Deskripsi Kendala
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi kemasan luar, segel produk, atau jumlah yang kurang..."
              className="w-full p-2.5 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Video Unboxing Paket (Wajib, maks 50 MB)
            </label>
            <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-slate-300 bg-[#F8FAFC] hover:border-[#014EA2] cursor-pointer transition-colors">
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleFileChange}
                className="sr-only"
              />
              {videoFile ? (
                <div className="flex items-center gap-2 text-xs font-semibold text-[#01244D]">
                  <Film className="w-4 h-4 text-[#048987]" />
                  <span className="truncate max-w-[240px]">{videoFile.name}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      setVideoFile(null)
                    }}
                    className="p-0.5 text-slate-400 hover:text-red-600"
                    aria-label="Hapus video"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="w-5 h-5 text-[#014EA2]" />
                  <span className="text-xs font-semibold text-[#014EA2]">
                    Pilih File Video Unboxing (MP4 / WebM / MOV)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Rekam tanpa jeda mulai dari resi terlihat hingga isi paket terbuka
                  </span>
                </>
              )}
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#048987] hover:bg-[#03706e] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{uploadStep || "Kirim Klaim Retur"}</span>
            </button>
          </div>
        </form>
      )}
    </ModalDialog>
  )
}
