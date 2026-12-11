const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({ query: mockQuery }),
}))

import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { gzipSync } from "node:zlib"
import {
  importAreaDirectory,
  resolveAreaDatasetPath,
  zoneForRegionCode,
} from "../../src/lib/providers/biteship/area-directory-import"
import {
  getShippingAreaById,
  listAreaCities,
  listAreaDistricts,
  listAreaProvinces,
  listAreaVillages,
  queryLocalShippingAreas,
} from "../../src/lib/providers/biteship/area-directory"
import { GET as regionsGet } from "../../src/api/store/interdispo/regions/route"

const HEADER = "code\tprovince\tcity\tdistrict\tvillage\tpostal_code\tlatitude\tlongitude"

function writeDataset(rows: string[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "area-dir-"))
  const file = path.join(dir, "wilayah-kodepos.tsv.gz")
  fs.writeFileSync(file, gzipSync(Buffer.from(`${HEADER}\n${rows.join("\n")}\n`)))
  return file
}

function datasetRows(n: number): string[] {
  const rows: string[] = []
  for (let i = 0; i < n; i++) {
    const code = `3175${String(i).padStart(6, "0")}`
    rows.push(`${code}\tDKI Jakarta\tKota Jakarta Timur\tCakung\tDesa ${i}\t13910\t-6.1\t106.9`)
  }
  rows.push("bad-row\tX\tY\tZ\tW\t123\t\t")
  return rows
}

const dbArea = {
  id: "idw_3175061007",
  label: "Cakung Barat, Cakung, Kota Jakarta Timur, DKI Jakarta 13910",
  city: "Kota Jakarta Timur",
  district: "Cakung",
  province: "DKI Jakarta",
  village: "Cakung Barat",
  postal_code: "13910",
  zone_multiplier: "1.00",
  instant_available: true,
  latitude: "-6.177421",
  longitude: null,
}

function mockDirectoryDb(rows: unknown[] = [dbArea]) {
  mockQuery.mockReset()
  mockQuery.mockImplementation(async (sql: string) => {
    if (sql.includes("village IS NOT NULL LIMIT 1")) return { rows: [{ x: 1 }] }
    if (sql.includes("SELECT DISTINCT")) return { rows: [{ value: "A" }, { value: "B" }] }
    if (sql.includes("FROM interdispo_shipping_areas")) return { rows }
    return { rows: [] }
  })
}

describe("zoneForRegionCode", () => {
  test.each([
    ["3175061001", 1.0, true],
    ["3275011004", 1.1, true],
    ["3271011001", 1.15, true],
    ["3101011001", 1.3, false],
    ["3301011001", 1.3, false],
    ["1271011001", 1.6, false],
    ["5171011001", 1.6, false],
    ["6471011001", 1.8, false],
    ["7371011001", 1.9, false],
    ["8171011001", 2.2, false],
    ["9171011001", 2.5, false],
  ])("%s -> zone %s instant %s", (code, zone, instant) => {
    expect(zoneForRegionCode(code)).toEqual({ zone, instant })
  })
})

describe("importAreaDirectory", () => {
  const log = jest.fn()

  test("imports in batches, deactivates legacy rows and records the version", async () => {
    const file = writeDataset(datasetRows(50_001))
    const client = { query: jest.fn().mockResolvedValue({ rows: [] }) }
    const result = await importAreaDirectory(client, file, log)

    expect(result.imported).toBe(true)
    expect(result.rows).toBe(50_001)
    const sqls = client.query.mock.calls.map((c) => String(c[0]))
    expect(sqls).toContain("BEGIN")
    expect(sqls).toContain("COMMIT")
    expect(sqls.filter((s) => s.includes("INSERT INTO interdispo_shipping_areas"))).toHaveLength(26)
    expect(sqls.some((s) => s.includes("SET is_active = FALSE"))).toBe(true)
    const firstBatch = client.query.mock.calls.find((c) =>
      String(c[0]).includes("INSERT INTO interdispo_shipping_areas")
    )![1] as unknown[][]
    expect(firstBatch[0][0]).toBe("idw_3175000000")
    expect(firstBatch[1][0]).toBe("Desa 0, Cakung, Kota Jakarta Timur, DKI Jakarta 13910")
    expect(firstBatch[10][0]).toBe(true)
  })

  test("skips when the stored version matches", async () => {
    const file = writeDataset(datasetRows(10))
    const probe = { query: jest.fn().mockResolvedValue({ rows: [] }) }
    await expect(importAreaDirectory(probe, file, log)).rejects.toThrow(/tidak lengkap/)
    const { createHash } = await import("node:crypto")
    const version = createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 16)
    const client = { query: jest.fn().mockResolvedValue({ rows: [{ version }] }) }
    const result = await importAreaDirectory(client, file, log)
    expect(result).toEqual({ imported: false, rows: 0, version })
    expect(client.query).toHaveBeenCalledTimes(1)
  })

  test("rolls back when an insert fails", async () => {
    const file = writeDataset(datasetRows(50_000))
    const client = {
      query: jest.fn(async (sql: string) => {
        if (sql.includes("INSERT INTO interdispo_shipping_areas")) throw new Error("boom")
        return { rows: [] }
      }),
    }
    await expect(importAreaDirectory(client, file, log)).rejects.toThrow("boom")
    expect(client.query.mock.calls.map((c) => c[0])).toContain("ROLLBACK")
  })

  test("resolveAreaDatasetPath finds the bundled dataset or returns null", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "area-root-"))
    fs.mkdirSync(path.join(root, "data"))
    fs.writeFileSync(path.join(root, "data", "wilayah-kodepos.tsv.gz"), gzipSync(Buffer.from(HEADER)))
    expect(resolveAreaDatasetPath(path.join(root, "migrations"))).toBe(
      path.join(root, "data", "wilayah-kodepos.tsv.gz")
    )
    const cwd = process.cwd()
    process.chdir(os.tmpdir())
    try {
      expect(resolveAreaDatasetPath("/nonexistent/migrations")).toBeNull()
    } finally {
      process.chdir(cwd)
    }
  })
})

