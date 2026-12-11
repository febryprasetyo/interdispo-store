import { NextRequest } from "next/server"
import { forwardBackendJson } from "../shipping/_proxy"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const province = searchParams.get("province")?.trim() ?? ""
  const city = searchParams.get("city")?.trim() ?? ""
  const district = searchParams.get("district")?.trim() ?? ""

  const qs = new URLSearchParams()
  if (province) qs.set("province", province)
  if (city) qs.set("city", city)
  if (district) qs.set("district", district)
  const queryStr = qs.toString() ? `?${qs.toString()}` : ""

  return forwardBackendJson(request, `/store/interdispo/regions${queryStr}`, {
    method: "GET",
    fallbackError: "Gagal memuat daftar wilayah Indonesia.",
  })
}
