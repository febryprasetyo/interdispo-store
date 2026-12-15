import Image from "next/image"
import Link from "next/link"
import { MobileSnapRail } from "@/components/ui"
import { canOptimizeImage } from "@/lib/media/image-optimization"
import type { EdukasiSettingsConfig, HealthTipData } from "@/lib/api/types"

export interface HealthTipsProps {
  tips: HealthTipData[]
  settings?: EdukasiSettingsConfig
}

export function HealthTips({
  tips,
  settings,
}: HealthTipsProps) {
  if (!settings || tips.length === 0) return null

  return (
    <section
      id="edukasi-kesehatan"
      aria-labelledby="health-tips-heading"
      className="space-y-4 scroll-mt-28"
    >
      <div className="flex items-center justify-between">
        <h2 id="health-tips-heading" className="text-lg font-bold text-[#0F172A]">
          {settings.homepageHeading}
        </h2>
        <Link
          href="/edukasi"
          className="text-xs font-semibold text-[#014EA2] hover:text-[#01244D] transition-colors"
        >
          {settings.homepageCtaLabel}
        </Link>
      </div>

      <MobileSnapRail label={settings.homepageHeading}>
        {tips.map((n) => (
          <Link
            key={n.id}
            href={n.externalHref || (n.slug ? `/edukasi/${n.slug}` : n.href)}
            className="bg-white border border-[#E2E8F0] hover:border-[#014EA2]/50 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
          >
            <div>
              <div className="relative h-40 overflow-hidden bg-[#EEF5FC]">
                <Image
                  src={n.img}
                  alt={n.title}
                  fill
                  unoptimized={!canOptimizeImage(n.img)}
                  sizes="(max-width: 768px) 85vw, 33vw"
                  className="object-cover"
                />
                <span
                  className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: n.col }}
                >
                  {n.tag}
                </span>
              </div>
              <div className="p-4 space-y-1.5">
                <div className="text-[11px] text-[#64748B]">{n.dt}</div>
                <h3 className="text-sm font-bold text-[#0F172A] leading-snug">{n.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">{n.excerpt}</p>
              </div>
            </div>
            <div className="px-4 pb-4 text-xs font-bold text-[#048987]">Baca Selengkapnya →</div>
          </Link>
        ))}
      </MobileSnapRail>
    </section>
  )
}