describe("area directory queries", () => {
  test("search ranks by token match and maps coordinates", async () => {
    mockDirectoryDb()
    const areas = await queryLocalShippingAreas("Cakung  barat_%")
    expect(areas[0]).toMatchObject({
      id: "idw_3175061007",
      village: "Cakung Barat",
      postalCode: "13910",
      latitude: -6.177421,
      longitude: undefined,
    })
    const [sql, params] = mockQuery.mock.calls.at(-1)!
    expect(sql).toContain("LOWER(label) LIKE $1 AND LOWER(label) LIKE $2")
    expect(params).toEqual(["%cakung%", "%barat\\_\\%%", "cakung barat_%", "cakung%", 15])
  })

  test("empty search returns default list", async () => {
    mockDirectoryDb()
    await queryLocalShippingAreas("   ", 5)
    expect(mockQuery.mock.calls.at(-1)![1]).toEqual([5])
  })

  test("getShippingAreaById falls back to sample seeds", async () => {
    mockDirectoryDb([])
    await expect(getShippingAreaById("area_jkt_cakung")).resolves.toMatchObject({
      id: "area_jkt_cakung",
      postalCode: "13920",
    })
    await expect(getShippingAreaById("missing")).resolves.toBeNull()
    mockDirectoryDb()
    await expect(getShippingAreaById("idw_3175061007")).resolves.toMatchObject({ village: "Cakung Barat" })
  })

  test("hierarchy helpers", async () => {
    mockDirectoryDb()
    await expect(listAreaProvinces()).resolves.toEqual(["A", "B"])
    await expect(listAreaCities("DKI Jakarta")).resolves.toEqual(["A", "B"])
    await expect(listAreaDistricts("DKI Jakarta", "Kota Jakarta Timur")).resolves.toEqual(["A", "B"])
    const villages = await listAreaVillages("DKI Jakarta", "Kota Jakarta Timur", "Cakung")
    expect(villages[0].id).toBe("idw_3175061007")
  })
})

describe("GET /store/interdispo/regions", () => {
  function makeRes() {
    const res = {
      statusCode: 0,
      body: undefined as unknown,
      setHeader: jest.fn(),
      status(code: number) {
        res.statusCode = code
        return res
      },
      json(payload: unknown) {
        res.body = payload
        return res
      },
    }
    return res
  }

  test.each([
    [{}, "provinces"],
    [{ province: "DKI Jakarta" }, "cities"],
    [{ province: "DKI Jakarta", city: "Kota Jakarta Timur" }, "districts"],
    [{ province: "DKI Jakarta", city: "Kota Jakarta Timur", district: "Cakung" }, "areas"],
  ])("query %j returns %s", async (query, key) => {
    mockDirectoryDb()
    const res = makeRes()
    await regionsGet({ query } as never, res as never)
    expect(res.statusCode).toBe(200)
    expect(Object.keys(res.body as object)).toEqual([key])
  })

  test("returns 500 when the database fails", async () => {
    mockQuery.mockReset()
    mockQuery.mockRejectedValue(new Error("db down"))
    const spy = jest.spyOn(console, "error").mockImplementation(() => undefined)
    const res = makeRes()
    await regionsGet({ query: {} } as never, res as never)
    expect(res.statusCode).toBe(500)
    spy.mockRestore()
  })
})
