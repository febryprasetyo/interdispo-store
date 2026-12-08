import type { MedusaContainer } from "@medusajs/framework/types"
import { runPointsMaintenance } from "../lib/loyalty"
import { runAsJob } from "../lib/observability/request-context"

/**
 * Poin Dispo sweep (every 15 minutes): records missing earns (including orders paid before the
 * program existed), voids earns of canceled/refunded orders, records refund clawbacks, and
 * activates earns whose parcel was delivered and whose return window has passed.
 */
export default async function pointsMaintenanceJob(_container: MedusaContainer): Promise<void> {
  await runAsJob("points-maintenance", async () => {
    const result = await runPointsMaintenance(200)
    if (Object.values(result).some((n) => n > 0)) {
      console.info("[points-maintenance]", JSON.stringify(result))
    }
  })
}

export const config = {
  name: "points-maintenance",
  schedule: "*/15 * * * *",
}
