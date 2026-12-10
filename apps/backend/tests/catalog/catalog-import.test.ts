import * as fs from "fs"
import * as os from "os"
import * as path from "path"

const query = jest.fn()
jest.mock("../../src/lib/db", () => ({ getPgPool: () => ({ query }) }))

import { loadManifest } from "../../src/lib/catalog-import/manifest"
import { upsertPermits } from "../../src/lib/catalog-import/permits"
import type { ImportManifest, ImportProduct } from "../../src/lib/catalog-import/types"

function product(overrides: Partial<ImportProduct> = {}): ImportProduct {
  return {
    title: "Masker Medis 3 Ply",
    handle: "masker-medis-3-ply",
    sku: "MSK-3P",
    price: 45000,
    weight: 300,
    dimensions: { length: 20, width: 10, height: 8 },
    category: "apd-proteksi",
    short_name: "Masker 3 Ply",
    description: "Masker medis sekali pakai.",
    images: ["masker.jpg"],
    stock: 25,
    metadata: {
      brand: "INTERDISPO",
      nie_akd_akl: "AKD 20903120001",
      kemasan_unit: "Box isi 50 pcs",
      sterilitas: "Non-Steril",
      material: "Non-woven",
    },
    specs: [],
    ...overrides,
  }
}

function manifest(products: ImportProduct[]): ImportManifest {
  return {
    categories: [{ handle: "apd-proteksi", name: "APD", rank: 1, accent_color: "#09ACE2", icon_name: "ShieldCheck" }],
    permits: [{ nomor_izin: "AKD 20903120001", jenis: "AKD", nama_produk: "Masker Medis" }],
    products,
  }
}

describe("loadManifest", () => {
  let dir: string

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "catalog-import-"))
    fs.mkdirSync(path.join(dir, "images"))
    fs.writeFileSync(path.join(dir, "images", "masker.jpg"), "")
  })
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

  const write = (m: unknown) => fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(m))

  it("returns a manifest whose references all resolve", () => {
    write(manifest([product()]))
    expect(loadManifest(dir).products).toHaveLength(1)
  })

  it("lists every broken reference in one error", () => {
    const m = manifest([
      product(),
      product({
        handle: "masker-medis-3-ply",
        sku: "MSK-3P",
        category: "tidak-ada",
        price: 0,
        weight: 0,
        stock: -1,
        images: [],
      }),
      product({ handle: "Bad Handle", sku: "X-2", images: ["hilang.jpg"], metadata: { ...product().metadata, nie_akd_akl: "AKL 1" } }),
    ])
    m.permits.push({ nomor_izin: "AKL 123", jenis: "AKD", nama_produk: "Salah" })
    write(m)

    let message = ""
    try {
      loadManifest(dir)
    } catch (err) {
      message = (err as Error).message
    }
    for (const expected of [
      'izin edar tidak valid: "AKL 123"',
      "jenis AKD tidak cocok dengan AKL 123",
      "handle ganda: masker-medis-3-ply",
      "SKU ganda: MSK-3P",
      'kategori "tidak-ada" tidak ada di manifest',
      "harga tidak valid",
      "berat tidak valid",
      "stok tidak valid",
      "tidak ada foto",
      "Bad Handle: handle tidak valid",
      "izin edar AKL 1 tidak ada di daftar permits",
      "foto tidak ditemukan hilang.jpg",
    ]) {
      expect(message).toContain(expected)
    }
  })
})

describe("upsertPermits", () => {
  const permits = [
    { nomor_izin: "AKD 20903120001", jenis: "AKD" as const, nama_produk: "Masker Medis" },
    { nomor_izin: "AKL 20805620390", jenis: "AKL" as const, nama_produk: "Kateter" },
  ]

  beforeEach(() => query.mockReset())

  it("only logs new permits in dry-run mode", async () => {
    query.mockResolvedValueOnce({ rows: [{ nomor_izin: "AKD 20903120001" }] })
    const log = jest.fn()
    await upsertPermits(permits, false, log)
    expect(query).toHaveBeenCalledTimes(1)
    expect(log).toHaveBeenCalledWith("izin-edar", "AKD 20903120001: sudah ada")
    expect(log).toHaveBeenCalledWith("izin-edar", "AKL 20805620390: BARU (Kateter)")
  })

  it("inserts only missing permits when applying", async () => {
    query.mockResolvedValueOnce({ rows: [{ nomor_izin: "AKD 20903120001" }] }).mockResolvedValue({ rows: [] })
    await upsertPermits(permits, true, jest.fn())
    expect(query).toHaveBeenCalledTimes(2)
    const [, params] = query.mock.calls[1]
    expect(params[0]).toMatch(/^akd_[0-9a-f]{12}$/)
    expect(params.slice(1)).toEqual(["AKL 20805620390", "AKL", "Kateter"])
  })
})
