import { Suspense } from "react"
import { AccountClient } from "@/components/account/AccountClient"

// SEO memakai default dari CMS Brand (root layout).

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[500px] flex items-center justify-center bg-[#F8FAFC]">
          <p className="text-sm font-semibold text-slate-500">Memuat data akun...</p>
        </div>
      }
    >
      <AccountClient />
    </Suspense>
  )
}
