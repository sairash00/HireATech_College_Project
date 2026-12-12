import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import { Info } from 'lucide-react'
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

/* =========================================================================
   Corbel-inspired dashboard kit.
   Glass panes, pastel metric tiles, count-ups, sparklines, capsule bars,
   a ticked gauge, a hover donut and a weekday/slot heatmap — the pieces of
   the Corbel sales dashboard that read as "metrics and graphs", rebuilt for
   HireATech's warm theme and real API numbers.
   ========================================================================= */

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]
const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1]

function InfoDot({ text }: { text: string }) {
  return (
    <span
      className="inline-grid place-items-center rounded-full text-ink/45 outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
      tabIndex={0}
      role="note"
      aria-label={text}
      title={text}
    >
      <Info size={13} aria-hidden="true" />
    </span>
  )
}

/* ── count-up ───────────────────────────────────────────────────────────── */

export function CountUp({
  value,
  format = (n) => Math.round(n).toLocaleString('en-US'),
  duration = 1.2,
  delay = 0,
  className,
}: {
  value: number
  format?: (n: number) => string
  duration?: number
  delay?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => format(v))

  useEffect(() => {
    if (reduce) {
      mv.set(value)
      return
    }
    const controls = animate(mv, value, { duration, delay, ease: EASE })
    return () => controls.stop()
  }, [value, duration, delay, reduce, mv])

  return <motion.span className={className}>{text}</motion.span>
}

/* ── surfaces ───────────────────────────────────────────────────────────── */

/** The soft colour mesh from Corbel's page background. */
export function CorbelBackdrop() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[460px] overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute -left-28 -top-36 h-[26rem] w-[26rem] rounded-full bg-sky/60 blur-3xl" />
      <div className="absolute -right-20 top-4 h-[24rem] w-[24rem] rounded-full bg-peach/70 blur-3xl" />
      <div className="absolute left-1/3 -top-16 h-[20rem] w-[20rem] rounded-full bg-sage/60 blur-3xl" />
    </div>
  )
}

export function CorbelPanel({
  children,
  className,
  label,
}: {
  children: ReactNode
  className?: string
  label?: string
}) {
  return (
    <section
      aria-label={label}
      className={cn(
        'relative min-w-0 rounded-[22px] border border-white/70 bg-white/70 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_24px_48px_-34px_rgba(28,60,82,0.28)] backdrop-blur-sm',
        className,
      )}
    >
      {children}
    </section>
  )
}

/* ── segmented control ──────────────────────────────────────────────────── */

export function CorbelSegmented<T extends string>({
  items,
  value,
  onChange,
  label,
  small = false,
}: {
  items: { id: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label: string
  small?: boolean
}) {
  const index = Math.max(
    0,
    items.findIndex((item) => item.id === value),
  )
  return (
    <div
      role="group"
      aria-label={label}
      className="relative inline-grid auto-cols-fr grid-flow-col rounded-full bg-ink/[0.06] p-[3px]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-[3px] left-[3px] rounded-full bg-white shadow-[0_2px_8px_rgba(20,40,56,0.12)] transition-transform duration-500"
        style={{
          width: `calc((100% - 6px) / ${items.length})`,
          transform: `translateX(${index * 100}%)`,
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
      {items.map((item) => {
        const active = item.id === value
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative z-[1] inline-flex items-center justify-center rounded-full font-semibold transition-colors',
              small ? 'h-7 px-3 text-[11.5px]' : 'h-8 px-3.5 text-[12.5px]',
              active ? 'text-ink' : 'text-ink/50 hover:text-ink',
            )}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}

/* ── pills ──────────────────────────────────────────────────────────────── */

export function CorbelPill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'up' | 'down' | 'warn'
}) {
  const tones = {
    neutral: 'bg-ink/[0.07] text-ink/70',
    up: 'bg-[#d5eee4] text-[#22735c]',
    down: 'bg-[#f8e1da] text-[#b1412a]',
    warn: 'bg-[#f5ead2] text-[#85580a]',
  }
  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded-full px-2 text-[11px] font-bold',
        tones[tone],
      )}
    >
      {children}
    </span>
  )
}

