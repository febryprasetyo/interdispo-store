import fs from "fs"
import path from "path"
import { storefrontAssetUrl } from "../cms/media-assets"
import { getWhatsAppProvider, normalizeIndonesianPhone } from "../notifications"
import type { EmailAttachment } from "../notifications/email-types"
import { ResendEmailProvider } from "../notifications/providers/resend"

const DEFAULT_STOREFRONT_ORIGIN = "https://interdispo.co.id"
const LOGO_CONTENT_ID = "interdispo-logo"

let cachedLogoBase64: string | null | undefined

function loadInlineLogoAttachment(): EmailAttachment | null {
  if (cachedLogoBase64 === undefined) {
    const candidates = [
      path.resolve(process.cwd(), "src/lib/notifications/assets/logo-interdispo.png"),
      path.resolve(process.cwd(), "apps/backend/src/lib/notifications/assets/logo-interdispo.png"),
    ]
    cachedLogoBase64 = null
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        cachedLogoBase64 = fs.readFileSync(candidate).toString("base64")
        break
      }
    }
  }

  if (!cachedLogoBase64) return null
  return {
    filename: "logo-interdispo.png",
    content: cachedLogoBase64,
    contentId: LOGO_CONTENT_ID,
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** Resolves the public storefront origin for transactional email and WhatsApp links. */
export function resolveStorefrontOrigin(storefrontOrigin?: string): string {
  const raw =
    storefrontOrigin?.trim() ||
    process.env.STOREFRONT_PUBLIC_URL?.trim() ||
    process.env.EMAIL_TRACKING_BASE_URL?.trim() ||
    DEFAULT_STOREFRONT_ORIGIN
  return raw.replace(/\/+$/, "")
}

export function renderAccountEmailShell(params: {
  preheader: string
  badgeLabel: string
  badgeBg: string
  badgeColor: string
  heading: string
  bodyHtml: string
  ctaLabel: string
  ctaUrl: string
  footnoteHtml: string
}): { html: string; attachments: EmailAttachment[] } {
  const inlineLogo = loadInlineLogoAttachment()
  const logoUrl = inlineLogo ? `cid:${LOGO_CONTENT_ID}` : storefrontAssetUrl("logo-interdispo.png")
  const attachments = inlineLogo ? [inlineLogo] : []

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f7f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
          <tr>
            <td style="background-color:#ffffff;padding:20px 28px;border-bottom:1px solid #e2e8f0;">
              <img src="${escapeHtml(logoUrl)}" alt="Interdispo" height="36" style="display:block;height:36px;width:auto;border:0;outline:none;text-decoration:none;" />
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background-color:${params.badgeBg};color:${params.badgeColor};">
                ${escapeHtml(params.badgeLabel)}
              </span>
              <h1 style="margin:14px 0 10px;font-size:20px;line-height:1.35;color:#01244D;">
                ${escapeHtml(params.heading)}
              </h1>
              <div style="font-size:14px;line-height:1.6;color:#334155;">
                ${params.bodyHtml}
              </div>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td align="center" style="border-radius:8px;background-color:#014EA2;">
                    <a href="${escapeHtml(params.ctaUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">
                      ${escapeHtml(params.ctaLabel)}
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                ${params.footnoteHtml}
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">
              Email ini dikirim otomatis oleh sistem Interdispo (Produk Medis &amp; Alat Kesehatan). Mohon tidak membalas email ini.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  return { html, attachments }
}

export interface CustomerWelcomeNotificationParams {
  customerId: string
  email: string
  firstName?: string | null
  lastName?: string | null
  phone?: string | null
  claimedOrdersCount?: number
  storefrontOrigin?: string
}

/**
 * Sends best-effort welcome email (Resend) and WhatsApp message after account registration.
 * Failures are logged and never block registration completion.
 */
export async function sendCustomerWelcomeNotifications(
  params: CustomerWelcomeNotificationParams
): Promise<void> {
  const fullName =
    [params.firstName, params.lastName].filter(Boolean).join(" ").trim() || "Pelanggan Interdispo"
  const origin = resolveStorefrontOrigin(params.storefrontOrigin)
  const accountUrl = `${origin}/akun`
  const claimedCount = Math.max(0, Math.round(Number(params.claimedOrdersCount ?? 0)))

  const claimedNoteHtml =
    claimedCount > 0
      ? `<p style="margin:12px 0;padding:12px 14px;background-color:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;color:#0f766e;">
           <strong>${claimedCount} riwayat pesanan sebelumnya</strong> yang menggunakan email ini telah otomatis dihubungkan ke akun Anda.
         </p>`
      : ""

  const claimedNoteText =
    claimedCount > 0
      ? `\n${claimedCount} riwayat pesanan sebelumnya yang menggunakan email ini telah otomatis dihubungkan ke akun Anda.\n`
      : ""

  const { html, attachments } = renderAccountEmailShell({
    preheader: `Selamat datang di Interdispo, ${fullName}! Akun Anda telah aktif.`,
    badgeLabel: "Akun Aktif",
    badgeBg: "#ccfbf1",
    badgeColor: "#048987",
    heading: `Selamat Datang di Interdispo, ${fullName}!`,
    bodyHtml: `
      <p style="margin:0 0 12px;">
        Akun Anda di <strong>Interdispo Store</strong> telah berhasil dibuat dan langsung aktif untuk pemesanan Produk Medis serta Perlengkapan Medis.
      </p>
      ${claimedNoteHtml}
      <p style="margin:0;">
        Anda kini dapat memantau status pesanan, menyimpan alamat pengiriman, dan mengajukan klaim retur secara langsung melalui halaman akun.
      </p>
    `,
    ctaLabel: "Buka Halaman Akun",
    ctaUrl: accountUrl,
    footnoteHtml: `Jika tombol di atas tidak berfungsi, salin tautan berikut ke peramban Anda: <a href="${escapeHtml(accountUrl)}" style="color:#014EA2;text-decoration:underline;">${escapeHtml(accountUrl)}</a>`,
  })

  const text = [
    `Halo ${fullName},`,
    "",
    "Selamat datang di Interdispo Store! Akun Anda telah berhasil didaftarkan dan langsung aktif.",
    claimedNoteText,
    `Kelola pesanan, alamat, dan profil Anda di: ${accountUrl}`,
    "",
    "Salam sehat,",
    "Tim Interdispo",
  ].join("\n")

  const emailTask = new ResendEmailProvider().sendEmail({
    toEmail: params.email,
    subject: "[Interdispo] Selamat Datang — Akun Anda Telah Aktif",
    html,
    text,
    attachments,
  })

  const tasks: Promise<unknown>[] = [emailTask]

  if (params.phone && params.phone.trim().length > 0) {
    const waTask = (async () => {
      const normalizedPhone = normalizeIndonesianPhone(params.phone as string)
      const waBody = [
        `Halo *${fullName}*,`,
        "",
        "Selamat datang di *Interdispo Store*! Akun Anda telah aktif.",
        claimedCount > 0
          ? `${claimedCount} riwayat pesanan sebelumnya dengan email Anda telah otomatis terhubung.`
          : "",
        `Akses akun & pantau pesanan Anda di: ${accountUrl}`,
      ]
        .filter(Boolean)
        .join("\n")

      await getWhatsAppProvider().sendMessage({
        toPhone: normalizedPhone,
        textBody: waBody,
        templateParams: {
          buyerName: fullName,
          displayId: "WELCOME",
          itemSummary: "Aktivasi Akun Pelanggan Interdispo",
          grossAmountFormatted: "Rp 0",
          paymentStatusLabel: "Akun Aktif",
          magicLinkUrl: accountUrl,
          manualTrackingUrl: accountUrl,
        },
      })
    })()
    tasks.push(waTask)
  }

  const results = await Promise.allSettled(tasks)
  for (const [idx, result] of results.entries()) {
    if (result.status === "rejected") {
      const channel = idx === 0 ? "email" : "whatsapp"
      console.warn(
        `[account/welcome-notification] Failed to send ${channel} for ${params.customerId}:`,
        result.reason instanceof Error ? result.reason.message : String(result.reason)
      )
    }
  }
}

export interface CustomerPasswordResetEmailParams {
  email: string
  customerName?: string | null
  resetUrl: string
  expiresMinutes?: number
}

/**
 * Sends a single-use password reset link email via Resend.
 * Errors propagate to caller so admin-triggered resets can report 502 on failure.
 */
export async function sendCustomerPasswordResetEmail(
  params: CustomerPasswordResetEmailParams
): Promise<void> {
  const displayName = params.customerName?.trim() || "Pelanggan Interdispo"
  const expiresMinutes = params.expiresMinutes ?? 30

  const { html, attachments } = renderAccountEmailShell({
    preheader: `Tautan reset kata sandi akun Interdispo (berlaku ${expiresMinutes} menit).`,
    badgeLabel: "Reset Kata Sandi",
    badgeBg: "#e0f2fe",
    badgeColor: "#014EA2",
    heading: "Permintaan Reset Kata Sandi",
    bodyHtml: `
      <p style="margin:0 0 12px;">Halo <strong>${escapeHtml(displayName)}</strong>,</p>
      <p style="margin:0 0 12px;">
        Kami menerima permintaan untuk mengatur ulang kata sandi akun Interdispo Anda.
        Klik tombol di bawah ini untuk membuat kata sandi baru.
      </p>
      <p style="margin:0;padding:10px 14px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#475569;">
        Tautan ini hanya dapat digunakan <strong>1 kali</strong> dan berlaku selama <strong>${expiresMinutes} menit</strong>.
      </p>
    `,
    ctaLabel: "Atur Ulang Kata Sandi",
    ctaUrl: params.resetUrl,
    footnoteHtml: `Jika Anda tidak merasa meminta reset kata sandi, abaikan email ini. Tautan alternatif: <a href="${escapeHtml(params.resetUrl)}" style="color:#014EA2;text-decoration:underline;">${escapeHtml(params.resetUrl)}</a>`,
  })

  const text = [
    `Halo ${displayName},`,
    "",
    "Kami menerima permintaan untuk mengatur ulang kata sandi akun Interdispo Anda.",
    `Gunakan tautan berikut dalam ${expiresMinutes} menit (hanya berlaku 1 kali):`,
    params.resetUrl,
    "",
    "Jika Anda tidak meminta pengaturan ulang kata sandi, abaikan email ini.",
    "",
    "Tim Interdispo",
  ].join("\n")

  await new ResendEmailProvider().sendEmail({
    toEmail: params.email,
    subject: "[Interdispo] Tautan Reset Kata Sandi Akun Anda",
    html,
    text,
    attachments,
  })
}
