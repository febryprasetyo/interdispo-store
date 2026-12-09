// @vitest-environment node
import { describe, expect, it } from "vitest"
import { NextRequest } from "next/server"
import { middleware } from "@/middleware"

describe("legacy catalog middleware", () => {
  it("308-redirects ?kategori= to the category path keeping other params", () => {
    const res = middleware(new NextRequest("http://localhost/katalog?kategori=masker&sort=newest"))
    expect(res.status).toBe(308)
    expect(res.headers.get("location")).toBe("http://localhost/katalog/masker?sort=newest")
  })

  it("passes through catalog URLs without a category", () => {
    const res = middleware(new NextRequest("http://localhost/katalog?q=masker"))
    expect(res.status).toBe(200)
    expect(res.headers.get("location")).toBeNull()
  })
})