/* ── metric tile ────────────────────────────────────────────────────────── */

type MetricTone = 'sky' | 'sage' | 'peach' | 'paper'

const METRIC_TONES: Record<MetricTone, string> = {
  sky: 'bg-sky',
  sage: 'bg-sage',
  peach: 'bg-peach',
  paper: 'border border-line/80 bg-white/80',
}

export function CorbelMetric({
  label,
  value,
  format,
  hint,
  tip,
  tone = 'paper',
  visual,
  footer,
  delay = 0,
}: {
  label: string
  value: number
  format?: (n: number) => string
  hint?: string
  tip?: string
  tone?: MetricTone
  visual?: ReactNode
  footer?: ReactNode
  delay?: number
}) {
  return (
    <motion.article
      className={cn(
        'grid min-w-0 content-start gap-3 rounded-[22px] px-5 pb-4 pt-[18px] max-sm:gap-2.5 max-sm:p-4',
        METRIC_TONES[tone],
      )}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: EASE, delay: 0.1 + delay }}
      whileHover={{ y: -3, transition: { duration: 0.4, ease: EASE } }}
    >
      <h2 className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink/70">
        {label}
        {tip ? <InfoDot text={tip} /> : null}
      </h2>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="whitespace-nowrap font-display text-[28px] font-extrabold leading-none tracking-[-0.035em] text-ink max-sm:text-[24px]">
            <CountUp value={value} format={format} duration={1.2} delay={0.35 + delay} />
          </p>
          {hint ? <p className="mt-2 text-[12.5px] leading-4 text-ink/60">{hint}</p> : null}
        </div>
        {visual ? (
          <div className="flex h-11 shrink-0 items-end justify-end" aria-hidden="true">
            {visual}
          </div>
        ) : null}
      </div>
      {footer ? (
        <div className="mt-0.5 border-t border-dashed border-ink/15 pt-2.5 text-[12.5px] font-semibold text-ink/70">
          {footer}
        </div>
      ) : null}
    </motion.article>
  )
}

/* ── sparkline ──────────────────────────────────────────────────────────── */

export function CorbelSpark({
  values,
  className,
  stroke = 'var(--color-ink)',
  fill = 'rgba(11,11,11,0.09)',
}: {
  values: number[]
  className?: string
  stroke?: string
  fill?: string
}) {
  const id = useId().replace(/:/g, '')
  const safe = values.length >= 2 ? values : [0, 0]
  const min = Math.min(...safe)
  const max = Math.max(...safe)
  const span = max - min || 1
  const points = safe.map((value, index) => {
    const x = (index / (safe.length - 1)) * 100
    const y = 38 - ((value - min) / span) * 30
    return [x, y] as const
  })
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const end = points[points.length - 1] ?? [100, 30]
  return (
    <svg viewBox="0 0 100 44" className={cn('h-11 w-[92px] overflow-visible', className)} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={fill} stopOpacity={1} />
          <stop offset="1" stopColor={fill} stopOpacity={0} />
        </linearGradient>
      </defs>
      <motion.path
        d={`${line} L100 44 L0 44 Z`}
        fill={`url(#${id}-fill)`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.5 }}
      />
      <motion.path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: EASE_IN_OUT, delay: 0.4 }}
      />
      <motion.circle
        cx={end[0]}
        cy={end[1]}
        r={2.8}
        fill="white"
        stroke={stroke}
        strokeWidth={2.2}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.45, ease: EASE, delay: 1.2 }}
      />
    </svg>
  )
}

/* ── mini bars ──────────────────────────────────────────────────────────── */

export function CorbelMiniBars({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(...values, 1)
  return (
    <span className={cn('flex h-full items-end gap-1', className)}>
      {values.map((value, index) => (
        <span
          key={index}
          className="relative h-full w-3 overflow-hidden rounded-full bg-ink/10"
        >
          <motion.span
            className={cn('absolute inset-x-0 bottom-0 rounded-full', index === values.length - 1 ? 'bg-ink' : 'bg-ink/35')}
            initial={{ height: 0 }}
            animate={{ height: `${Math.max(6, (value / max) * 100)}%` }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.35 + index * 0.08 }}
          />
        </span>
      ))}
    </span>
  )
}

