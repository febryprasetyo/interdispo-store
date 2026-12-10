import type {
  StoreCsScheduleRow,
  StoreFaqItem,
  StoreTrustGuaranteeItem,
  WarehouseSameDayRule,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { summarizeText } from "../shared/cms-list-state"

export function sameDayRuleSummary(r: WarehouseSameDayRule): { title: string; subtitle: string } {
  const cutoff = r.cutoffTime.trim()
  return { title: r.courierLabel.trim(), subtitle: cutoff === "" ? "" : `sebelum ${cutoff}` }
}

export function scheduleSummary(s: StoreCsScheduleRow): { title: string; subtitle: string } {
  return { title: s.dayLabel.trim(), subtitle: s.isClosed ? "Tutup" : s.hoursLabel.trim() }
}

export function guaranteeSummary(g: StoreTrustGuaranteeItem): { title: string; subtitle: string; iconName: string } {
  return { title: g.title.trim(), subtitle: summarizeText(g.description), iconName: g.iconName }
}

export function faqSummary(f: StoreFaqItem): { title: string; subtitle: string } {
  return { title: f.question.trim(), subtitle: summarizeText(f.answer) }
}
