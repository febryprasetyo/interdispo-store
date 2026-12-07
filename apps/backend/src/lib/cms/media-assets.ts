/**
 * URL publik aset bawaan storefront (logo, hero, showcase, ikon marketplace, foto produk awal)
 * yang disimpan di bucket Garage pada prefix `storefront-assets/`.
 */
export function storefrontAssetUrl(fileName: string): string {
  const base = (process.env.GARAGE_S3_PUBLIC_URL || "").replace(/\/+$/, "")
  return `${base}/storefront-assets/${fileName}`
}
