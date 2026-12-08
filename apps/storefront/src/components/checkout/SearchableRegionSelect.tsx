"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronDown, Loader2 } from "lucide-react"

export interface RegionOption {
  value: string
  label: string
}

export interface SearchableRegionSelectProps {
  id: string
  label: string
  required?: boolean
  value: string
  options: RegionOption[]
  disabled?: boolean
  loading?: boolean
  placeholder: string
  emptyText?: string
  mono?: boolean
  onSelect: (value: string) => void
}

/**
 * Reusable searchable combobox for cascading Indonesian region levels
 * (Provinsi, Kota/Kabupaten, Kecamatan, Kode Pos).
 */
export function SearchableRegionSelect({
  id,
  label,
  required = true,
  value,
  options,
  disabled = false,
  loading = false,
  placeholder,
  emptyText = "Tidak ditemukan.",
  mono = false,
  onSelect,
}: SearchableRegionSelectProps) {
  const [query, setQuery] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedLabel = useMemo(() => {
    const found = options.find((opt) => opt.value === value)
    return found?.label ?? value
  }, [options, value])

  useEffect(() => {
    setQuery(selectedLabel)
  }, [selectedLabel])

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
        setQuery(selectedLabel)
      }
    }
    document.addEventListener("mousedown", handleOutside)
    return () => document.removeEventListener("mousedown", handleOutside)
  }, [selectedLabel])

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || q === selectedLabel.toLowerCase()) return options
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q)
    )
  }, [options, query, selectedLabel])

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
      >
        <span>
          {label} {required && <span className="text-[#DD0E1A]">*</span>}
        </span>
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#014EA2]" />}
      </label>

      <div className="relative">
        <input
          id={id}
          type="text"
          disabled={disabled}
          value={query}
          onFocus={() => {
            if (!disabled) {
              setIsOpen(true)
              setQuery("")
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen && !disabled}
          aria-controls={`${id}-options`}
          className={`min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-3 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#014EA2] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
            mono ? "font-mono" : ""
          }`}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            if (disabled) return
            setIsOpen((prev) => {
              const next = !prev
              if (next) setQuery("")
              else setQuery(selectedLabel)
              return next
            })
          }}
          aria-label={`Tampilkan pilihan ${label}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 disabled:opacity-40"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {isOpen && !disabled && (
        <div id={`${id}-options`} className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {loading && filteredOptions.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-slate-500">Memuat data...</p>
          ) : filteredOptions.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-slate-500">{emptyText}</p>
          ) : (
            filteredOptions.map((opt) => {
              const active = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onSelect(opt.value)
                    setQuery(opt.label)
                    setIsOpen(false)
                  }}
                  className={`flex min-h-[40px] w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors ${
                    mono ? "font-mono" : ""
                  } ${
                    active
                      ? "bg-[#EEF5FC] font-bold text-[#014EA2]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
