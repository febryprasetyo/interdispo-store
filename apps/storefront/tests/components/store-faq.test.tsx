import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { StoreFaq } from "@/components/location/StoreFaq"

const data = {
  heading: "Pertanyaan Umum",
  items: [
    { id: "a", question: "Bagaimana cara order?", answer: "Pesan lewat website." },
    { id: "b", question: "Apakah bisa diambil di gudang?", answer: "Tidak, semua pesanan dikirim." },
  ],
}

describe("StoreFaq", () => {
  it("renders each question as details/summary with FAQPage JSON-LD", () => {
    const { container } = render(<StoreFaq data={data} />)
    expect(container.querySelectorAll("details")).toHaveLength(2)
    expect(container.querySelector("summary")?.textContent).toContain("Bagaimana cara order?")
    const ld = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!)
    expect(ld["@type"]).toBe("FAQPage")
    expect(ld.mainEntity).toHaveLength(2)
    expect(ld.mainEntity[0]["@type"]).toBe("Question")
  })

  it("renders nothing for empty items", () => {
    const { container } = render(<StoreFaq data={{ heading: "Pertanyaan Umum", items: [] }} />)
    expect(container.innerHTML).toBe("")
  })

  it("renders nothing when faqSection is missing (older backend)", () => {
    const { container } = render(<StoreFaq data={undefined} />)
    expect(container.innerHTML).toBe("")
  })
})
