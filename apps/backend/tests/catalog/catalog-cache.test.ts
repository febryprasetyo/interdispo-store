import { catalogCacheTtlMs, createCachedLoader, DEFAULT_CATALOG_CACHE_TTL_MS } from "../../src/lib/cms/catalog-cache"

function deferred<T>() {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

describe("catalog cache", () => {
  it("serves one query to concurrent callers and reuses it within the TTL", async () => {
    let clock = 0
    const load = jest.fn(async () => ["p1"])
    const cache = createCachedLoader(load, () => 1000, () => clock)

    const results = await Promise.all([cache.get(), cache.get(), cache.get()])
    expect(results).toEqual([["p1"], ["p1"], ["p1"]])
    expect(load).toHaveBeenCalledTimes(1)

    clock = 999
    await cache.get()
    expect(load).toHaveBeenCalledTimes(1)
    clock = 1000
    await cache.get()
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("does not cache a failed load", async () => {
    const load = jest.fn().mockRejectedValueOnce(new Error("db down")).mockResolvedValueOnce(["p1"])
    const cache = createCachedLoader(load, () => 1000, () => 0)
    await expect(cache.get()).rejects.toThrow("db down")
    await expect(cache.get()).resolves.toEqual(["p1"])
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("TTL 0 disables caching", async () => {
    const load = jest.fn(async () => 1)
    const cache = createCachedLoader(load, () => 0, () => 0)
    await cache.get()
    await cache.get()
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("invalidate drops the value and ignores a query that started before it", async () => {
    const first = deferred<string>()
    const load = jest.fn().mockReturnValueOnce(first.promise).mockResolvedValue("fresh")
    const cache = createCachedLoader(load, () => 1000, () => 0)

    const stale = cache.get()
    cache.invalidate()
    first.resolve("stale")
    await expect(stale).resolves.toBe("stale")
    await expect(cache.get()).resolves.toBe("fresh")
    await expect(cache.get()).resolves.toBe("fresh")
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("reads CATALOG_CACHE_TTL_MS with a safe default", () => {
    expect(catalogCacheTtlMs(undefined)).toBe(DEFAULT_CATALOG_CACHE_TTL_MS)
    expect(catalogCacheTtlMs("")).toBe(DEFAULT_CATALOG_CACHE_TTL_MS)
    expect(catalogCacheTtlMs("0")).toBe(0)
    expect(catalogCacheTtlMs("2500")).toBe(2500)
    expect(catalogCacheTtlMs("-5")).toBe(DEFAULT_CATALOG_CACHE_TTL_MS)
    expect(catalogCacheTtlMs("abc")).toBe(DEFAULT_CATALOG_CACHE_TTL_MS)
  })
})
