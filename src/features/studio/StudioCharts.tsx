import { useEffect, useRef, useState } from 'react'
import { formatDayShort, weekdayLabel, type StudioDayPoint } from '../../lib/studioStats'

/** Measured width of a block, so SVG charts draw at real pixels and text stays 12px or more. */
function useElementWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const measure = () => setWidth(Math.max(0, Math.floor(node.getBoundingClientRect().width)))
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

function useIsWide(): boolean {
  const [wide, setWide] = useState(() => (typeof window !== 'undefined' ? window.matchMedia('(min-width: 48rem)').matches : false))
  useEffect(() => {
    const media = window.matchMedia('(min-width: 48rem)')
    const onChange = () => setWide(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return wide
}

function niceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1
  const exponent = Math.floor(Math.log10(value))
  const base = 10 ** exponent
  const fraction = value / base
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return Math.max(1, nice * base)
}

/**
 * Views per day line chart, plain SVG. Draws at the measured container width with a minimum
 * height of 160px on phones and 200px at 768 and up. The wrapper carries role="img" and a
 * summary label; a visually hidden table holds the same daily numbers.
 */
export function ViewsLineChart({ series, rangeLabel }: { series: StudioDayPoint[]; rangeLabel: string }) {
  const [wrapRef, width] = useElementWidth<HTMLDivElement>()
  const wide = useIsWide()
  const height = wide ? 200 : 160
  const padLeft = 34
  const padRight = 10
  const padTop = 12
  const padBottom = 24
  const innerW = Math.max(1, width - padLeft - padRight)
  const innerH = Math.max(1, height - padTop - padBottom)
  const values = series.map((point) => (Number.isFinite(point.views) ? Math.max(0, point.views) : 0))
  const peak = values.reduce((max, value) => Math.max(max, value), 0)
  const yMax = niceMax(peak)
  const total = values.reduce((sum, value) => sum + value, 0)
  const peakIndex = values.indexOf(peak)
  const xFor = (index: number) => padLeft + (series.length <= 1 ? innerW / 2 : (index / (series.length - 1)) * innerW)
  const yFor = (value: number) => padTop + innerH - (value / yMax) * innerH
  const path = values.map((value, index) => `${index === 0 ? 'M' : 'L'}${xFor(index).toFixed(1)},${yFor(value).toFixed(1)}`).join(' ')
  const ticks = [0, 0.5, 1].map((fraction) => Math.round(yMax * fraction))
  const first = series[0]
  const last = series[series.length - 1]
  const mid = series[Math.floor((series.length - 1) / 2)]
  const showDots = series.length <= 31
  const summary =
    series.length === 0
      ? `Views per day for ${rangeLabel}.`
      : peak > 0
        ? `Views per day over ${rangeLabel}, ${formatDayShort(first.day)} to ${formatDayShort(last.day)}: ${total} views in total, peak of ${peak} on ${formatDayShort(series[peakIndex]?.day ?? last.day)}.`
        : `Views per day over ${rangeLabel}, ${formatDayShort(first.day)} to ${formatDayShort(last.day)}: no views yet.`

  return (
    <figure className="m-0">
      <div ref={wrapRef} role="img" aria-label={summary} className="w-full" style={{ minHeight: height }}>
        {width > 0 ? (
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="block overflow-visible text-text-3">
            {ticks.map((tick, tickIndex) => {
              const y = yFor(tick)
              return (
                <g key={`${tick}-${tickIndex}`}>
                  <line x1={padLeft} x2={width - padRight} y1={y} y2={y} className="stroke-line" strokeWidth="1" />
                  <text x={padLeft - 6} y={y + 4} textAnchor="end" className="fill-text-3 text-micro">
                    {tick}
                  </text>
                </g>
              )
            })}
            <path d={path} fill="none" className="stroke-accent" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {showDots
              ? values.map((value, index) => (
                  <circle key={series[index]?.day ?? index} cx={xFor(index)} cy={yFor(value)} r={value > 0 ? 2.5 : 1.5} className={value > 0 ? 'fill-accent' : 'fill-line-strong'} />
                ))
              : null}
            {first ? (
              <text x={padLeft} y={height - 6} textAnchor="start" className="fill-text-3 text-micro">
                {formatDayShort(first.day)}
              </text>
            ) : null}
            {mid && series.length > 2 ? (
              <text x={xFor(Math.floor((series.length - 1) / 2))} y={height - 6} textAnchor="middle" className="fill-text-3 text-micro">
                {formatDayShort(mid.day)}
              </text>
            ) : null}
            {last && series.length > 1 ? (
              <text x={width - padRight} y={height - 6} textAnchor="end" className="fill-text-3 text-micro">
                {formatDayShort(last.day)}
              </text>
            ) : null}
          </svg>
        ) : (
          <div style={{ height }} aria-hidden="true" />
        )}
      </div>
      <div className="sr-only">
      <table>
        <caption>Views per day for {rangeLabel}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Views</th>
          </tr>
        </thead>
        <tbody>
          {series.map((point) => (
            <tr key={point.day}>
              <th scope="row">{point.day}</th>
              <td>{point.views}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  )
}

/** 60 x 24 trend line for a KPI card. Shown only when the range covers 7 or more days. */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const clean = values.map((value) => (Number.isFinite(value) ? Math.max(0, value) : 0))
  const max = clean.reduce((top, value) => Math.max(top, value), 0)
  const count = Math.max(1, clean.length)
  const points = clean
    .map((value, index) => {
      const x = count === 1 ? 30 : (index / (count - 1)) * 58 + 1
      const y = max > 0 ? 22 - (value / max) * 20 : 22
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const summary = max > 0 ? `${label}: trend over ${clean.length} days, peak ${max}.` : `${label}: no activity yet in this range.`
  return (
    <svg width="60" height="24" viewBox="0 0 60 24" role="img" aria-label={summary} className="shrink-0 text-accent">
      <line x1="1" x2="59" y1="22" y2="22" className="stroke-line" strokeWidth="1" />
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

/**
 * 7 x 24 heatmap of view_start counts in Studio time zone. Mon first, 00 to 23 across.
 * Role img carries the summary; a visually hidden table lists every non-zero cell.
 */
export function BestTimeHeatmap({ heat, max }: { heat: number[][]; max: number }) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 1
  const cells: Array<{ day: string; hour: number; count: number }> = []
  for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
    for (let hour = 0; hour < 24; hour += 1) {
      const count = heat[dayIndex]?.[hour] ?? 0
      if (count > 0) cells.push({ day: weekdayLabel(dayIndex), hour, count })
    }
  }
  const summary =
    cells.length === 0
      ? 'Best time to post heatmap: no views recorded yet.'
      : `Best time to post heatmap of views by weekday and hour, ${cells.length} active hours, busiest hour has ${cells.reduce((top, cell) => Math.max(top, cell.count), 0)} views.`
  return (
    <figure className="m-0">
      <div role="img" aria-label={summary}>
        <div className="flex flex-col gap-[3px]">
          {Array.from({ length: 7 }, (_, dayIndex) => (
            <div key={dayIndex} className="grid grid-cols-[28px_repeat(24,minmax(0,1fr))] items-center gap-[2px]">
              <span aria-hidden="true" className="text-micro font-medium text-text-3">
                {weekdayLabel(dayIndex)}
              </span>
              {Array.from({ length: 24 }, (_, hour) => {
                const count = heat[dayIndex]?.[hour] ?? 0
                const level = count > 0 ? Math.max(0.16, Math.min(1, count / safeMax)) : 0
                return (
                  <span
                    key={hour}
                    aria-hidden="true"
                    className="block h-3.5 rounded-[2px] md:h-4"
                    style={{
                      backgroundColor: count > 0 ? `color-mix(in srgb, var(--color-accent) ${Math.round(level * 100)}%, var(--color-surface-2))` : 'var(--color-surface-2)',
                    }}
                  />
                )
              })}
            </div>
          ))}
          <div aria-hidden="true" className="ml-[30px] flex justify-between pr-0.5 pt-0.5 text-micro text-text-3">
            <span>00</span>
            <span>06</span>
            <span>12</span>
            <span>18</span>
            <span>23</span>
          </div>
        </div>
        <div aria-hidden="true" className="mt-2 flex items-center gap-1.5 text-micro text-text-3">
          <span>Fewer</span>
          {[0, 0.25, 0.5, 0.75, 1].map((level) => (
            <span
              key={level}
              className="block size-3 rounded-[2px]"
              style={{
                backgroundColor: level > 0 ? `color-mix(in srgb, var(--color-accent) ${Math.round(level * 100)}%, var(--color-surface-2))` : 'var(--color-surface-2)',
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
      <div className="sr-only">
      <table>
        <caption>Views by weekday and hour in {`the selected time zone`}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Hour</th>
            <th scope="col">Views</th>
          </tr>
        </thead>
        <tbody>
          {cells.map((cell) => (
            <tr key={`${cell.day}-${cell.hour}`}>
              <th scope="row">{cell.day}</th>
              <td>{String(cell.hour).padStart(2, '0')}:00</td>
              <td>{cell.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  )
}
