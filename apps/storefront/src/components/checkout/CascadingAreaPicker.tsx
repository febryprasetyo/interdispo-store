"use client"

import { useEffect, useMemo, useState } from "react"
import type { BiteshipAreaOption } from "@/lib/api/types"
import { fetchRegionsApi, fetchShippingAreasApi } from "./checkout-api"
import { SearchableRegionSelect } from "./SearchableRegionSelect"

export interface CascadingAreaPickerProps {
  selectedArea: BiteshipAreaOption | null
  onSelectArea: (area: BiteshipAreaOption | null) => void
}

function stripRegionPrefix(value: string): string {
  return value.replace(/^(kota|kab\.|kabupaten)\s+/i, "").trim()
}

function normalizeText(value: string): string {
  return stripRegionPrefix(value).toLowerCase()
}

function deduplicateByPostalCode(areas: BiteshipAreaOption[]): BiteshipAreaOption[] {
  const seen = new Map<string, BiteshipAreaOption>()
  for (const area of areas) {
    const code = (area.postalCode || "").trim()
    if (!code || seen.has(code)) continue
    seen.set(code, area)
  }
  return Array.from(seen.values()).sort((a, b) =>
    a.postalCode.localeCompare(b.postalCode)
  )
}

/**
 * Pemilihan wilayah bertingkat 4 tahap menggunakan data wilayah Indonesia lengkap
 * (34 Provinsi -> 514 Kota/Kabupaten -> 7.215 Kecamatan) dan resolve kode pos ke Biteship.
 */
export function CascadingAreaPicker({
  selectedArea,
  onSelectArea,
}: CascadingAreaPickerProps) {
  const [provinces, setProvinces] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [districts, setDistricts] = useState<string[]>([])
  const [postalAreas, setPostalAreas] = useState<BiteshipAreaOption[]>([])

  const [selectedProvince, setSelectedProvince] = useState("")
  const [selectedCity, setSelectedCity] = useState("")
  const [selectedDistrict, setSelectedDistrict] = useState("")

  const [loadingProvinces, setLoadingProvinces] = useState(false)
  const [loadingCities, setLoadingCities] = useState(false)
  const [loadingDistricts, setLoadingDistricts] = useState(false)
  const [loadingPostal, setLoadingPostal] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoadingProvinces(true)
    fetchRegionsApi()
      .then((res) => {
        if (!cancelled && Array.isArray(res?.provinces)) {
          setProvinces(res.provinces)
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingProvinces(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Sinkronkan jika selectedArea sudah terisi dari buku alamat akun.
  useEffect(() => {
    if (!selectedArea || selectedDistrict) return
    if (selectedArea.province) setSelectedProvince(selectedArea.province)
    if (selectedArea.city) setSelectedCity(selectedArea.city)
    if (selectedArea.district) setSelectedDistrict(selectedArea.district)
    setPostalAreas((prev) => deduplicateByPostalCode([...prev, selectedArea]))
  }, [selectedArea, selectedDistrict])

  const handleProvinceSelect = async (province: string) => {
    setSelectedProvince(province)
    setSelectedCity("")
    setSelectedDistrict("")
    setCities([])
    setDistricts([])
    setPostalAreas([])
    onSelectArea(null)

    setLoadingCities(true)
    try {
      const res = await fetchRegionsApi({ province })
      setCities(Array.isArray(res?.cities) ? res.cities : [])
    } finally {
      setLoadingCities(false)
    }
  }

  const handleCitySelect = async (city: string) => {
    setSelectedCity(city)
    setSelectedDistrict("")
    setDistricts([])
    setPostalAreas([])
    onSelectArea(null)

    setLoadingDistricts(true)
    try {
      const res = await fetchRegionsApi({ province: selectedProvince, city })
      setDistricts(Array.isArray(res?.districts) ? res.districts : [])
    } finally {
      setLoadingDistricts(false)
    }
  }

  const handleDistrictSelect = async (district: string) => {
    setSelectedDistrict(district)
    setPostalAreas([])
    onSelectArea(null)
    setLoadingPostal(true)
    try {
      const cleanCity = stripRegionPrefix(selectedCity)
      const res = await fetchShippingAreasApi(`${district} ${cleanCity}`)
      const list = Array.isArray(res?.areas) ? res.areas : []
      const normDist = normalizeText(district)
      const normCity = normalizeText(selectedCity)

      const exactMatches = list.filter(
        (a) =>
          normalizeText(a.district).includes(normDist) &&
          normalizeText(a.city).includes(normCity)
      )
      const unique = deduplicateByPostalCode(
        exactMatches.length > 0 ? exactMatches : list
      )
      setPostalAreas(unique)
      if (unique.length > 0) {
        onSelectArea(unique[0])
      }
    } finally {
      setLoadingPostal(false)
    }
  }

  const handlePostalSelect = (postalCode: string) => {
    const found = postalAreas.find((a) => a.postalCode === postalCode)
    if (found) onSelectArea(found)
  }

  const provinceOptions = useMemo(
    () => provinces.map((p) => ({ value: p, label: p })),
    [provinces]
  )
  const cityOptions = useMemo(
    () => cities.map((c) => ({ value: c, label: c })),
    [cities]
  )
  const districtOptions = useMemo(
    () => districts.map((d) => ({ value: d, label: d })),
    [districts]
  )
  const postalOptions = useMemo(
    () =>
      postalAreas.map((a) => ({
        value: a.postalCode,
        label: a.postalCode,
      })),
    [postalAreas]
  )

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <SearchableRegionSelect
        id="checkout-province"
        label="1. Provinsi"
        value={selectedProvince}
        options={provinceOptions}
        loading={loadingProvinces}
        placeholder="Pilih atau cari provinsi..."
        onSelect={(val) => void handleProvinceSelect(val)}
      />

      <SearchableRegionSelect
        id="checkout-city"
        label="2. Kota / Kabupaten"
        value={selectedCity}
        options={cityOptions}
        disabled={!selectedProvince}
        loading={loadingCities}
        placeholder={
          selectedProvince
            ? "Pilih atau cari kota/kabupaten..."
            : "Pilih provinsi dahulu"
        }
        onSelect={(val) => void handleCitySelect(val)}
      />

      <SearchableRegionSelect
        id="checkout-district"
        label="3. Kecamatan"
        value={selectedDistrict}
        options={districtOptions}
        disabled={!selectedCity}
        loading={loadingDistricts}
        placeholder={
          selectedCity ? "Pilih atau cari kecamatan..." : "Pilih kota dahulu"
        }
        onSelect={(val) => void handleDistrictSelect(val)}
      />

      <SearchableRegionSelect
        id="checkout-area-postal"
        label="4. Kode Pos Tujuan"
        value={selectedArea?.postalCode ?? ""}
        options={postalOptions}
        disabled={!selectedDistrict}
        loading={loadingPostal}
        mono
        placeholder={
          selectedDistrict ? "Pilih kode pos..." : "Pilih kecamatan dahulu"
        }
        emptyText="Kode pos untuk kecamatan ini belum tersedia. Coba pilih ulang atau hubungi CS kami."
        onSelect={handlePostalSelect}
      />
    </div>
  )
}
