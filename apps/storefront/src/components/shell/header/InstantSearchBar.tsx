"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, CheckCircle2, Search, X } from "lucide-react"
import { storefrontApi } from "@/lib/api/client"
import type { Product } from "@/lib/api/types"
import { formatRupiah } from "@/lib/data/format"
import { ProductImage } from "@/components/product/ProductImage"
import { SearchResultsSkeleton } from "./SearchResultsSkeleton"

/**
 * Search bar with debounced product autocomplete dropdown.
 */
export function InstantSearchBar() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [searchResults, setSearchResults] = useState<Product[]>([])
  // Kueri terakhir yang hasilnya sudah diterima; selisih dengan kueri aktif = sedang mencari.
  const [resultsQuery, setResultsQuery] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Text typed before hydration lives only in the DOM; React would otherwise
  // reset the controlled input to "" and drop it. Adopt it once on mount.
  useEffect(() => {
    const input = inputRef.current
    if (input && input.value) {
      setQuery(input.value)
      setIsOpen(document.activeElement === input)
    }
  }, [])

  const trimmedQuery = query.trim()

  useEffect(() => {
    if (trimmedQuery.length < 2) {
      setSearchResults([])
      return
    }

    let ignore = false
    const timer = setTimeout(() => {
      storefrontApi
        .getProducts({ q: trimmedQuery, limit: 6 })
        .then(({ products }) => {
          if (!ignore) {
            setSearchResults(products)
            setResultsQuery(trimmedQuery)
          }
        })
        .catch(() => {
          if (!ignore) {
            setSearchResults([])
            setResultsQuery(trimmedQuery)
          }
        })
    }, 150)

    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [trimmedQuery])

  useEffect(() => {
    if (!isOpen) return

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsOpen(false)
    if (trimmedQuery.length > 0) {
      router.push(`/katalog?q=${encodeURIComponent(trimmedQuery)}`)
    } else {
      router.push("/katalog")
    }
  }

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <form
        onSubmit={handleSubmit}
        role="search"
        className="relative flex items-center bg-white md:bg-[#F6F9FC] border border-[#CBD5E1] rounded-lg pl-2.5 pr-1.5 py-0.5 md:pl-3.5 md:pr-1.5 md:py-1 focus-within:bg-white focus-within:border-[#014EA2] focus-within:ring-2 focus-within:ring-[#014EA2]/20 transition-colors"
      >
        <label htmlFor="storefront-search" className="sr-only">
          Cari masker 3-ply, spuit 3ml, kasa steril, infus set, underpad
        </label>
        <Search className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#64748B] shrink-0 mr-1.5 md:mr-2.5" aria-hidden="true" />
        <input
          ref={inputRef}
          id="storefront-search"
          type="search"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          placeholder="Cari produk medis..."
          autoComplete="off"
          className="w-full min-w-0 min-h-[34px] md:min-h-[36px] bg-transparent text-xs sm:text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />
        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery("")
              setIsOpen(false)
            }}
            aria-label="Hapus pencarian"
            className="p-1 md:p-1.5 text-slate-400 hover:text-slate-700 mr-0.5 md:mr-1"
          >
            <X className="w-3.5 h-3.5 md:w-4 md:h-4" />
          </button>
        )}
        <button
          type="submit"
          className="min-h-[32px] px-1.5 md:min-h-[36px] md:px-4 rounded-md bg-transparent md:bg-[#048987] md:hover:bg-[#014EA2] text-[#014EA2] md:text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
        >
          Cari
        </button>
      </form>

      {isOpen && trimmedQuery.length >= 2 && (
        <div
          role="listbox"
          aria-label="Hasil pencarian cepat"
          className="fixed left-3 right-3 top-[56px] md:absolute md:left-0 md:right-0 md:top-full md:mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50"
        >
          {resultsQuery !== trimmedQuery && searchResults.length === 0 ? (
            <SearchResultsSkeleton />
          ) : searchResults.length > 0 ? (
            <>
              <div className="px-3.5 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between text-xs text-slate-600">
                <span>
                  Hasil untuk <strong className="text-slate-900">&ldquo;{trimmedQuery}&rdquo;</strong>
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {searchResults.length} produk teratas
                </span>
              </div>
              <ul className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
                {searchResults.map((product) => (
                  <li key={product.id}>
                    <Link
                      href={`/produk/${product.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#EEF5FC]/60 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ProductImage
                          src={product.imageUrl}
                          alt={product.title}
                          className="w-10 h-10 rounded-md object-cover bg-slate-50 border border-[#E2E8F0] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {product.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            {product.metadata.nie_akd_akl && (
                              <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#EEF5FC] text-[#014EA2]">
                                {product.metadata.nie_akd_akl}
                              </span>
                            )}
                            <span className="text-xs text-slate-500">
                              {product.metadata.kemasan_unit}
                            </span>
                            {product.stock > 0 ? (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#15803D]">
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                Stok {product.stock}
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-[#DD0E1A]">
                                Habis
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-bold tabular-nums text-[#014EA2]">
                          {formatRupiah(product.price)}
                        </p>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <p className="font-mono text-[11px] tabular-nums text-slate-400 line-through">
                            {formatRupiah(product.originalPrice)}
                          </p>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={`/katalog?q=${encodeURIComponent(trimmedQuery)}`}
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#F8FAFC] hover:bg-[#EEF5FC] text-[#014EA2] text-xs font-bold border-t border-[#E2E8F0] transition-colors"
              >
                <span>Lihat semua hasil pencarian</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <div className="p-5 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Produk &ldquo;{trimmedQuery}&rdquo; tidak ditemukan
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Coba kata kunci lain seperti masker, spuit, kasa, kateter, atau nebulizer.
              </p>
              <Link
                href="/katalog"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center gap-1.5 mt-3 px-3.5 py-2 rounded-lg bg-[#014EA2] text-white text-xs font-semibold hover:bg-[#01244D] transition-colors"
              >
                Jelajahi Semua Produk Medis
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
