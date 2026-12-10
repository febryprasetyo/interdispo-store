import type { TopUtilityBarItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { summarizeText } from "../shared/cms-list-state"

export function utilityItemSummary(i: TopUtilityBarItem): {
  title: string
  subtitle: string
  iconName: string
  active: boolean
} {
  return {
    title: i.text.trim(),
    subtitle: i.href?.trim() ? summarizeText(i.href) : "Tanpa tautan",
    iconName: i.iconName,
    active: i.isActive,
  }
}