/* ── mini ring ──────────────────────────────────────────────────────────── */

export function CorbelMiniRing({
  share,
  color = 'var(--color-accent)',
  label,
}: {
  share: number
  color?: string
  label?: string
}) {
  const clamped = Math.max(0, Math.min(1, share))
  return (
    <span className="relative grid h-11 w-11 place-items-center">
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="rgba(11,11,11,0.09)" />
        <motion.circle
          cx="22"
          cy="22"
          r="17"
          fill="none"
          strokeWidth={5}
          stroke={color}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: clamped }}
          transition={{ duration: 1.3, ease: EASE_IN_OUT, delay: 0.35 }}
        />
      </svg>
      <b className="absolute inset-0 grid place-items-center text-[10.5px] font-bold text-ink">
        {label ?? (
          <CountUp value={clamped * 100} format={(n) => `${Math.round(n)}%`} duration={1.3} delay={0.35} />
        )}
      </b>
    </span>
  )
}

/* ── gauge ──────────────────────────────────────────────────────────────── */

const TICKS = 31
const GAUGE_ARC = 'M30 125 A90 90 0 0 1 210 125'
const TICK_LINES = Array.from({ length: TICKS }, (_, index) => {
  const angle = Math.PI - (index / (TICKS - 1)) * Math.PI
  const r1 = 104
  const r2 = index % 5 === 0 ? 113 : 109
  return {
    x1: 120 + r1 * Math.cos(angle),
    y1: 125 - r1 * Math.sin(angle),
    x2: 120 + r2 * Math.cos(angle),
    y2: 125 - r2 * Math.sin(angle),
  }
})

