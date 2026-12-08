import { initErrorTracking } from "./src/lib/observability/error-tracking"
import { installStructuredConsole } from "./src/lib/observability/structured-console"

/**
 * Loaded by `medusa start` before the app (server and worker). A9 observability:
 * JSON logs with request ids, then error tracking (which wraps console.error, so
 * it must come second).
 */
export function register() {
  installStructuredConsole()
  initErrorTracking()
}
