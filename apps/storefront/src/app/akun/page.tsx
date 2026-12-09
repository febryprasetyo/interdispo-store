import { Suspense } from "react"
import { AccountClient } from "@/components/account/AccountClient"
import { AccountPageSkeleton } from "@/components/account/AccountSkeletons"

// SEO memakai default dari CMS Brand (root layout).

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountPageSkeleton />}>
      <AccountClient />
    </Suspense>
  )
}
