export {
  SHIPPING_AREA_SEEDS,
  ensureShippingAreasSeeded,
  getShippingAreaById,
  queryLocalShippingAreas,
} from "./area-seed"
export { COURIER_TEMPLATES, buildCourierRates, getWaybillPrefix } from "./courier-catalog"
export {
  BITESHIP_INSUFFICIENT_BALANCE_MESSAGE,
  type BiteshipErrorCode,
  BiteshipProviderError,
  type BiteshipSimulatedError,
  createBiteshipApiError,
  createSimulatedInsufficientBalanceError,
  isInsufficientBalanceResponse,
  isSimulatedInsufficientBalanceRequested,
} from "./errors"
export {
  getShippingMode,
  getShippingProvider,
  resetBiteshipWarningForTests,
  resolveBiteshipMode,
} from "./factory"
export { LiveBiteshipProvider } from "./live-biteship"
export { MockBiteshipProvider } from "./mock-biteship"
export {
  type ShipmentDbRow,
  loadShippingConfigFromDb,
  mapShipmentRow,
  resolveWarehouseOrigin,
  saveShipmentRecord,
} from "./shipment-store"
export type {
  BiteshipShipmentStatus,
  BiteshipWebhookBody,
  BiteshipWebhookResult,
  CancelShipmentResult,
  CreateShipmentInput,
  CreateShipmentItemInput,
  CreateShipmentResult,
  GetRatesInput,
  GetRatesResult,
  ShippingProvider,
  WarehouseOriginConfig,
} from "./types"
export { isAllowedShippingTransition } from "./shipping-state-machine"
export {
  SIMULATOR_STEP_ORDER,
  getNextSimulatedStatus,
  normalizeBiteshipStatus,
  processBiteshipWebhook,
} from "./webhook-processor"
