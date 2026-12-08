module.exports = {
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.test.ts"],
  transform: {
    "^.+\\.(t|j)sx?$": [
      "@swc/jest",
      {
        jsc: {
          parser: {
            syntax: "typescript",
            dynamicImport: true,
            decorators: true,
          },
          transform: {
            legacyDecorator: true,
            decoratorMetadata: true,
          },
        },
      },
    ],
  },
  testTimeout: 15000,
  // Coverage is measured over all non-UI backend source, not only files tests happen to import.
  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/admin/**",
    "!src/scripts/**",
    "!src/**/*.d.ts",
  ],
  coverageDirectory: "reports/coverage",
  coverageReporters: ["text-summary", "json-summary", "lcov", "cobertura"],
  // Ratchet floor (raised 2026-12-08 to lines 48.3%). Raise as tests land; never lower.
  // Target (QA checklist A2): global >= 60%, domain (checkout/payment/stock/promo/RBAC) >= 80%.
  coverageThreshold: {
    global: { lines: 51, statements: 50, functions: 49, branches: 35 },
  },
}
