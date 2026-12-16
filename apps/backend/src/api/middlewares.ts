import { defineMiddlewares } from "@medusajs/framework/http"
import {
  guardUserAccessMutation,
  requireAnyPermission,
  requireOrderAccess,
  requireSuperAdminForStoreWrites,
  requirePermission,
} from "./rbac-middleware"
import {
  adminActivationRateLimit,
  authLoginRateLimit,
  authRegisterRateLimit,
  authResetRateLimit,
  checkoutRateLimit,
  trackOrderRateLimit,
} from "./rate-limit-middleware"
import {
  adminAccountStatusGate,
  adminLoginStatusGate,
} from "../lib/rbac-account/http"
import { requestIdMiddleware } from "../lib/observability/request-id-middleware"
import { webhookFailureMonitor } from "../lib/observability/webhook-failures"
import { reportingErrorHandler } from "../lib/observability/error-tracking"

const READ_METHODS = ["GET", "HEAD"]
const WRITE_METHODS = ["POST", "PATCH", "PUT", "DELETE"]

export default defineMiddlewares({
  // A9: report 5xx errors to Sentry/GlitchTip (when SENTRY_DSN is set), then Medusa default response
  errorHandler: reportingErrorHandler(),
  routes: [
    // A9: correlation id for every request (Caddy X-Request-Id -> logs -> queued jobs)
    {
      matcher: "/*",
      middlewares: [requestIdMiddleware],
    },
    {
      matcher: "/webhooks/*",
      middlewares: [webhookFailureMonitor],
    },
    // Public Auth, Checkout & Order Tracking Rate Limits (A7 / OWASP ASVS L2)
    {
      matcher: "/store/interdispo/auth/login",
      middlewares: [authLoginRateLimit],
    },
    {
      matcher: "/auth/user/emailpass",
      middlewares: [authLoginRateLimit, adminLoginStatusGate],
    },
    {
      matcher: "/interdispo/admin-activation",
      middlewares: [adminActivationRateLimit],
    },
    // Staff account lifecycle: disabled / pending-activation accounts are rejected on every admin request
    {
      matcher: "/admin*",
      middlewares: [adminAccountStatusGate],
    },
    {
      matcher: "/auth/customer/emailpass",
      middlewares: [authLoginRateLimit],
    },
    {
      matcher: "/store/interdispo/auth/post-register",
      middlewares: [authRegisterRateLimit],
    },
    {
      matcher: "/auth/customer/emailpass/register",
      middlewares: [authRegisterRateLimit],
    },
    {
      matcher: "/store/interdispo/auth/forgot-password",
      middlewares: [authResetRateLimit],
    },
    {
      matcher: "/store/interdispo/auth/reset-password",
      middlewares: [authResetRateLimit],
    },
    {
      matcher: "/store/interdispo/checkout/complete",
      middlewares: [checkoutRateLimit],
    },
    {
      matcher: "/store/interdispo/track-order",
      middlewares: [trackOrderRateLimit],
    },

    // Custom RBAC management endpoints (/admin/rbac/me remains open to any authenticated admin)
    {
      matcher: "/admin/rbac/users",
      middlewares: [requirePermission("module.team_access")],
    },
    {
      matcher: "/admin/rbac/users/*",
      middlewares: [requirePermission("module.team_access")],
    },
    {
      matcher: "/admin/rbac/audit-logs",
      middlewares: [requirePermission("module.team_access")],
    },
    {
      matcher: "/admin/rbac/role-presets",
      middlewares: [requirePermission("module.team_access")],
    },
    {
      matcher: "/admin/rbac/role-presets/*",
      middlewares: [requirePermission("module.team_access")],
    },

    // Storefront CMS (read -> module.storefront_cms; write -> action.manage_storefront_cms)
    {
      matcher: "/admin/cms*",
      middlewares: [
        requirePermission("module.storefront_cms", READ_METHODS),
        requirePermission("action.manage_storefront_cms", WRITE_METHODS),
      ],
    },

    // File uploads (Garage S3): only staff who manage storefront content or product media
    {
      matcher: "/admin/uploads*",
      middlewares: [requireAnyPermission(["action.manage_storefront_cms", "module.products"])],
    },

    // Orders & Draft Orders (GET -> module.orders; cancel/refund -> action.approve_refund)
    {
      matcher: "/admin/orders/*/refunds",
      middlewares: [requirePermission("action.approve_refund", WRITE_METHODS)],
    },
    {
      matcher: "/admin/orders/*/cancel",
      middlewares: [requirePermission("action.approve_refund", WRITE_METHODS)],
    },
    {
      matcher: "/admin/orders/*/fulfillments*",
      middlewares: [
        requirePermission("module.shipping", READ_METHODS),
        requirePermission("action.dispatch_pickup", WRITE_METHODS),
      ],
    },
    {
      // Admin sound notifier: order staff (new + paid) and warehouse staff (paid only)
      matcher: "/admin/interdispo/order-alerts",
      middlewares: [requireAnyPermission(["module.orders", "module.shipping"])],
    },
    {
      matcher: "/admin/interdispo/orders*",
      middlewares: [requirePermission("module.orders")],
    },
    {
      // List & mutations -> module.orders; GET of a single order also allowed for module.shipping (gudang)
      matcher: "/admin/orders*",
      middlewares: [requireOrderAccess],
    },
    {
      matcher: "/admin/draft-orders*",
      middlewares: [requirePermission("module.orders")],
    },
    {
      matcher: "/admin/returns*",
      middlewares: [
        requirePermission("module.returns", READ_METHODS),
        requirePermission("action.approve_refund", WRITE_METHODS),
      ],
    },

    // Fulfillment & Shipping
    {
      matcher: "/admin/fulfillments*",
      middlewares: [
        requirePermission("module.shipping", READ_METHODS),
        requirePermission("action.dispatch_pickup", WRITE_METHODS),
      ],
    },
    {
      matcher: "/admin/shipping*",
      middlewares: [
        requirePermission("module.shipping", READ_METHODS),
        requirePermission("action.dispatch_pickup", WRITE_METHODS),
      ],
    },

    // Inventory & Stock Locations
    {
      matcher: "/admin/inventory-items*",
      middlewares: [
        requirePermission("module.inventory", READ_METHODS),
        requirePermission("action.adjust_inventory", WRITE_METHODS),
      ],
    },
    {
      matcher: "/admin/reservations*",
      middlewares: [
        requirePermission("module.inventory", READ_METHODS),
        requirePermission("action.adjust_inventory", WRITE_METHODS),
      ],
    },
    {
      matcher: "/admin/stock-locations*",
      middlewares: [
        requireAnyPermission(
          ["module.inventory", "module.store_settings", "module.shipping"],
          READ_METHODS
        ),
        requirePermission("action.manage_store_config", WRITE_METHODS),
      ],
    },

    // Products, Categories, Collections & Master Izin Edar
    {
      matcher: "/admin/products*",
      middlewares: [
        requirePermission("module.products", READ_METHODS),
        requireAnyPermission(
          ["action.manage_pricing_promo", "module.products"],
          WRITE_METHODS
        ),
      ],
    },
    {
      matcher: "/admin/product-categories*",
      middlewares: [requirePermission("module.products")],
    },
    {
      matcher: "/admin/collections*",
      middlewares: [requirePermission("module.products")],
    },
    {
      matcher: "/admin/product-types*",
      middlewares: [requirePermission("module.products")],
    },
    {
      matcher: "/admin/master-akd*",
      middlewares: [
        requirePermission("module.products", READ_METHODS),
        requirePermission("action.manage_master_akd", WRITE_METHODS),
      ],
    },

    // Customers & Groups
    {
      matcher: "/admin/interdispo/customers/export",
      middlewares: [
        requirePermission("module.customers", READ_METHODS),
        requirePermission("action.export_csv", READ_METHODS),
      ],
    },
    {
      matcher: "/admin/interdispo/customers/:id/anonymize",
      middlewares: [
        requirePermission("module.customers"),
        requirePermission("action.erase_customer_data"),
      ],
    },
    {
      matcher: "/admin/interdispo/customers/:id/points/adjust",
      middlewares: [
        requirePermission("module.customers"),
        requirePermission("action.adjust_points"),
      ],
    },
    {
      matcher: "/admin/interdispo/loyalty*",
      middlewares: [requirePermission("module.customers")],
    },
    {
      matcher: "/admin/interdispo/customers*",
      middlewares: [requirePermission("module.customers")],
    },
    {
      matcher: "/admin/customers*",
      middlewares: [requirePermission("module.customers")],
    },
    {
      matcher: "/admin/customer-groups*",
      middlewares: [requirePermission("module.customers")],
    },

    // Promotions, Campaigns & Price Lists
    {
      matcher: "/admin/promotions*",
      middlewares: [
        requirePermission("module.promotions", READ_METHODS),
        requirePermission("action.manage_pricing_promo", WRITE_METHODS),
      ],
    },
    {
      matcher: "/admin/campaigns*",
      middlewares: [
        requirePermission("module.promotions", READ_METHODS),
        requirePermission("action.manage_pricing_promo", WRITE_METHODS),
      ],
    },
    {
      matcher: "/admin/price-lists*",
      middlewares: [
        requirePermission("module.promotions", READ_METHODS),
        requirePermission("action.manage_pricing_promo", WRITE_METHODS),
      ],
    },

    // Store Configuration & Payment/Shipping Providers (GET /admin/stores preserved for shell boot)
    {
      matcher: "/admin/overview*",
      middlewares: [requirePermission("module.dashboard", READ_METHODS)],
    },
    {
      matcher: "/admin/settings/payments*",
      middlewares: [
        requirePermission("module.store_settings", READ_METHODS),
        requirePermission("action.manage_store_config", WRITE_METHODS),
      ],
    },
    {
      matcher: "/admin/settings/whatsapp*",
      middlewares: [
        requirePermission("module.store_settings", READ_METHODS),
        requirePermission("action.manage_store_config", WRITE_METHODS),
      ],
    },
    {
      matcher: "/admin/settings/shipping-label*",
      middlewares: [
        requireAnyPermission(["module.store_settings", "module.shipping"], READ_METHODS),
        requirePermission("action.manage_store_config", WRITE_METHODS),
      ],
    },
    {
      matcher: "/admin/payment-providers*",
      middlewares: [
        requirePermission("module.store_settings", READ_METHODS),
        requirePermission("action.manage_store_config", WRITE_METHODS),
      ],
    },
    {
      matcher: "/admin/shipping-options*",
      middlewares: [
        requirePermission("module.store_settings", READ_METHODS),
        requirePermission("action.manage_store_config", WRITE_METHODS),
      ],
    },
    {
      // Store settings: Super Admin only (GET stays open for the Admin shell boot)
      matcher: "/admin/stores*",
      middlewares: [requireSuperAdminForStoreWrites],
    },

    // User Management (exempt GET /admin/users/me for Medusa Admin shell session boot)
    {
      matcher: "/admin/users",
      middlewares: [
        requirePermission("module.team_access", undefined, {
          exemptUsersMe: true,
        }),
        guardUserAccessMutation,
      ],
    },
    {
      matcher: "/admin/users/:id",
      middlewares: [
        requirePermission("module.team_access", undefined, {
          exemptUsersMe: true,
        }),
        guardUserAccessMutation,
      ],
    },
    {
      matcher: "/admin/invites*",
      middlewares: [requirePermission("module.team_access")],
    },
  ],
})
