import type { StoreBrandingPoliciesConfig, StoreConfigPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { FooterStripEditor } from "./footer-strip-editor"
import { NavLinksEditor } from "./nav-links-editor"

interface Props {
  policies: StoreBrandingPoliciesConfig
  storeConfig: StoreConfigPayload
  disabled: boolean
  onChangePolicies: (updater: (cur: StoreBrandingPoliciesConfig) => StoreBrandingPoliciesConfig) => void
  onChangeConfig: (updater: (cur: StoreConfigPayload) => StoreConfigPayload) => void
}

export function NavigationTab({ policies, storeConfig, disabled, onChangePolicies, onChangeConfig }: Props) {
  return (
    <div className="flex flex-col gap-5">
      <NavLinksEditor
        number={1}
        title="Navigasi Header Storefront"
        subtitle="Daftar menu utama pada bilah navigasi desktop di bagian atas storefront."
        items={policies.headerNavLinks}
        disabled={disabled}
        showBadge
        addLabel="Tambah Menu Header"
        onChange={(next) => onChangePolicies((cur) => ({ ...cur, headerNavLinks: next }))}
      />

      <NavLinksEditor
        number={2}
        title="Tautan Layanan & Bantuan (Footer)"
        subtitle="Daftar tautan pada kolom Layanan & Bantuan di Footer. Bisa diarahkan ke halaman informasi (/info/...) atau halaman toko lainnya."
        items={policies.footerServiceLinks}
        disabled={disabled}
        addLabel="Tambah Tautan Footer"
        onChange={(next) => onChangePolicies((cur) => ({ ...cur, footerServiceLinks: next }))}
      />

      <NavLinksEditor
        number={3}
        title="Tautan Informasi (Footer)"
        subtitle="Daftar tautan pada kolom Informasi di Footer: Tentang Interdispo, Syarat & Ketentuan, Kebijakan Pengiriman & Pengembalian, Kebijakan Privasi, Lokasi Gudang, dan Hubungi Kami."
        items={policies.footerInfoLinks}
        disabled={disabled}
        addLabel="Tambah Tautan Informasi"
        onChange={(next) => onChangePolicies((cur) => ({ ...cur, footerInfoLinks: next }))}
      />

      <FooterStripEditor value={storeConfig} disabled={disabled} onChange={onChangeConfig} />
    </div>
  )
}
