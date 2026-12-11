import { escapeHtml, renderAccountEmailShell } from "../account/customer-notifications"
import { ResendEmailProvider } from "../notifications/providers/resend"

export interface StaffActivationEmailParams {
  email: string
  firstName: string | null
  roleLabel: string
  activationUrl: string
  expiresHours: number
  purpose: "activation" | "reset"
  invitedBy: string
}

/**
 * Sends the staff account activation (or password reset) link via Resend.
 * The temporary password is deliberately NOT included: Super Admin hands it over through a separate channel.
 */
export async function sendStaffActivationEmail(
  params: StaffActivationEmailParams
): Promise<void> {
  const name = params.firstName?.trim() || "Rekan Interdispo"
  const isReset = params.purpose === "reset"
  const heading = isReset
    ? "Atur Ulang Kata Sandi Akun Staf"
    : "Aktivasi Akun Portal Operasional"
  const intro = isReset
    ? `Kata sandi akun Portal Operasional Interdispo Anda telah direset oleh <strong>${escapeHtml(params.invitedBy)}</strong>.`
    : `<strong>${escapeHtml(params.invitedBy)}</strong> telah membuatkan akun Portal Operasional Interdispo untuk Anda dengan peran <strong>${escapeHtml(params.roleLabel)}</strong>.`

  const { html, attachments } = renderAccountEmailShell({
    preheader: `${heading} — tautan berlaku ${params.expiresHours} jam.`,
    badgeLabel: isReset ? "Reset Kata Sandi" : "Aktivasi Akun",
    badgeBg: "#e0f2fe",
    badgeColor: "#014EA2",
    heading,
    bodyHtml: `
      <p style="margin:0 0 12px;">Halo <strong>${escapeHtml(name)}</strong>,</p>
      <p style="margin:0 0 12px;">${intro}</p>
      <p style="margin:0 0 12px;">
        Klik tombol di bawah, lalu masukkan <strong>kata sandi sementara</strong> yang diberikan oleh Super Admin
        dan buat kata sandi baru Anda. Akun belum dapat dipakai untuk masuk sebelum langkah ini selesai.
      </p>
      <p style="margin:0;padding:10px 14px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#475569;">
        Email login: <strong>${escapeHtml(params.email)}</strong><br />
        Tautan hanya berlaku <strong>1 kali</strong> selama <strong>${params.expiresHours} jam</strong>.
      </p>
    `,
    ctaLabel: isReset ? "Atur Kata Sandi Baru" : "Aktifkan Akun",
    ctaUrl: params.activationUrl,
    footnoteHtml: `Jika Anda tidak mengenal permintaan ini, abaikan email ini dan hubungi Super Admin. Tautan alternatif: <a href="${escapeHtml(params.activationUrl)}" style="color:#014EA2;text-decoration:underline;">${escapeHtml(params.activationUrl)}</a>`,
  })

  const text = [
    `Halo ${name},`,
    "",
    isReset
      ? `Kata sandi akun Portal Operasional Interdispo Anda telah direset oleh ${params.invitedBy}.`
      : `${params.invitedBy} telah membuatkan akun Portal Operasional Interdispo untuk Anda (peran: ${params.roleLabel}).`,
    `Email login: ${params.email}`,
    "",
    `Buka tautan berikut dalam ${params.expiresHours} jam (sekali pakai), masukkan kata sandi sementara dari Super Admin, lalu buat kata sandi baru:`,
    params.activationUrl,
    "",
    "Tim Interdispo",
  ].join("\n")

  await new ResendEmailProvider().sendEmail({
    toEmail: params.email,
    subject: isReset
      ? "[Interdispo] Atur Ulang Kata Sandi Akun Staf"
      : "[Interdispo] Aktivasi Akun Portal Operasional",
    html,
    text,
    attachments,
  })
}
