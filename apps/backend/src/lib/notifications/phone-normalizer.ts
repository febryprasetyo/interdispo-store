import { PhoneNormalizationError } from "./types"

const INDONESIAN_E164_REGEX = /^628\d{7,12}$/

/**
 * Menormalisasi nomor telepon Indonesia (08..., +62..., 62..., atau 8...)
 * menjadi format E.164 tanpa tanda '+' (contoh: 6281234567890).
 */
export function normalizeIndonesianPhone(raw: string): string {
  const digits = String(raw ?? "").replace(/\D/g, "")
  if (!digits) {
    throw new PhoneNormalizationError("Nomor telepon WhatsApp kosong")
  }

  let normalized = digits
  if (digits.startsWith("0")) {
    normalized = `62${digits.slice(1)}`
  } else if (digits.startsWith("8")) {
    normalized = `62${digits}`
  }

  if (!INDONESIAN_E164_REGEX.test(normalized) || normalized.length < 10 || normalized.length > 15) {
    throw new PhoneNormalizationError(
      `Nomor telepon WhatsApp Indonesia tidak valid: "${raw}"`
    )
  }

  return normalized
}

export const normalizeIndonesianWhatsAppPhone = normalizeIndonesianPhone
