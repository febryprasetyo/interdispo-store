"use client"

import { useMemo } from "react"

function buildDeterministicQrMatrix(seed: string): boolean[][] {
  const size = 21
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  )

  const placeFinder = (row0: number, col0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4
        grid[row0 + r][col0 + c] = isBorder || isCenter
      }
    }
  }

  placeFinder(0, 0)
  placeFinder(0, size - 7)
  placeFinder(size - 7, 0)

  let hash = 5381
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) + hash + seed.charCodeAt(i)) | 0
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8
      const inTopRight = r < 8 && c >= size - 8
      const inBottomLeft = r >= size - 8 && c < 8
      if (inTopLeft || inTopRight || inBottomLeft) continue

      hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619)
      grid[r][c] = Math.abs(hash) % 10 < 5
    }
  }

  return grid
}

export interface InlineQrSvgProps {
  seed: string
  label: string
}

/**
 * Deterministic SVG QR placeholder for QRIS and mobile-wallet fallback views.
 */
export function InlineQrSvg({ seed, label }: InlineQrSvgProps) {
  const matrix = useMemo(() => buildDeterministicQrMatrix(seed), [seed])
  const cellSize = 8
  const padding = 16
  const dim = matrix.length * cellSize + padding * 2

  return (
    <svg
      id="interdispo-qr-svg"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${dim} ${dim}`}
      width={200}
      height={200}
      role="img"
      aria-label={label}
      className="mx-auto rounded-lg border border-slate-200 bg-white"
    >
      <rect width={dim} height={dim} fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={padding + c * cellSize}
              y={padding + r * cellSize}
              width={cellSize}
              height={cellSize}
              fill="#01244D"
            />
          ) : null
        )
      )}
    </svg>
  )
}
