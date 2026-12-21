import Icon from '../Icon.jsx'

export default function SummaryCards({ todayCount, weeklyCount, monthCount, hasVisitFilter }) {
  const cards = [
    { label: 'Pengunjung Hari Ini', value: todayCount, icon: 'group', iconWrap: 'bg-secondary-container text-on-secondary-container', accent: 'from-secondary/20 to-transparent' },
    { label: 'Minggu Ini', value: weeklyCount, icon: 'view_week', iconWrap: 'bg-warm-coral/25 text-primary-container', accent: 'from-warm-coral/25 to-transparent' },
    { label: 'Bulan Ini', value: monthCount, icon: 'calendar_month', iconWrap: 'bg-primary-container text-secondary-container', accent: 'from-primary-container/15 to-transparent' }
  ]

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8 perspective-1200">
        {cards.map((card) => (
          <div key={card.label} className="glass-card tilt-card depth-surface p-6 rounded-2xl border border-white/60">
            <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br ${card.accent} blur-2xl pointer-events-none`} />
            <div className="flex items-start justify-between mb-5 relative">
              <div className={`w-12 h-12 rounded-xl ${card.iconWrap} flex items-center justify-center shadow-[0_10px_20px_rgba(74,57,48,0.10)]`}>
                <Icon name={card.icon} />
              </div>
              <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-on-surface-variant/60">SIKATAMA</span>
            </div>
            <p className="font-label-md text-label-md text-on-surface-variant relative">{card.label}</p>
            <h3 className="font-headline-lg text-[36px] leading-none mt-2 text-on-surface relative">{card.value}</h3>
          </div>
        ))}
      </div>

      {hasVisitFilter && (
        <p className="font-label-sm text-label-sm text-on-surface-variant -mt-4 mb-6">
          Angka ringkasan mengikuti filter/pencarian yang aktif.
        </p>
      )}
    </>
  )
}
