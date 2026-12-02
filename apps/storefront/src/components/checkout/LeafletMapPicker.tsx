"use client"

import { useEffect, useRef, useState } from "react"
import { Loader2, LocateFixed, MapPin, Search, X } from "lucide-react"

interface LeafletMapPickerProps {
  lat: number
  lng: number
  areaLabel?: string
  onChange: (lat: number, lng: number) => void
}

interface LeafletGlobal {
  map: (el: HTMLElement, opts?: Record<string, unknown>) => LeafletMapInstance
  tileLayer: (
    url: string,
    opts?: Record<string, unknown>
  ) => { addTo: (m: LeafletMapInstance) => void }
}

interface LeafletMapInstance {
  setView: (coords: [number, number], zoom: number) => void
  getCenter: () => { lat: number; lng: number }
  on: (event: string, fn: () => void) => void
  remove: () => void
  invalidateSize: () => void
}

interface NominatimAddress {
  road?: string
  pedestrian?: string
  neighbourhood?: string
  suburb?: string
  village?: string
  city_district?: string
  city?: string
  town?: string
  county?: string
  state?: string
}

let leafletPromise: Promise<LeafletGlobal> | null = null

function loadLeaflet(): Promise<LeafletGlobal> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("SSR"))
  }
  const win = window as unknown as { L?: LeafletGlobal }
  if (win.L) return Promise.resolve(win.L)
  if (leafletPromise) return leafletPromise

  leafletPromise = new Promise((resolve, reject) => {
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link")
      link.id = "leaflet-css"
      link.rel = "stylesheet"
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      document.head.appendChild(link)
    }

    const script = document.createElement("script")
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
    script.async = true
    script.onload = () => {
      if (win.L) resolve(win.L)
      else reject(new Error("Leaflet gagal dimuat"))
    }
    script.onerror = () => reject(new Error("Gagal memuat Leaflet"))
    document.body.appendChild(script)
  })
  return leafletPromise
}

/**
 * Tokopedia-style OpenStreetMap (Leaflet) picker with center-fixed pin,
 * floating GPS & address search buttons, and live reverse-geocoded address card.
 */
