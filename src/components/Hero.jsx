import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { useSiteSettings } from '../context/SiteSettingsContext.jsx'
import { supabase } from '../lib/supabase.js'

const HERO_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCNc6k0dBr0lnA31b6QZiwAxY-0S-amflEhT6VxQaJFHWOd4OeJUlnLtyk4wRlF0nQeicJtG0BHK66kMX3_3HnDLDuM1AqiMEga3m4f5kJdn7x9Mkf-5wBUI--CYnFK7EgbOejo7Vws1RyyUBKprLi1cNBxzD4F7qcNkyoYLPuniaA2MDroWv6nSwYDS9gj7Nx-YoTZ2mX2JDYtjI5jBA7hUiEgZhLAPHQHFHNEgZO_iHOPnveGkFOzJlu7AYb1qhA0P9yrRkJ0brI'

export default function Hero() {
  const { settings, loading } = useSiteSettings()
  const bg = settings.hero_bg_url || HERO_IMAGE

  const [now, setNow] = useState(new Date())
  const [visitorCount, setVisitorCount] = useState(0)

  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(clock)
  }, [])

  useEffect(() => {
    const loadCount = async () => {
      // Pakai RPC count-only agar tabel visits/visitors tidak perlu dibuka untuk SELECT publik.
      const { data, error } = await supabase.rpc('public_visits_today_count', {
        p_tz_offset_minutes: -new Date().getTimezoneOffset()
      })
      if (!error && typeof data === 'number') setVisitorCount(data)
    }

    loadCount()
    const interval = setInterval(loadCount, 30000)
    return () => clearInterval(interval)
  }, [])

  const time = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
  const date = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  return (
    <section className="hero-section relative min-h-[640px] lg:min-h-full lg:flex-1 flex items-center overflow-x-clip bg-primary-container">
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div
          className={`w-full h-full bg-cover brightness-[0.62] transition-opacity duration-700 ${
            loading ? 'opacity-0' : 'opacity-100'
          }`}
          style={{ backgroundImage: `url('${bg}')`, backgroundPosition: settings.hero_bg_pos === 'top' ? '50% 0%' : settings.hero_bg_pos === 'bottom' ? '50% 100%' : (settings.hero_bg_pos === 'center' || !settings.hero_bg_pos ? '50% 50%' : settings.hero_bg_pos) }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2a211c]/72 via-[#2a211c]/32 to-transparent" />
        <div className="absolute inset-0 grid-pattern opacity-30" />
      </div>

      {/* Decorative 3D orbs */}
      <div className="floating-orb orb-alt hidden md:block" style={{ width: 260, height: 260, right: '8%', top: '10%', background: 'radial-gradient(circle at 30% 30%, rgba(230,141,128,0.42), rgba(183,125,122,0.08) 60%, transparent 70%)' }} />
      <div className="floating-orb hidden md:block" style={{ width: 180, height: 180, left: '6%', bottom: '14%', background: 'radial-gradient(circle at 30% 30%, rgba(255,251,247,0.38), rgba(255,251,247,0.02) 65%, transparent 72%)' }} />

      <div className="container mx-auto px-margin-mobile md:px-margin-desktop relative z-10 h-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="hidden xl:flex xl:col-span-3 items-end justify-start self-end pb-10">
          <div className="scene-3d">
            <div className="layer-3d w-[240px] rounded-2xl bg-primary-container/30 backdrop-blur-xl border border-white/20 p-5 text-white glass-panel-transition">
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/70 mb-3">Layanan Tamu</p>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-secondary/90 flex items-center justify-center shadow-lg">
                  <Icon name="verified_user" className="text-white" />
                </div>
                <div>
                  <p className="font-semibold leading-tight">Kunjungan Tercatat</p>
                  <p className="text-xs text-white/70">Aman & tertib</p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-white/85">
                <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-secondary-container" />Registrasi digital</div>
                <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-secondary-container" />Monitoring real-time</div>
                <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-secondary-container" />Riwayat kunjungan rapi</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-12 xl:col-span-9 flex justify-center xl:justify-end h-full items-center">
          <div className="hero-card max-w-4xl w-full glass-float glass-panel-transition reveal-stagger p-8 md:p-12 lg:px-14 lg:py-12 xl:py-14 xl:min-h-[600px] flex flex-col justify-center gap-5 rounded-3xl">
            <div className="hero-badge inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-secondary/10 text-secondary border border-secondary/15 w-fit" style={{ '--reveal-delay': '60ms' }}>
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              <span className="text-base font-medium tracking-wide">Sistem Buku Tamu Digital</span>
            </div>

            <div className="hero-stats flex flex-wrap items-center justify-between w-full gap-6" style={{ '--reveal-delay': '120ms' }}>
              <div className="flex flex-col">
                <span className="md:text-[44px] font-bold text-on-surface tabular-nums leading-none">
                  {time}
                </span>
                <span className="text-[17px] text-on-surface-variant mt-1.5">
                  {date}
                </span>
              </div>
              <div className="h-14 w-px bg-outline-variant hidden sm:block" />
              <div className="flex flex-col sm:items-end">
                <span className="md:text-[44px] font-bold text-secondary leading-none">
                  {visitorCount}
                </span>
                <span className="text-[17px] text-on-surface-variant mt-1.5">
                  Pengunjung hari ini
                </span>
              </div>
            </div>

            <h1 className="hero-heading font-headline-xl text-[44px] md:text-[62px] text-on-surface leading-[1.08] tracking-[-0.03em]" style={{ '--reveal-delay': '180ms' }}>
              Selamat Datang di{' '}
              <span className="text-secondary">SIKATAMA</span>
            </h1>
            <p className="hero-desc text-[19px] md:text-[20px] text-on-surface-variant w-full leading-[1.7]" style={{ '--reveal-delay': '240ms' }}>
              <span className="font-semibold text-on-surface">SIKATAMA (Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama)</span> merupakan sistem buku tamu digital untuk pencatatan kunjungan yang tertib, transparan, dan mudah dipantau secara real-time.
            </p>
            <div className="hero-actions flex flex-col sm:flex-row gap-4" style={{ '--reveal-delay': '300ms' }}>
              <Link
                to="/pengunjung"
                className="px-9 py-[18px] bg-secondary text-on-primary rounded-xl text-[17px] font-semibold shadow-[0_12px_24px_rgba(0,106,97,0.28)] hover:shadow-[0_18px_34px_rgba(0,106,97,0.34)] hover:-translate-y-1 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <span>Daftar Kunjungan</span>
                <Icon name="arrow_forward" />
              </Link>
              <div className="px-6 py-4 rounded-xl border border-white/70 bg-white/65 text-on-surface-variant text-[17px] flex items-center gap-2 backdrop-blur-md">
                <Icon name="schedule" className="text-secondary text-[22px]" />
                <span>Proses cepat & terdata</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
