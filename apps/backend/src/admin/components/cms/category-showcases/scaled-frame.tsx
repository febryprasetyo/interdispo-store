import { useLayoutEffect, useRef, useState, type ReactNode } from "react"

interface ScaledFrameProps {
  /** Width (px) the content is laid out at, e.g. the storefront desktop content width. */
  designWidth: number
  children: ReactNode
}

/**
 * Renders children at a fixed desktop width and scales them down to fit the container,
 * so sizes and positions stay proportionally identical to the real storefront.
 */
export function ScaledFrame({ designWidth, children }: ScaledFrameProps) {
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.5)
  const [innerHeight, setInnerHeight] = useState(0)

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return
    const update = () => {
      setScale(Math.min(1, outer.clientWidth / designWidth))
      setInnerHeight(inner.offsetHeight)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(outer)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [designWidth])

  return (
    <div ref={outerRef} className="w-full overflow-hidden" style={{ height: innerHeight * scale }}>
      <div ref={innerRef} style={{ width: designWidth, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        {children}
      </div>
    </div>
  )
}
