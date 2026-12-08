import { runPointsMaintenance } from "../lib/loyalty"

/**
 * One-off Poin Dispo sweep (same work as the points-maintenance job). Used for the opening
 * balance at rollout: `npx medusa exec ./src/scripts/run-points-maintenance.ts`.
 * Repeats until a pass does nothing, so large backlogs are fully processed.
 */
export default async function runPointsMaintenanceScript(): Promise<void> {
  for (let pass = 1; pass <= 50; pass += 1) {
    const result = await runPointsMaintenance(500)
    console.info(`[points-maintenance] pass ${pass}`, JSON.stringify(result))
    const progressed = result.earned + result.voided + result.paymentClawbacks + result.returnClawbacks + result.activated
    if (progressed === 0) break
  }
}
