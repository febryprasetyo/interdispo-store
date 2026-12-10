import type { TrustPillarConfigItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { summarizeText } from "../shared/cms-list-state"

export function trustPillarSummary(item: TrustPillarConfigItem): {
  title: string
  subtitle: string
  iconName: string
  active: boolean
} {
  return {
    title: item.title.trim(),
    subtitle: summarizeText(item.description),
    iconName: item.iconName,
    active: item.isActive,
  }
}
