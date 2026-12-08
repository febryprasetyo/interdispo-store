"use client"

import { useState } from "react"
import {
  ClipboardList,
  ShieldAlert,
  ThermometerSnowflake,
  Video,
} from "lucide-react"
import type { Product } from "@/lib/data/types"
import { useStoreSettings } from "@/context/StoreSettingsContext"

interface ProductAttributesProps {
  product: Product
}

type DescriptionBlock =
  | { type: "paragraph"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }

function parseDescriptionBlocks(raw: string): DescriptionBlock[] {
  const normalized = raw.replace(/\r\n?/g, "\n").trim()
  if (!normalized) return []

  const blocks: DescriptionBlock[] = []
  const lines = normalized.split("\n")

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      // Blank line ends the current block so the next content starts a new block.
      if (blocks.length > 0 && blocks[blocks.length - 1].type === "paragraph") {
        blocks.push({ type: "paragraph", lines: [] })
      }
      continue
    }

    const bulletMatch = !/^[-*]{2,}$/.test(trimmed) ? trimmed.match(/^[-•*]\s*(.+)$/) : null
    if (bulletMatch) {
      const last = blocks[blocks.length - 1]
      if (last && last.type === "ul") {
        last.items.push(bulletMatch[1].trim())
      } else {
        blocks.push({ type: "ul", items: [bulletMatch[1].trim()] })
      }
      continue
    }

    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/)
    if (orderedMatch) {
      const last = blocks[blocks.length - 1]
      if (last && last.type === "ol") {
        last.items.push(orderedMatch[1].trim())
      } else {
        blocks.push({ type: "ol", items: [orderedMatch[1].trim()] })
      }
      continue
    }

    const last = blocks[blocks.length - 1]
    if (last && last.type === "paragraph") {
      last.lines.push(trimmed)
    } else {
      blocks.push({ type: "paragraph", lines: [trimmed] })
    }
  }

  return blocks.filter((b) => (b.type === "paragraph" ? b.lines.length > 0 : b.items.length > 0))
}

function FormattedDescription({ text }: { text: string }) {
  const blocks = parseDescriptionBlocks(text)
  if (blocks.length === 0) return null

  return (
    <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === "ul") {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{item}</li>
              ))}
            </ul>
          )
        }
        if (block.type === "ol") {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{item}</li>
              ))}
            </ol>
          )
        }
        return (
          <p key={idx} className="whitespace-pre-line">
            {block.lines.join("\n")}
          </p>
        )
      })}
    </div>
  )
}

type TabKey = "specs" | "storage" | "warranty"

export function ProductAttributes({ product }: ProductAttributesProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("specs")
  const { branding, businessRules, policies } = useStoreSettings()

  const baseSpecRows: { label: string; value: string; mono?: boolean }[] = [
    // Baris tanpa data (izin edar, merek, sterilitas) disembunyikan — tidak ada klaim tanpa data.
    {
      label: "Nomor Izin Edar (Kemenkes RI)",
      value: product.metadata.nie_akd_akl ?? "",
      mono: true,
    },
    {
      label: "Kode SKU",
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
      value: product.metadata.sterilitas ?? "",
    },
    ...(product.material ? [{ label: "Material", value: product.material }] : []),
    {
      label: "Berat & Dimensi Kemasan",
      value: `${product.weightGrams} gram • ${product.dimensionsCm}`,
      mono: true,
    },
    {
      label: "Garansi & Kebijakan Retur",
      value: product.metadata.requires_unboxing_video
        ? "Garansi Ganti Baru (Wajib Video Unboxing Tanpa Jeda)"
        : `Garansi Produk Resmi ${branding.storeName}`,
    },
  ]

  const allSpecRows = [
    ...baseSpecRows,
    ...product.clinicalSpecs.map((s) => ({
      label: s.label,
      value: s.value,
      mono: false,
    })),
  ].filter((row) => Boolean(row.value?.trim()))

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
              <FormattedDescription text={product.description} />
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
                  {product.storageGuide ? "Panduan Penyimpanan Produk" : "Suhu & Lingkungan Penyimpanan"}
                </h3>
                {product.storageGuide ? (
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{product.storageGuide}</p>
                ) : (
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {policies.defaultStorageGuide}
                  </p>
                )}
              </div>
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4">
                <h3 className="text-sm font-bold text-[#01244D] mb-1.5">
                  Keamanan Pemakaian Medis
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {policies.medicalSafetyNotice}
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
                  {policies.unboxingPolicyTitle}
                </h2>
                <p className="text-sm text-slate-700 mt-1 leading-relaxed whitespace-pre-line">
                  {policies.unboxingPolicyBody}
                </p>
                <p className="text-xs font-semibold text-[#014EA2] mt-2">
                  Batas Waktu Klaim Retur:{" "}
                  <span className="font-mono tabular-nums">
                    {businessRules.returnClaimWindowHours} jam
                  </span>{" "}
                  setelah status paket diterima kurir.
                </p>
              </div>
            </div>
            {product.warrantyPolicy ? (
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <h3 className="text-sm font-bold text-[#01244D] mb-1.5">Kebijakan Garansi Produk Ini</h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{product.warrantyPolicy}</p>
              </div>
            ) : null}
            {policies.unboxingPolicyPoints.length > 0 && (
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                {policies.unboxingPolicyPoints.map((point, index) => (
                  <li key={`${index}-${point.slice(0, 16)}`}>
                    {point.replace(
                      /\{\{\s*(hours|returnClaimWindowHours)\s*\}\}/gi,
                      String(businessRules.returnClaimWindowHours)
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
