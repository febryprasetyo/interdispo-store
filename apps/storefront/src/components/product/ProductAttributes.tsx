"use client"

import { useState } from "react"
import {
  ClipboardList,
  ShieldAlert,
  ThermometerSnowflake,
  Video,
} from "lucide-react"
import type { Product } from "@/lib/data/types"

interface ProductAttributesProps {
  product: Product
}

type TabKey = "specs" | "storage" | "warranty"

export function ProductAttributes({ product }: ProductAttributesProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("specs")

  const baseSpecRows: { label: string; value: string; mono?: boolean }[] = [
    {
      label: "Nomor Izin Edar (Kemenkes RI)",
      value: product.metadata.nie_akd_akl ?? "Terdaftar Kemenkes RI",
      mono: true,
    },
    {
      label: "Kode SKU Interdispo",
      value: product.sku,
      mono: true,
    },
    {
      label: "Brand / Merek Resmi",
      value: product.metadata.brand,
    },
    {
      label: "Satuan Kemasan",
      value: product.metadata.kemasan_unit,
    },
    {
      label: "Status Sterilitas",
      value: product.metadata.sterilitas ?? "Standar Medis",
    },
    {
      label: "Berat & Dimensi Kemasan",
      value: `${product.weightGrams} gram • ${product.dimensionsCm}`,
      mono: true,
    },
    {
      label: "Garansi & Kebijakan Retur",
      value: product.metadata.requires_unboxing_video
        ? "Garansi Ganti Baru (Wajib Video Unboxing Tanpa Jeda)"
        : "Garansi Produk Resmi Interdispo",
    },
  ]

  const allSpecRows = [
    ...baseSpecRows,
    ...product.clinicalSpecs.map((s) => ({
      label: s.label,
      value: s.value,
      mono: false,
    })),
  ]

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      {/* Flat Tabs Header */}
      <div
        className="flex items-center overflow-x-auto border-b border-slate-200 bg-[#F8FAFC] px-2 sm:px-4"
        role="tablist"
        aria-label="Informasi Detail Produk"
      >
        {(
          [
            {
              key: "specs",
              label: "Deskripsi & Spesifikasi Medis",
              Icon: ClipboardList,
            },
            {
              key: "storage",
              label: "Panduan Penyimpanan",
              Icon: ThermometerSnowflake,
            },
            {
              key: "warranty",
              label: "Garansi & Video Unboxing",
              Icon: Video,
            },
          ] as const
        ).map(({ key, label, Icon }) => {
          const isActive = activeTab === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(key)}
              className={`min-h-[48px] px-4 py-3 text-xs sm:text-sm font-bold whitespace-nowrap inline-flex items-center gap-2 border-b-2 transition-colors ${
                isActive
                  ? "border-[#014EA2] text-[#014EA2] bg-white"
                  : "border-transparent text-slate-600 hover:text-[#01244D]"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      {/* Tab Panels */}
      <div className="p-5 sm:p-6">
        {activeTab === "specs" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-bold text-[#01244D] mb-2">
                Deskripsi Produk
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {product.description}
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-[#01244D] mb-3">
                Tabel Spesifikasi Klinis & Legalitas Produk
              </h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <tbody>
                    {allSpecRows.map((row, idx) => (
                      <tr
                        key={`${row.label}-${idx}`}
                        className={
                          idx % 2 === 0
                            ? "bg-[#F8FAFC] border-b border-slate-200 last:border-b-0"
                            : "bg-white border-b border-slate-200 last:border-b-0"
                        }
                      >
                        <th
                          scope="row"
                          className="w-2/5 sm:w-1/3 px-4 py-3 font-semibold text-slate-600 align-top"
                        >
                          {row.label}
                        </th>
                        <td
                          className={`px-4 py-3 text-[#01244D] font-medium ${
                            row.mono ? "font-mono tabular-nums" : ""
                          }`}
                        >
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === "storage" && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#01244D]">
              Panduan Penyimpanan & Penggunaan Aman
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#EEF5FC] border border-slate-200 rounded-xl p-4">
                <h3 className="text-sm font-bold text-[#01244D] mb-1.5">
                  Suhu & Lingkungan Penyimpanan
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Simpan di tempat sejuk dan kering pada suhu ruang{" "}
                  <span className="font-mono tabular-nums font-semibold">
                    15°C – 30°C
                  </span>
                  , hindari paparan sinar matahari langsung dan kelembapan
                  tinggi agar kualitas sterilitas tetap terjaga.
                </p>
              </div>
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4">
                <h3 className="text-sm font-bold text-[#01244D] mb-1.5">
                  Keamanan Pemakaian Medis
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Periksa keutuhan segel kemasan dan tanggal kedaluwarsa sebelum
                  digunakan. Produk medis sekali pakai (disposable) tidak boleh
                  digunakan ulang untuk mencegah risiko infeksi silang.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "warranty" && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 bg-[#EEF5FC] border border-[#014EA2]/20 rounded-xl p-4">
              <ShieldAlert
                className="w-5 h-5 text-[#014EA2] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-bold text-[#01244D]">
                  Kebijakan Garansi & Komplain Video Unboxing Paket
                </h2>
                <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                  Demi keamanan produk kesehatan steril, seluruh klaim kekurangan
                  item, kerusakan kemasan pengiriman, atau kesalahan varian
                  wajib melampirkan{" "}
                  <strong>video unboxing utuh tanpa jeda</strong> sejak paket
                  masih tersegel beserta label resi Interdispo.
                </p>
              </div>
            </div>
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
              <li>
                Batas waktu pengajuan klaim maksimal{" "}
                <strong className="font-mono tabular-nums">2 × 24 jam</strong>{" "}
                setelah status paket diterima kurir.
              </li>
              <li>
                Produk medis yang segel sterilnya sudah dibuka oleh pembeli tidak
                dapat dikembalikan demi standar higienitas medis.
              </li>
              <li>
                Tim CS WhatsApp Interdispo siap membantu proses penggantian unit
                baru secara cepat jika kesalahan berasal dari gudang atau kurir
                berasuransi.
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
