/** Server validation issue (mirrors CmsApiError.issues). */
export interface CmsIssue {
  path: string
  message: string
}

export interface CmsIssueTab {
  key: string
  pathPrefixes: string[]
}

const matchesPrefix = (path: string, prefix: string): boolean =>
  path === prefix || path.startsWith(`${prefix}.`)

/** First tab (in tab order) that owns any issue, matching whole path segments only. */
export function tabForIssues(issues: CmsIssue[], tabs: CmsIssueTab[]): string | null {
  for (const tab of tabs) {
    if (issues.some((issue) => tab.pathPrefixes.some((prefix) => matchesPrefix(issue.path, prefix)))) {
      return tab.key
    }
  }
  return null
}

/** Sorted unique row indexes that have issues under `listPath` (e.g. "faqSection.items"). */
export function itemIndexesWithIssues(issues: CmsIssue[], listPath: string): number[] {
  const head = `${listPath}.`
  const found = new Set<number>()
  for (const issue of issues) {
    if (!issue.path.startsWith(head)) continue
    const segment = issue.path.slice(head.length).split(".")[0]
    if (/^\d+$/.test(segment)) found.add(Number(segment))
  }
  return [...found].sort((a, b) => a - b)
}
