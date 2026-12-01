export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`
}

export function formatSoldCount(count: number): string {
  if (count >= 1000) {
    const thousands = (count / 1000).toFixed(1).replace(".", ",")
    return `${thousands.endsWith(",0") ? thousands.slice(0, -2) : thousands}rb+`
  }
  return `${count}+`
}
