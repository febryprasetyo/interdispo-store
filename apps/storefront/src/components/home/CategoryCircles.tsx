import Link from "next/link"
import {
  Syringe,
  Wind,
  Cross,
  Droplets,
  ShieldCheck,
  FlaskConical,
  Package,
  ArrowRight,
} from "lucide-react"
import type { Category } from "@/lib/api/types"

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Syringe,
  Wind,
  Cross,
  Droplets,
  ShieldCheck,
  FlaskConical,
}

export interface CategoryCirclesProps {
  categories: Category[]
}

export function CategoryCircles({ categories }: CategoryCirclesProps) {
  return (
    <section aria-labelledby="kategori-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id="kategori-heading" className="text-lg font-bold text-[#0F172A]">
          Kategori Produk Resmi Interdispo
        </h2>
        <Link
          href="/katalog"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#014EA2] hover:text-[#01244D] transition-colors shrink-0"
        >
          <span>Lihat Semua Katalog</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {categories.map((cat) => {
          const Icon = ICON_MAP[cat.iconName] ?? Package
          return (
            <Link
              key={cat.id}
              href={`/katalog?kategori=${cat.slug}`}
              className="group bg-white border border-[#E2E8F0] hover:border-[#014EA2] rounded-xl p-4 text-center space-y-1.5 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2]"
            >
              <div className="w-10 h-10 mx-auto rounded-full bg-[#E8F2FC] text-[#014EA2] group-hover:bg-[#014EA2] group-hover:text-white flex items-center justify-center transition-colors">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="text-xs font-bold text-[#0F172A] group-hover:text-[#014EA2] transition-colors">
                {cat.name}
              </div>
              <div className="text-[11px] font-medium text-[#048987]">
                {cat.skuCount} Produk &bull; {cat.variantCount} Varian
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
