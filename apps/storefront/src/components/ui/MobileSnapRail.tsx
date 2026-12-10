import { Children, isValidElement, type ReactNode } from "react"

export interface MobileSnapRailProps {
  /** Accessible name for the scrollable region (announced by screen readers). */
  label: string
  /** Cards to render; each child becomes one snap item. */
  children: ReactNode
}

/**
 * CSS-only card rail: below `md` it is a horizontal swipe slider (snap per card,
 * ~82% card width so the next card peeks in); from `md` up it is a 3-column grid.
 * On mobile the rail bleeds into the page gutter (`-mx-4 px-4`) so cards align
 * with the content edge while horizontal scrolling stays inside the rail.
 */
export function MobileSnapRail({ label, children }: MobileSnapRailProps) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="-mx-4 px-4 scroll-px-4 overflow-x-auto snap-x snap-mandatory overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#014EA2]/40 md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:snap-none"
    >
      <ul className="flex gap-4 md:grid md:grid-cols-3 md:gap-5">
        {Children.toArray(children).map((child, i) => (
          <li
            key={isValidElement(child) && child.key != null ? child.key : i}
            className="snap-start shrink-0 w-[82%] flex md:w-auto [&>*]:w-full"
          >
            {child}
          </li>
        ))}
      </ul>
    </div>
  )
}
