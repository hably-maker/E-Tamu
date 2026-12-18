import { useMemo, useState } from 'react'

const MODE_COPY = {
  daily: {
    title: 'Tren Kunjungan Hari Kerja',
    desc: 'Lima hari kerja terakhir untuk memantau hari tersibuk.'
  },
  weekly: {
    title: 'Tren Kunjungan Mingguan',
    desc: 'Delapan minggu terakhir untuk melihat arah tren mingguan.'
  },
  monthly: {
    title: 'Tren Kunjungan Bulanan',
    desc: 'Enam bulan terakhir untuk membaca pola kunjungan bulanan.'
  }
}

const MODES = [
  { id: 'daily', label: 'Harian' },
  { id: 'weekly', label: 'Mingguan' },
  { id: 'monthly', label: 'Bulanan' }
]

function niceMax(value) {
  const v = Math.max(1, value)
  if (v <= 4) return 4
  const magnitude = 10 ** Math.floor(Math.log10(v))
  const step = magnitude / 2
  const m = Math.ceil(v / step) * step
  // make divisible by 4 for clean ticks
  return Math.ceil(m / 4) * 4
}

export default function VisitChart({ chartMode, setChartMode, daily, weekly, monthly, error }) {
  const [activeIndex, setActiveIndex] = useState(null)
  const dataset = chartMode === 'daily' ? daily : chartMode === 'weekly' ? weekly : monthly
  const copy = MODE_COPY[chartMode]

  const { max, ticks, total, peak } = useMemo(() => {
    const counts = dataset.map((d) => Number(d.count) || 0)
    const rawMax = Math.max(0, ...counts)
    const m = niceMax(rawMax)
    const step = m / 4
    const t = [m, m - step, m - step * 2, m - step * 3, 0].map((v) => {
      const rounded = Math.round(v * 100) / 100
      return Number.isInteger(rounded) ? rounded : rounded
    })
    const uniqueTicks = [...new Set(t)]
    const sum = counts.reduce((a, b) => a + b, 0)
    const peakValue = Math.max(0, ...counts)
    return { max: m, ticks: uniqueTicks, total: sum, peak: peakValue }
  }, [dataset])

  const chartHeight = 220
  const points = useMemo(() => {
    const n = dataset.length
    if (n === 0) return []
    const pad = n > 1 ? 6 : 50
    return dataset.map((d, i) => {
      const count = Number(d.count) || 0
      const x = n === 1 ? 50 : pad + (i / (n - 1)) * (100 - pad * 2)
      const y = 100 - (count / max) * 100
      return { x, y, count, label: d.label }
    })
  }, [dataset, max])

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x} 100 L ${points[0].x} 100 Z`
    : ''

  return (
    <div className="glass-card lift-card rounded-2xl p-6 mb-8 border border-white/60 shadow-[0_14px_36px_rgba(15,23,42,0.06)]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between mb-6">
        <div className="min-w-0">
          <p className="font-label-sm text-label-sm text-secondary tracking-[0.08em] uppercase mb-1">
            Analitik Kunjungan
          </p>
          <h4 className="font-headline-md text-headline-md text-on-surface mb-1">{copy.title}</h4>
          <p className="font-body-sm text-body-sm text-on-surface-variant">{copy.desc}</p>
          {error && (
            <p className="font-label-sm text-label-sm text-on-error-container bg-error-container px-3 py-2 rounded-lg mt-3">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-4 px-4 py-2 rounded-lg bg-surface-container-low border border-outline-variant/40">
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Total</p>
              <p className="font-headline-md text-headline-md text-on-surface leading-none mt-1">{total}</p>
            </div>
            <div className="w-px h-8 bg-outline-variant/60" aria-hidden="true" />
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Puncak</p>
              <p className="font-headline-md text-headline-md text-on-surface leading-none mt-1">{peak}</p>
            </div>
          </div>

          <div className="flex rounded-lg bg-surface-container-low p-1 border border-outline-variant/40">
            {MODES.map((mode) => (
              <button
                key={mode.id}
                onClick={() => {
                  setChartMode(mode.id)
                  setActiveIndex(null)
                }}
                className={`px-3 py-1.5 rounded-md font-label-sm text-label-sm transition-all ${
                  chartMode === mode.id
                    ? 'bg-secondary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative">
        <div className="flex gap-3 sm:gap-4">
          <div
            className="relative shrink-0 pr-1"
            style={{ height: chartHeight + 40, width: 32 }}
            aria-hidden="true"
          >
            <div className="relative" style={{ height: chartHeight }}>
              {ticks.map((tick, i) => {
                const top = 100 - (tick / max) * 100
                return (
                  <span
                    key={`${tick}-${i}`}
                    className="absolute right-0 font-label-sm text-label-sm text-on-surface-variant/80 tabular-nums leading-none"
                    style={{ top: `${top}%`, transform: 'translateY(-50%)' }}
                  >
                    {tick}
                  </span>
                )
              })}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="relative" style={{ height: chartHeight }}>
              <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                {ticks.map((tick, i) => {
                  const top = 100 - (tick / max) * 100
                  return (
                    <div
                      key={`${tick}-${i}`}
                      className="absolute left-0 right-0 border-t border-outline-variant/35"
                      style={{ top: `${top}%` }}
                    />
                  )
                })}
              </div>

              <svg
                className="absolute inset-0 w-full h-full overflow-visible"
                viewBox={`0 0 100 100`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="visitAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {areaPath && <path d={areaPath} fill="url(#visitAreaGradient)" className="text-secondary" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-secondary"
                  />
                )}
              </svg>

              <div className="absolute inset-0">
                {points.map((p, i) => {
                  const isActive = activeIndex === i
                  return (
                    <div
                      key={`${p.label}-${i}`}
                      className="absolute"
                      style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}
                      onMouseEnter={() => setActiveIndex(i)}
                      onMouseLeave={() => setActiveIndex(null)}
                    >
                      <button
                        type="button"
                        onFocus={() => setActiveIndex(i)}
                        onBlur={() => setActiveIndex(null)}
                        className="relative flex items-center justify-center w-8 h-8 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 rounded-full"
                        aria-label={`${p.label}: ${p.count} kunjungan`}
                      >
                        <span className={`block rounded-full border-2 border-secondary bg-surface transition-all ${isActive ? 'w-3.5 h-3.5 bg-secondary' : 'w-2.5 h-2.5'}`} />
                        <div
                          className={`absolute left-1/2 -translate-x-1/2 bottom-full mb-3 z-10 px-2.5 py-1.5 rounded-lg bg-inverse-surface text-inverse-on-surface shadow-sm transition-all duration-200 pointer-events-none ${
                            isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
                          }`}
                        >
                          <p className="font-label-sm text-label-sm font-bold whitespace-nowrap leading-none">{p.count} kunjungan</p>
                          <p className="font-label-sm text-label-sm opacity-80 whitespace-nowrap leading-none mt-1">{p.label}</p>
                        </div>
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="relative mt-3 h-10">
              {points.map((p, i) => {
                const isActive = activeIndex === i
                return (
                  <div
                    key={`${p.label}-label-${i}`}
                    className="absolute text-center"
                    style={{ left: `${p.x}%`, transform: 'translateX(-50%)', width: `${Math.max(14, 100 / Math.max(points.length, 1))}%` }}
                  >
                    <p
                      className={`font-label-sm text-label-sm tabular-nums leading-none mb-1 transition-colors ${
                        isActive ? 'text-on-surface' : 'text-on-surface-variant'
                      }`}
                    >
                      {p.count}
                    </p>
                    <p
                      className="font-label-sm text-label-sm text-on-surface-variant leading-tight truncate"
                      title={p.label}
                    >
                      {p.label}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
