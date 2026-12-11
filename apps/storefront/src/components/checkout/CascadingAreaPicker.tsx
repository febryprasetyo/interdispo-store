"use client"

import { useEffect, useMemo, useState } from "react"
import type { BiteshipAreaOption } from "@/lib/api/types"
import { fetchRegionsApi } from "./checkout-api"
import { SearchableRegionSelect } from "./SearchableRegionSelect"

export interface CascadingAreaPickerProps {
  selectedArea: BiteshipAreaOption | null
  onSelectArea: (area: BiteshipAreaOption | null) => void
}

function villageLabel(area: BiteshipAreaOption): string {
  return `${area.village || area.district} — ${area.postalCode}`
}

/**
 * Pemilihan wilayah bertingkat 4 tahap dari direktori wilayah lokal (Kemendagri 2025):
 * 38 Provinsi -> 514 Kota/Kabupaten -> 7.285 Kecamatan -> 83.762 Kelurahan/Desa + kode pos.
 * Tidak memanggil Biteship Maps API.
 */
export function CascadingAreaPicker({
  selectedArea,
  onSelectArea,
}: CascadingAreaPickerProps) {
  const [provinces, setProvinces] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [districts, setDistricts] = useState<string[]>([])
  const [villageAreas, setVillageAreas] = useState<BiteshipAreaOption[]>([])

  const [selectedProvince, setSelectedProvince] = useState("")
  const [selectedCity, setSelectedCity] = useState("")
  const [selectedDistrict, setSelectedDistrict] = useState("")

  const [loadingProvinces, setLoadingProvinces] = useState(false)
  const [loadingCities, setLoadingCities] = useState(false)
  const [loadingDistricts, setLoadingDistricts] = useState(false)
  const [loadingVillages, setLoadingVillages] = useState(false)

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
    setVillageAreas((prev) =>
      prev.some((a) => a.id === selectedArea.id) ? prev : [...prev, selectedArea]
    )
  }, [selectedArea, selectedDistrict])

  const handleProvinceSelect = async (province: string) => {
    setSelectedProvince(province)
    setSelectedCity("")
    setSelectedDistrict("")
    setCities([])
    setDistricts([])
    setVillageAreas([])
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
    setVillageAreas([])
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
    setVillageAreas([])
    onSelectArea(null)
    setLoadingVillages(true)
    try {
      const res = await fetchRegionsApi({
        province: selectedProvince,
        city: selectedCity,
        district,
      })
      const list = Array.isArray(res?.areas) ? res.areas : []
      setVillageAreas(list)
      if (list.length === 1) onSelectArea(list[0])
    } finally {
      setLoadingVillages(false)
    }
  }

  const handleVillageSelect = (areaId: string) => {
    const found = villageAreas.find((a) => a.id === areaId)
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
  const villageOptions = useMemo(
    () => villageAreas.map((a) => ({ value: a.id, label: villageLabel(a) })),
    [villageAreas]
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
        label="4. Kelurahan / Desa (Kode Pos)"
        value={selectedArea?.id ?? ""}
        options={villageOptions}
        disabled={!selectedDistrict}
        loading={loadingVillages}
        placeholder={
          selectedDistrict
            ? "Pilih atau cari kelurahan/desa..."
            : "Pilih kecamatan dahulu"
        }
        emptyText="Kelurahan/desa untuk kecamatan ini belum tersedia. Coba pilih ulang atau hubungi CS kami."
        onSelect={handleVillageSelect}
      />
    </div>
  )
}
