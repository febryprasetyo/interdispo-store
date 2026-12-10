import type { HeroSlideConfigItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { summarizeText } from "../shared/cms-list-state"

export function heroSlideSummary(s: HeroSlideConfigItem): {
  title: string
  subtitle: string
  imageUrl: string
  active: boolean
} {
  return {
    title: s.title.trim(),
    subtitle: [summarizeText(s.pill), summarizeText(s.desc)].filter(Boolean).join(" · "),
    imageUrl: s.imgSrc.trim(),
    active: s.isActive,
  }
}
