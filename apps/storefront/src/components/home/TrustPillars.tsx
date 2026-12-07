import Link from "next/link"
import { ShieldCheck } from "lucide-react"
import type { TrustPillarData } from "@/lib/api/types"
import { resolveCmsIcon } from "@/lib/cms/icon-map"

export interface TrustPillarsProps {
  pillars: TrustPillarData[]
}

export function TrustPillars({ pillars }: TrustPillarsProps) {
  if (pillars.length === 0) return null

  return (
    <section aria-label="Keunggulan toko">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {pillars.map((pillar) => {
          const Icon = resolveCmsIcon(pillar.iconName, ShieldCheck)
          const content = (
            <>
              <span
                className={`w-11 h-11 rounded-lg ${pillar.iconBg} ${pillar.iconColor} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-brand-navy leading-snug">
                  {pillar.title}
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            </>
          )
          const baseClass = "flex items-start gap-3.5 p-4 rounded-xl bg-surface border border-border"
          return pillar.href ? (
            <Link
              key={pillar.id}
              href={pillar.href}
              className={`${baseClass} transition hover:border-brand-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary`}
            >
              {content}
            </Link>
          ) : (
            <div key={pillar.id} className={baseClass}>
              {content}
            </div>
          )
        })}
      </div>
    </section>
  )
}
