import type {
  PaymentChannelConfig,
  PaymentChannelGroup,
  PaymentSettingsConfig,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { AdminFeedbackType } from "../ui"

export type {
  PaymentChannelConfig,
  PaymentChannelGroup,
  PaymentSettingsConfig,
  ProviderMode,
}

export interface PaymentSettingsApiResponse {
  settings: PaymentSettingsConfig
  paymentMode: ProviderMode
}

export interface PaymentFeedbackState {
  type: AdminFeedbackType
  message: string
}

export const GROUP_ORDER: readonly PaymentChannelGroup[] = [
  "qris",
  "va",
  "ewallet",
  "card",
]

export const GROUP_META: Record<
  PaymentChannelGroup,
  { title: string; subtitle: string }
> = {
  qris: {
    title: "QRIS",
    subtitle: "Standar pembayaran kode QR nasional dengan verifikasi real-time.",
  },
  va: {
    title: "Virtual Account (Transfer Bank)",
    subtitle:
      "Metode utama pengadaan alat kesehatan untuk rumah sakit, klinik, dan apotek.",
  },
  ewallet: {
    title: "E-Wallet",
    subtitle:
      "Dompet digital populer untuk pembelian retail dan repeat order cepat.",
  },
  card: {
    title: "Kartu Kredit & Debit",
    subtitle:
      "Pembayaran kartu berlogo Visa, Mastercard, dan JCB dengan proteksi 3DS.",
  },
}

export function getProviderModeBadge(mode: ProviderMode): {
  label: string
  description: string
  isLive: boolean
} {
  if (mode === "live") {
    return {
      label: "Mode Produksi",
      description:
        "Terhubung ke payment gateway. Transaksi diproses sungguhan.",
      isLive: true,
    }
  }
  return {
    label: "Mode Simulasi",
    description:
      "Mode simulasi aktif: transaksi tidak diproses sungguhan. Hubungi tim teknis untuk mengaktifkan mode produksi.",
      isLive: false,
  }
}
