import { NextRequest } from "next/server"
import { forwardBackendJson } from "../_proxy"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("q") ?? searchParams.get("query") ?? ""
  const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""

  return forwardBackendJson(request, `/store/interdispo/shipping/areas${qs}`, {
    method: "GET",
    fallbackError: "Gagal terhubung ke layanan pencarian area pengiriman.",
  })
}
