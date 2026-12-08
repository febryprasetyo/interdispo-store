import type { AdminCustomerListItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }

/**
 * Escapes a CSV cell per RFC-4180 while mitigating spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '""'
  }
  let str = String(value)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

const CSV_HEADERS = [
  "ID Pelanggan",
  "Nama Lengkap",
  "Email",
  "Telepon",
  "WhatsApp (E.164)",
  "Segmen",
  "Status Akun",
  "Grup Pelanggan",
  "Jumlah Pesanan",
  "Pesanan Lunas",
  "Total Belanja (IDR)",
  "Alamat Tersimpan",
  "Pesanan Terakhir",
  "Tanggal Terdaftar",
]

export function formatCustomersCsv(rows: AdminCustomerListItem[]): string {
  const lines = [CSV_HEADERS.map(escapeCsvCell).join(",")]
  for (const row of rows) {
    const cells = [
      row.id,
      row.full_name,
      row.email,
      row.phone ?? "",
      row.whatsapp_e164 ?? "",
      row.has_account ? "Member" : "Guest",
      row.account_status === "suspended" ? "Ditangguhkan" : "Aktif",
      row.groups.map((g) => g.name).join("; "),
      row.orders_count,
      row.paid_orders_count,
      row.total_spent,
      row.addresses_count,
      row.last_order_at ?? "",
      row.created_at,
    ]
    lines.push(cells.map(escapeCsvCell).join(","))
  }

  return `\uFEFF${lines.join("\r\n")}`
}
