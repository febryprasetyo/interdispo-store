import { describe, expect, it } from "vitest"
import { canOptimizeImage } from "@/lib/media/image-optimization"

describe("canOptimizeImage", () => {
  it("allows production media and interdispo HTTPS hosts", () => {
    expect(canOptimizeImage("https://api.interdispo.co.id/media/1-01M9FMY439FV6MDY6SAWDYW4ST.png")).toBe(true)
    expect(canOptimizeImage("https://www.interdispo.co.id/images/banner.jpg")).toBe(true)
    expect(canOptimizeImage("https://cdn.interdispo.id/media/item.webp")).toBe(true)
  })

  it("allows relative raster paths and local dev hosts", () => {
    expect(canOptimizeImage("/images/hero.jpg")).toBe(true)
    expect(canOptimizeImage("http://localhost:3902/media/photo.png")).toBe(true)
    expect(canOptimizeImage("http://127.0.0.1:9000/static/photo.png")).toBe(true)
  })

  it("rejects SVGs, data/blob URIs, empty values, and unknown external or LAN hosts", () => {
    expect(canOptimizeImage("")).toBe(false)
    expect(canOptimizeImage(null)).toBe(false)
    expect(canOptimizeImage("data:image/png;base64,iVBOR")).toBe(false)
    expect(canOptimizeImage("blob:https://www.interdispo.co.id/123")).toBe(false)
    expect(canOptimizeImage("/icons/logo.svg")).toBe(false)
    expect(canOptimizeImage("https://api.interdispo.co.id/media/logo.svg?v=1")).toBe(false)
    expect(canOptimizeImage("http://192.168.10.23:3902/media/foo.png")).toBe(false)
    expect(canOptimizeImage("https://evil.example.com/foo.png")).toBe(false)
  })
})
