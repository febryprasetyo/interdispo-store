import {
  Building2,
  CheckCircle2,
  Clock,
  Cross,
  Droplets,
  FlaskConical,
  HeartPulse,
  Lock,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  ShieldCheck,
  Sparkles,
  Syringe,
  Truck,
  Video,
  Wind,
  type LucideIcon,
} from "lucide-react"

/** All icon keys selectable in the Admin CMS icon picker. */
export const CMS_ICON_MAP: Record<string, LucideIcon> = {
  Building2,
  CheckCircle2,
  Clock,
  Cross,
  Droplets,
  FlaskConical,
  HeartPulse,
  Lock,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  ShieldCheck,
  Sparkles,
  Syringe,
  Truck,
  Video,
  Wind,
}

export function resolveCmsIcon(name: string | undefined, fallback: LucideIcon = Package): LucideIcon {
  return (name && CMS_ICON_MAP[name]) || fallback
}

/** Only internal paths or http(s) URLs are rendered as links. */
export function isSafeHref(href: string | null | undefined): href is string {
  if (!href) return false
  const v = href.trim()
  if (/^\s*(javascript|vbscript|data|file):/i.test(v)) return false
  if (v.startsWith("/")) return !v.startsWith("//")
  return /^https?:\/\/\S+$/i.test(v)
}