export function CorbelGauge({
  score,
  format,
  sub,
  dark = false,
}: {
  /** 0 – 100, drives the arc, the ticks, the knob and the figure. */
  score: number
  format: (fraction: number) => string
  sub: string
  dark?: boolean
}) {
  const id = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const value = useMotionValue(0)
  const first = useRef(true)
  const clamped = Math.max(0, Math.min(100, score))
  const [lit, setLit] = useState(-1)

  useEffect(() => {
    if (reduce) {
      value.set(clamped)
      return
    }
    const controls = animate(value, clamped, {
      duration: 1.6,
      delay: first.current ? 0.3 : 0,
      ease: EASE_IN_OUT,
    })
    first.current = false
    return () => controls.stop()
  }, [clamped, reduce, value])

  const pathLength = useTransform(value, (v) => v / 100)
  const knobX = useTransform(value, (v) => 120 + 90 * Math.cos(Math.PI - (v / 100) * Math.PI))
  const knobY = useTransform(value, (v) => 125 - 90 * Math.sin(Math.PI - (v / 100) * Math.PI))
  const text = useTransform(value, (v) => format(v / 100))

  useMotionValueEvent(value, 'change', (v) => {
    const next = v > 0.5 ? Math.round((v / 100) * (TICKS - 1)) : -1
    setLit((previous) => (previous === next ? previous : next))
  })

  return (
    <div className="relative mx-auto mt-1 w-full max-w-[280px]">
      <svg viewBox="0 0 240 136" className="block h-auto w-full overflow-visible" role="img" aria-label={`${sub}: ${format(clamped / 100)}`}>
        <defs>
          <linearGradient id={`${id}-gauge`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={dark ? '#8ec3ea' : '#c9e4ea'} />
            <stop offset="0.55" stopColor={dark ? '#ffffff' : 'var(--color-ink)'} />
            <stop offset="1" stopColor="var(--color-accent)" />
          </linearGradient>
        </defs>
        {TICK_LINES.map((tick, index) => (
          <line
            key={index}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={dark ? 'rgba(255,255,255,0.85)' : 'var(--color-ink)'}
            strokeWidth={2}
            strokeLinecap="round"
            style={{ opacity: index <= lit ? 0.8 : 0.14, transition: 'opacity 0.25s' }}
          />
        ))}
        <path d={GAUGE_ARC} fill="none" stroke={dark ? 'rgba(255,255,255,0.14)' : 'rgba(11,11,11,0.08)'} strokeWidth={16} strokeLinecap="round" />
        <motion.path d={GAUGE_ARC} fill="none" stroke={`url(#${id}-gauge)`} strokeWidth={16} strokeLinecap="round" style={{ pathLength }} />
        <motion.circle r={10} cx={knobX} cy={knobY} fill={dark ? '#0b0b0b' : 'white'} stroke={dark ? '#ffffff' : 'var(--color-ink)'} strokeWidth={3} />
        <motion.circle r={4} cx={knobX} cy={knobY} fill={dark ? '#ffffff' : 'var(--color-ink)'} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-0.5">
        <p className="flex items-end gap-1.5">
          <motion.b className="font-display text-[34px] font-extrabold leading-none tracking-[-0.04em]">{text}</motion.b>
        </p>
        <small className={cn('text-[11.5px]', dark ? 'text-white/60' : 'text-ink/50')}>{sub}</small>
      </div>
    </div>
  )
}

/* ── donut ──────────────────────────────────────────────────────────────── */

export interface CorbelSlice {
  label: string
  value: number
  color: string
}

export function CorbelDonut({
  data,
  centerLabel,
  className,
}: {
  data: CorbelSlice[]
  centerLabel: string
  className?: string
}) {
  const [focus, setFocus] = useState(-1)
  const total = data.reduce((sum, slice) => sum + slice.value, 0)
  const shares = data.map((slice) => (total > 0 ? (slice.value / total) * 100 : 0))
  // Prefix sums instead of a mutable cursor, so nothing is reassigned in render.
  const segments = shares.map((share, index) => ({
    share,
    start: shares.slice(0, index).reduce((sum, value) => sum + value, 0),
  }))
  const biggest = data.reduce(
    (best, slice, index) => (slice.value > (data[best]?.value ?? -1) ? index : best),
    0,
  )
  const active = focus < 0 ? biggest : focus
  const activeSlice = data[active]

  return (
    <div className={cn('grid grid-cols-[minmax(0,1fr)_168px] items-center gap-5 max-sm:grid-cols-1', className)}>
      <div className="min-w-0">
        <p className="font-display text-[30px] font-extrabold leading-none tracking-[-0.035em] text-ink">
          <CountUp value={total} duration={1.1} delay={0.25} />
        </p>
        <p className="mt-1.5 text-[12.5px] text-ink/50">{centerLabel}</p>
        <ul className="m-0 mt-3.5 grid list-none gap-0.5 p-0">
          {data.map((slice, index) => {
            const share = total > 0 ? Math.round((slice.value / total) * 100) : 0
            return (
              <li key={slice.label}>
                <button
                  type="button"
                  aria-pressed={focus === index}
                  aria-label={`${slice.label}: ${slice.value} (${share}%)`}
                  onPointerEnter={() => setFocus(index)}
                  onPointerLeave={() => setFocus(-1)}
                  onFocus={() => setFocus(index)}
                  onBlur={() => setFocus(-1)}
                  onClick={() => setFocus((current) => (current === index ? -1 : index))}
                  className={cn(
                    '-ml-2 flex w-full items-center gap-2.5 rounded-[9px] px-2 py-1.5 text-left transition-[background-color,opacity] duration-200 hover:bg-ink/[0.05]',
                    focus >= 0 && focus !== index ? 'opacity-40' : '',
                  )}
                >
                  <i className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: slice.color }} />
                  <span className="flex-1 truncate text-[12.5px] text-ink/65">{slice.label}</span>
                  <b className="text-[12.5px] font-semibold text-ink">{slice.value}</b>
                  <span className="w-9 text-right text-[11px] text-ink/40">{share}%</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="relative aspect-square w-[168px] max-sm:row-start-1 max-sm:w-40 max-sm:justify-self-center">
        <svg viewBox="0 0 160 160" className="block h-full w-full overflow-visible" role="img" aria-label={centerLabel}>
          <circle cx="80" cy="80" r="62" fill="none" stroke="rgba(11,11,11,0.06)" strokeWidth={20} />
          {data.map((slice, index) => {
            const segment = segments[index]
            const share = Math.max(0, (segment?.share ?? 0) - 1.1)
            return (
              <motion.circle
                key={slice.label}
                cx="80"
                cy="80"
                r="62"
                fill="none"
                strokeWidth={20}
                stroke={slice.color}
                className="cursor-pointer"
                onPointerEnter={() => setFocus(index)}
                onPointerLeave={() => setFocus(-1)}
                initial={{ pathLength: 0, rotate: -90 }}
                animate={{
                  pathLength: share / 100,
                  rotate: -90 + ((segment?.start ?? 0) + 0.55) * 3.6,
                  opacity: focus < 0 || focus === index ? 1 : 0.32,
                  scale: focus === index ? 1.06 : 1,
                }}
                transition={{
                  pathLength: { duration: 1, ease: EASE_IN_OUT, delay: 0.2 + index * 0.12 },
                  rotate: { duration: 1, ease: EASE_IN_OUT, delay: 0.2 + index * 0.12 },
                  default: { duration: 0.4, ease: EASE },
                }}
                style={{ originX: '50%', originY: '50%' }}
              />
            )
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <b className="font-display text-[26px] font-extrabold leading-none tracking-[-0.03em] text-ink">
            {activeSlice && total > 0 ? `${Math.round((activeSlice.value / total) * 100)}%` : '—'}
          </b>
          <small className="mt-1 max-w-[92px] truncate text-[11px] text-ink/50">
            {activeSlice?.label ?? centerLabel}
          </small>
        </div>
      </div>
    </div>
  )
}

/* ── capsule bar chart ──────────────────────────────────────────────────── */

export interface CorbelBarDatum {
  label: string
  value: number
  detail?: string
}

function niceMax(value: number) {
  if (value <= 4) return 4
  const power = 10 ** Math.floor(Math.log10(value))
  const fraction = value / power
  const step = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return step * power
}

export function CorbelTrendBars({
  data,
  unit = '',
  height = 220,
}: {
  data: CorbelBarDatum[]
  unit?: string
  height?: number
}) {
  const max = niceMax(Math.max(...data.map((item) => item.value), 1))
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const done = data.filter((item) => item.value > 0).length
  const average = done > 0 ? total / done : 0
  const grid = [1, 0.75, 0.5, 0.25, 0]

  return (
    <div className="relative">
      <div className="relative" style={{ height }}>
        <div className="absolute inset-0" aria-hidden="true">
          {grid.map((fraction) => (
            <div
              key={fraction}
              className="absolute inset-x-0 flex items-center"
              style={{ top: `${(1 - fraction) * 100}%` }}
            >
              <span className="w-9 pr-2 text-right text-[10.5px] text-ink/40">
                {Math.round(max * fraction)}
              </span>
              <span className="h-0 flex-1 border-t border-dashed border-ink/10" />
            </div>
          ))}
        </div>

        {average > 0 ? (
          <div
            className="pointer-events-none absolute left-9 right-0 z-[2] border-t-[1.5px] border-dashed border-accent/70"
            style={{ top: `${(1 - average / max) * 100}%` }}
            aria-hidden="true"
          >
            <span className="absolute -top-[18px] right-0 rounded-md bg-accent-soft px-1.5 py-px text-[10.5px] font-semibold text-accent">
              avg {average.toFixed(1)}
              {unit}
            </span>
          </div>
        ) : null}

        <div className="absolute inset-y-0 left-9 right-0 flex items-end gap-1 sm:gap-2">
          {data.map((item, index) => {
            const percent = Math.min(100, (item.value / max) * 100)
            return (
              <div
                key={`${item.label}-${index}`}
                tabIndex={0}
                role="img"
                aria-label={`${item.label}: ${item.value}${unit}${item.detail ? `, ${item.detail}` : ''}`}
                className="group relative flex h-full min-w-0 flex-1 items-end justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
              >
                <span
                  className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1.5 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                  style={{ bottom: `calc(${percent}% + 8px)` }}
                >
                  {item.label}: {item.value}
                  {unit}
                </span>
                <span className="relative h-full w-[min(26px,72%)] overflow-hidden rounded-full bg-ink/[0.06]">
                  <motion.span
                    className={cn(
                      'absolute inset-x-0 bottom-0 rounded-full',
                      index === data.length - 1 ? 'bg-accent' : 'bg-ink',
                    )}
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(item.value > 0 ? 2 : 0, percent)}%` }}
                    transition={{ duration: 0.85, ease: EASE, delay: 0.25 + index * 0.035 }}
                  />
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-2 flex gap-1 pl-9 sm:gap-2">
        {data.map((item, index) => (
          <span
            key={`${item.label}-label-${index}`}
            className={cn(
              'flex-1 text-center text-[10.5px] text-ink/45',
              data.length > 8 && index % 2 === 1 ? 'max-sm:hidden' : '',
            )}
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  )
}

/* ── heatmap ────────────────────────────────────────────────────────────── */

const SAGE_SCALE = ['#f2f1ec', '#dceadf', '#b9d8c4', '#8bbba2', '#5c9678']
const SKY_SCALE = ['#f1f2f4', '#dceaf3', '#b8d7e8', '#88b8d4', '#5891b3']

export function CorbelHeatmap({
  data,
  rows,
  cols,
  scale = 'sage',
  unit = '',
  max,
}: {
  data: number[][]
  rows: string[]
  cols: string[]
  scale?: 'sage' | 'sky'
  unit?: string
  max?: number
}) {
  const colors = scale === 'sage' ? SAGE_SCALE : SKY_SCALE
  const top = max ?? Math.max(...data.flat(), 1)
  const level = (value: number) => {
    if (value <= 0) return 0
    return Math.min(colors.length - 1, Math.max(1, Math.ceil((value / top) * (colors.length - 1))))
  }

  return (
    <div className="relative">
      <div className="mb-2.5 flex items-center justify-end gap-1.5 text-[10.5px] text-ink/45" aria-hidden="true">
        <span>0</span>
        {colors.map((color) => (
          <i key={color} className="h-3 w-3 rounded-[4px]" style={{ background: color }} />
        ))}
        <span>{top}{unit ? ` ${unit}` : ''}</span>
      </div>
      <div
        className="grid items-center gap-1.5"
        style={{ gridTemplateColumns: `72px repeat(${cols.length}, minmax(0, 1fr))` }}
        role="img"
        aria-label={`${rows.length} time slots across ${cols.length} days`}
      >
        <span />
        {cols.map((col) => (
          <span key={col} className="text-center text-[10.5px] text-ink/45">
            {col}
          </span>
        ))}
        {data.map((row, rowIndex) => (
          <Fragment key={rows[rowIndex] ?? rowIndex}>
            <span className="whitespace-nowrap text-[10.5px] text-ink/45">{rows[rowIndex]}</span>
            {row.map((value, columnIndex) => {
              const tone = colors[level(value)] ?? colors[0]
              return (
                <motion.span
                  key={`${rowIndex}-${columnIndex}`}
                  className="h-8 rounded-[9px] transition-transform duration-200 hover:scale-[1.06]"
                  style={{ background: tone, boxShadow: 'inset 0 0 0 1px rgba(11,11,11,0.03)' }}
                  initial={{ scale: 0.35, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: 0.55,
                    ease: EASE,
                    delay: 0.3 + (rowIndex * cols.length + columnIndex) * 0.018,
                  }}
                  title={`${cols[columnIndex] ?? ''} ${rows[rowIndex] ?? ''}: ${value}${unit ? ` ${unit}` : ''}`}
                />
              )
            })}
          </Fragment>
        ))}
      </div>
    </div>
  )
}