export function LeafletMapPicker({
  lat,
  lng,
  areaLabel,
  onChange,
}: LeafletMapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMapInstance | null>(null)
  const skipNextMoveRef = useRef(false)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const [isLoadingMap, setIsLoadingMap] = useState(true)
  const [isLocating, setIsLocating] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [showSearchBar, setShowSearchBar] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [gpsError, setGpsError] = useState<string | null>(null)
  const [placeTitle, setPlaceTitle] = useState("Memuat nama lokasi...")
  const [placeSubtitle, setPlaceSubtitle] = useState(areaLabel ?? "Indonesia")

  useEffect(() => {
    let cancelled = false
    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current) return
        const map = L.map(containerRef.current, { zoomControl: true })
        skipNextMoveRef.current = true
        map.setView([lat, lng], 16)

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
          maxZoom: 19,
        }).addTo(map)

        map.on("moveend", () => {
          if (skipNextMoveRef.current) {
            skipNextMoveRef.current = false
            return
          }
          const center = map.getCenter()
          onChangeRef.current(
            Number(center.lat.toFixed(6)),
            Number(center.lng.toFixed(6))
          )
        })

        mapRef.current = map
        setIsLoadingMap(false)
        window.setTimeout(() => map.invalidateSize(), 150)
      })
      .catch(() => {
        if (!cancelled) setIsLoadingMap(false)
      })

    return () => {
      cancelled = true
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Center map on areaLabel on first open when using fallback coordinates.
  useEffect(() => {
    if (!areaLabel) return
    const isDefault =
      Math.abs(lat - -6.2425) < 0.001 && Math.abs(lng - 106.7978) < 0.001
    if (!isDefault) return

    let cancelled = false
    fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        `${areaLabel}, Indonesia`
      )}`
    )
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Array<{ lat?: string; lon?: string }>) => {
        if (cancelled || !Array.isArray(rows) || rows.length === 0) return
        const nextLat = Number(rows[0].lat)
        const nextLng = Number(rows[0].lon)
        if (Number.isFinite(nextLat) && Number.isFinite(nextLng)) {
          const roundedLat = Number(nextLat.toFixed(6))
          const roundedLng = Number(nextLng.toFixed(6))
          if (mapRef.current) {
            skipNextMoveRef.current = true
            mapRef.current.setView([roundedLat, roundedLng], 16)
          }
          onChangeRef.current(roundedLat, roundedLng)
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaLabel])

  // Reverse geocode current center coordinates (debounced).
  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            data: {
              display_name?: string
              address?: NominatimAddress
            } | null
          ) => {
            if (cancelled || !data) return
            const addr = data.address ?? {}
            const road =
              addr.road ||
              addr.pedestrian ||
              addr.neighbourhood ||
              addr.village ||
              data.display_name?.split(",")[0] ||
              "Titik Lokasi Terpilih"
            const subParts = [
              addr.suburb || addr.city_district,
              addr.city || addr.town || addr.county,
              addr.state,
            ].filter(Boolean)
            setPlaceTitle(road)
            setPlaceSubtitle(
              subParts.length > 0 ? subParts.join(", ") : areaLabel ?? "Indonesia"
            )
          }
        )
        .catch(() => {
          if (!cancelled) {
            setPlaceTitle("Titik Lokasi Terpilih")
            setPlaceSubtitle(areaLabel ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`)
          }
        })
    }, 350)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [lat, lng, areaLabel])

  const moveMapTo = (nextLat: number, nextLng: number) => {
    const rLat = Number(nextLat.toFixed(6))
    const rLng = Number(nextLng.toFixed(6))
    if (mapRef.current) {
      skipNextMoveRef.current = true
      mapRef.current.setView([rLat, rLng], 17)
    }
    onChangeRef.current(rLat, rLng)
  }

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsError("Browser tidak mendukung GPS.")
      return
    }
    setGpsError(null)
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        moveMapTo(pos.coords.latitude, pos.coords.longitude)
        setIsLocating(false)
      },
      () => {
        setGpsError("Izin lokasi ditolak atau GPS tidak aktif.")
        setIsLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const handleSearchAddress = async () => {
    const q = searchQuery.trim()
    if (!q) return
    setIsSearching(true)
    setGpsError(null)
    try {
      const fullQuery = areaLabel ? `${q}, ${areaLabel}, Indonesia` : `${q}, Indonesia`
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          fullQuery
        )}`
      )
      const rows = (await res.json()) as Array<{ lat?: string; lon?: string }>
      if (Array.isArray(rows) && rows.length > 0) {
        const nextLat = Number(rows[0].lat)
        const nextLng = Number(rows[0].lon)
        if (Number.isFinite(nextLat) && Number.isFinite(nextLng)) {
          moveMapTo(nextLat, nextLng)
          setShowSearchBar(false)
          return
        }
      }
      setGpsError("Alamat tidak ditemukan di peta. Coba kata kunci lebih umum.")
    } catch {
      setGpsError("Gagal mencari alamat di peta.")
    } finally {
      setIsSearching(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="relative h-64 w-full bg-slate-100">
        {isLoadingMap && (
          <div className="absolute inset-0 z-[500] flex items-center justify-center bg-slate-100 text-xs text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#048987]" />
            Memuat peta interaktif...
          </div>
        )}

        <div ref={containerRef} className="h-full w-full" />

        {/* Center-fixed pin */}
        <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center">
          <div className="-translate-y-4 flex flex-col items-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#048987] text-white shadow-lg ring-4 ring-white/90">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="mt-0.5 h-2 w-2 rounded-full bg-slate-900/35 blur-[1px]" />
          </div>
        </div>

        {/* Search overlay */}
        {showSearchBar && (
          <div className="absolute inset-x-3 top-3 z-[460] flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
            <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  void handleSearchAddress()
                }
              }}
              placeholder="Cari nama jalan, klinik, gedung..."
              className="w-full bg-transparent px-1 py-1 text-xs text-slate-900 focus:outline-none"
            />
            <button
              type="button"
              disabled={isSearching}
              onClick={() => void handleSearchAddress()}
              className="rounded-lg bg-[#048987] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#03706e] disabled:opacity-60"
            >
              {isSearching ? "..." : "Cari"}
            </button>
            <button
              type="button"
              onClick={() => setShowSearchBar(false)}
              aria-label="Tutup pencarian"
              className="p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Floating action buttons at bottom-left */}
        <div className="absolute bottom-3 left-3 z-[460] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={isLocating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-md hover:bg-slate-50 disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#048987]" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5 text-[#048987]" />
            )}
            Gunakan Lokasi Saat Ini
          </button>

          <button
            type="button"
            onClick={() => setShowSearchBar((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-md hover:bg-slate-50"
          >
            <Search className="h-3.5 w-3.5 text-slate-600" />
            Cari Ulang Alamat
          </button>
        </div>
      </div>

      {/* Reverse-geocoded location summary card */}
      <div className="border-t border-slate-100 px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-[#01244D]">{placeTitle}</p>
            <p className="text-xs text-slate-500">{placeSubtitle}</p>
          </div>
          <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-500">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
        </div>
        {gpsError && (
          <p className="mt-1.5 text-[11px] font-medium text-[#DD0E1A]">
            {gpsError}
          </p>
        )}
      </div>
    </div>
  )
}
