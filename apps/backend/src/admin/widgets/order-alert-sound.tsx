import { defineWidgetConfig } from "@medusajs/admin-sdk"
import "../styles/interdispo-admin.css"
import "../styles/order-alerts.css"
import { ensureHistoryListenerPatched } from "../components/sidebar/sidebar-dom-mount"
import { bootstrapOrderAlerts } from "../components/order-alerts/mount"

// Runs when the admin extensions load, like the sidebar: the bell lives on every page, not
// only in the zone below.
if (typeof window !== "undefined") {
  ensureHistoryListenerPatched()
  bootstrapOrderAlerts()
}

const OrderAlertSoundWidget = () => null

export const config = defineWidgetConfig({
  zone: "order.list.before",
})

export default OrderAlertSoundWidget
