import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { JsonLd } from "@/components/seo/JsonLd"

describe("JsonLd", () => {
  it("renders nothing for null", () => {
    const { container } = render(<JsonLd data={null} />)
    expect(container.innerHTML).toBe("")
  })
  it("escapes < so markup cannot break out", () => {
    const { container } = render(<JsonLd data={{ name: "</script><b>x" }} />)
    const script = container.querySelector('script[type="application/ld+json"]')!
    expect(script.innerHTML).not.toContain("</script><b>")
    expect(script.innerHTML).toContain("\\u003c/script>")
    expect(JSON.parse(script.textContent!).name).toBe("</script><b>x")
  })
})
