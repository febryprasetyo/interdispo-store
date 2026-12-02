import { NextRequest } from "next/server"
import { proxyGetPromotions, proxyValidatePromotion } from "./_proxy"

export const dynamic = "force-dynamic"

// GET /api/store/interdispo/promotions -> Proxy active promotions from Medusa backend
export async function GET() {
  return proxyGetPromotions()
}

// POST /api/store/interdispo/promotions -> Proxy promotion validation to Medusa backend
export async function POST(req: NextRequest) {
  return proxyValidatePromotion(req)
}
