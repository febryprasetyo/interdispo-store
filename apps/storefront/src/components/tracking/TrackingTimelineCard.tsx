"use client"

import { Check, Package } from "lucide-react"
import type { TrackOrderTimelineStep } from "@/lib/api/types"

export interface TrackingTimelineCardProps {
  timeline: TrackOrderTimelineStep[]
}

export function TrackingTimelineCard({ timeline }: TrackingTimelineCardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
      <h2 className="text-base font-bold text-[#01244D] mb-5">
        Riwayat Status Pesanan
      </h2>
      <ol className="space-y-0">
        {timeline.map((step, idx) => {
          const isLast = idx === timeline.length - 1
          return (
            <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[15px] top-8 bottom-0 w-0.5 ${
                    step.status === "completed" ? "bg-[#15803D]" : "bg-slate-200"
                  }`}
                />
              )}
              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 ${
                  step.status === "completed"
                    ? "bg-[#15803D] border-[#15803D] text-white"
                    : step.status === "current"
                      ? "bg-[#014EA2] border-[#014EA2] text-white"
                      : "bg-white border-slate-300 text-slate-400"
                }`}
              >
                {step.status === "completed" ? (
                  <Check className="w-4 h-4" />
                ) : step.status === "current" ? (
                  <Package className="w-4 h-4" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-slate-300" />
                )}
              </div>
              <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3
                    className={`text-sm font-bold ${
                      step.status === "upcoming"
                        ? "text-slate-400"
                        : "text-[#01244D]"
                    }`}
                  >
                    {step.title}
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {step.timestamp}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  {step.subtitle}
                </p>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
