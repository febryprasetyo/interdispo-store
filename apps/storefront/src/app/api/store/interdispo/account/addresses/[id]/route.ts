import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../../../auth/_session"

export const dynamic = "force-dynamic"

// PATCH /api/store/interdispo/account/addresses/[id]
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const body = await req.json().catch(() => ({}))
  return proxyAccountRequest(
    req,
    `/store/interdispo/account/addresses/${encodeURIComponent(id)}`,
    { method: "PATCH", body }
  )
}

// DELETE /api/store/interdispo/account/addresses/[id]
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  return proxyAccountRequest(
    req,
    `/store/interdispo/account/addresses/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  )
}
