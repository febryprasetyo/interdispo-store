import Link from "next/link"
import type { StoreNavLinkItem } from "@/lib/api/types"

export interface FooterLinkColumnProps {
  title: string
  links: StoreNavLinkItem[]
  className?: string
}

/** Kolom tautan Footer (judul + daftar tautan internal/eksternal) yang dikelola dari Admin CMS. */
export function FooterLinkColumn({ title, links, className = "" }: FooterLinkColumnProps) {
  if (links.length === 0) return null

  return (
    <nav aria-label={title} className={`space-y-2 text-slate-300 ${className}`}>
      <div className="font-bold text-white mb-2 text-sm tracking-wide">{title}</div>
      {links.map((link) => {
        const isExternal = Boolean(link.openInNewTab) || /^https?:\/\//i.test(link.href)
        return (
          <div key={link.id}>
            {isExternal ? (
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className="hover:text-white transition-colors">
                {link.label}
              </Link>
            )}
          </div>
        )
      })}
    </nav>
  )
}
