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
  if (v <= 5) return 5
  const magnitude = 10 ** Math.floor(Math.log10(v))
  const step = magnitude / 2
  return Math.ceil(v / step) * step
}

export default function VisitChart({ chartMode, setChartMode, daily, weekly, monthly, error }) {
  const [activeIndex, setActiveIndex] = useState(null)
  const dataset = chartMode === 'daily' ? daily : chartMode === 'weekly' ? weekly : monthly
  const copy = MODE_COPY[chartMode]

  const { max, ticks, total, peak } = useMemo(() => {
    const counts = dataset.map((d) => Number(d.count) || 0)
    const rawMax = Math.max(0, ...counts)
    const m = niceMax(rawMax)
    const t = [m, Math.round((m * 3) / 4), Math.round(m / 2), Math.round(m / 4), 0]
    const uniqueTicks = [...new Set(t)]
    const sum = counts.reduce((a, b) => a + b, 0)
    const peakValue = Math.max(0, ...counts)
    return { max: m, ticks: uniqueTicks, total: sum, peak: peakValue }
  }, [dataset])

  const chartHeight = 220

  return (
    <div className="glass-card rounded-xl p-6 mb-8 shadow-sm overflow-hidden">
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
            className="flex flex-col justify-between shrink-0 pb-10 pr-1"
            style={{ height: chartHeight + 40 }}
            aria-hidden="true"
          >
            {ticks.map((tick, i) => (
              <span
                key={`${tick}-${i}`}
                className="font-label-sm text-label-sm text-on-surface-variant/80 tabular-nums leading-none -translate-y-1/2"
              >
                {tick}
              </span>
            ))}
          </div>

          <div className="flex-1 min-w-0">
            <div className="relative" style={{ height: chartHeight }}>
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none" aria-hidden="true">
                {ticks.map((tick, i) => (
                  <div key={`${tick}-${i}`} className="border-t border-outline-variant/35 w-full" />
                ))}
              </div>

              <div className="absolute inset-0 flex items-end gap-2 sm:gap-3 md:gap-4 px-1">
                {dataset.map((d, i) => {
                  const count = Number(d.count) || 0
                  const heightPct = max > 0 ? (count / max) * 100 : 0
                  const isActive = activeIndex === i
                  const isPeak = count === peak && peak > 0

                  return (
                    <div
                      key={`${d.label}-${i}`}
                      className="flex-1 min-w-0 h-full flex flex-col justify-end items-center group"
                      onMouseEnter={() => setActiveIndex(i)}
                      onMouseLeave={() => setActiveIndex(null)}
                    >
                      <div className="relative w-full h-full flex items-end justify-center">
                        <div
                          className={`absolute left-1/2 -translate-x-1/2 -top-1 z-10 px-2.5 py-1.5 rounded-lg bg-inverse-surface text-inverse-on-surface shadow-sm transition-all duration-200 pointer-events-none ${
                            isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
                          }`}
                        >
                          <p className="font-label-sm text-label-sm font-bold whitespace-nowrap leading-none">{count} kunjungan</p>
                          <p className="font-label-sm text-label-sm opacity-80 whitespace-nowrap leading-none mt-1">{d.label}</p>
                        </div>

                        <button
                          type="button"
                          onFocus={() => setActiveIndex(i)}
                          onBlur={() => setActiveIndex(null)}
                          className="w-full max-w-[56px] h-full flex items-end justify-center rounded-t-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                          aria-label={`${d.label}: ${count} kunjungan`}
                        >
                          <span
                            className={`w-full rounded-t-xl transition-all duration-500 ease-out ${
                              isPeak ? 'bg-secondary' : 'bg-secondary/75 group-hover:bg-secondary'
                            } ${isActive ? 'bg-secondary' : ''}`}
                            style={{
                              height: `${heightPct}%`,
                              minHeight: count > 0 ? '10px' : '2px',
                              opacity: count === 0 ? 0.35 : 1
                            }}
                          />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex gap-2 sm:gap-3 md:gap-4 px-1 mt-3">
              {dataset.map((d, i) => {
                const count = Number(d.count) || 0
                const isActive = activeIndex === i
                return (
                  <div key={`${d.label}-label-${i}`} className="flex-1 min-w-0 text-center">
                    <p
                      className={`font-label-sm text-label-sm tabular-nums leading-none mb-1 transition-colors ${
                        isActive ? 'text-on-surface' : 'text-on-surface-variant'
                      }`}
                    >
                      {count}
                    </p>
                    <p
                      className="font-label-sm text-label-sm text-on-surface-variant leading-tight truncate"
                      title={d.label}
                    >
                      {d.label}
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
