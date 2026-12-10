import { useEffect, useRef, useState, type ReactNode } from "react"
import { AdminSegmentedControl } from "../../ui"
import { tabForIssues, type CmsIssue } from "./cms-issues"
import { searchWithTab, tabFromSearch } from "./cms-preferences"

export interface CmsSectionTab {
  key: string
  label: string
  pathPrefixes: string[]
  content: ReactNode
}

export interface CmsSectionTabsProps {
  tabs: CmsSectionTab[]
  issues: CmsIssue[]
  defaultKey?: string
}

/** Tab bar over always-mounted panels; the active tab is mirrored to `?bagian=` without navigation. */
export function CmsSectionTabs({ tabs, issues, defaultKey }: CmsSectionTabsProps) {
  const keys = tabs.map((tab) => tab.key)
  const [active, setActive] = useState(() =>
    tabFromSearch(typeof window === "undefined" ? "" : window.location.search, keys, defaultKey ?? keys[0])
  )

  const select = (key: string) => {
    setActive(key)
    if (typeof window === "undefined") return
    window.history.replaceState(null, "", window.location.pathname + searchWithTab(window.location.search, key))
  }

  const selectRef = useRef(select)
  selectRef.current = select

  useEffect(() => {
    if (issues.length === 0) return
    const target = tabForIssues(issues, tabs)
    if (target) selectRef.current(target)
    // Only react to a new issues list, not to every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issues])

  return (
    <div className="flex flex-col gap-4">
      <AdminSegmentedControl
        label="Bagian halaman"
        options={tabs.map((tab) => ({ value: tab.key, label: tab.label }))}
        value={active}
        onChange={select}
        className="self-start"
      />
      {tabs.map((tab) => (
        <div key={tab.key} hidden={tab.key !== active}>
          {tab.content}
        </div>
      ))}
    </div>
  )
}
