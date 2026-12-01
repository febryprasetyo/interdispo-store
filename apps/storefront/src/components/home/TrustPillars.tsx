import { ShieldCheck, PackageCheck, Truck, Lock } from "lucide-react"
import type { TrustPillarData } from "@/lib/api/types"

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ShieldCheck,
  PackageCheck,
  Truck,
  Lock,
}

export interface TrustPillarsProps {
  pillars: TrustPillarData[]
}

export function TrustPillars({ pillars }: TrustPillarsProps) {
  if (pillars.length === 0) return null

  return (
    <section aria-label="Keunggulan Interdispo Store">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {pillars.map((pillar) => {
          const Icon = ICON_MAP[pillar.iconName] ?? ShieldCheck
          return (
            <div
              key={pillar.id}
              className="flex items-start gap-3.5 p-4 rounded-xl bg-surface border border-border"
            >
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
            </div>
          )
        })}
      </div>
    </section>
  )
}
