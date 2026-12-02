import { NextRequest } from "next/server"
import { proxyValidatePromotion } from "../_proxy"

export const dynamic = "force-dynamic"

// POST /api/store/interdispo/promotions/validate -> Proxy promotion validation to Medusa backend
export async function POST(req: NextRequest) {
  return proxyValidatePromotion(req)
}
