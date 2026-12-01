import { NextRequest, NextResponse } from "next/server"
import { mockGetPromotions, mockValidatePromotion } from "@/lib/api/mock-service"
import type { ValidatePromotionPayload } from "@/lib/api/types"

export const dynamic = "force-dynamic"

// GET /api/store/interdispo/promotions -> List active vouchers (Medusa Promotion API)
export async function GET() {
  return NextResponse.json({
    promotions: mockGetPromotions(),
  })
}

// POST /api/store/interdispo/promotions -> Validate & calculate promotion discount for cart
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ValidatePromotionPayload
    const result = mockValidatePromotion(body)
    return NextResponse.json(result)
  } catch {
    return NextResponse.json(
      {
        is_valid: false,
        message: "Format payload request promo tidak valid.",
        discount_amount: 0,
      },
      { status: 400 }
    )
  }
}
