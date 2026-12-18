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
    <section className="relative min-h-[921px] flex items-center overflow-hidden bg-primary-container">
      <div className="absolute inset-0 z-0">
        <div
          className={`w-full h-full bg-cover brightness-[0.62] transition-opacity duration-700 ${
            loading ? 'opacity-0' : 'opacity-100'
          }`}
          style={{ backgroundImage: `url('${bg}')`, backgroundPosition: settings.hero_bg_pos === 'top' ? '50% 0%' : settings.hero_bg_pos === 'bottom' ? '50% 100%' : (settings.hero_bg_pos === 'center' || !settings.hero_bg_pos ? '50% 50%' : settings.hero_bg_pos) }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b1628]/70 via-[#0b1628]/35 to-transparent" />
        <div className="absolute inset-0 grid-pattern opacity-30" />
      </div>

      {/* Decorative 3D orbs */}
      <div className="floating-orb orb-alt hidden md:block" style={{ width: 260, height: 260, right: '8%', top: '10%', background: 'radial-gradient(circle at 30% 30%, rgba(134,242,228,0.55), rgba(0,106,97,0.08) 60%, transparent 70%)' }} />
      <div className="floating-orb hidden md:block" style={{ width: 180, height: 180, left: '6%', bottom: '14%', background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.35), rgba(255,255,255,0.02) 65%, transparent 72%)' }} />

      <div className="container mx-auto px-margin-mobile md:px-margin-desktop relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="hidden lg:flex lg:col-span-4 items-end justify-start self-end pb-10">
          <div className="scene-3d">
            <div className="layer-3d w-[280px] rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-5 text-white">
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
                <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#86f2e4]" />Registrasi digital</div>
                <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#86f2e4]" />Monitoring real-time</div>
                <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#86f2e4]" />Riwayat kunjungan rapi</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 flex justify-end">
          <div className="max-w-3xl w-full glass-card p-8 md:p-14 rounded-3xl reveal-up" style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.22), 0 10px 24px rgba(0,0,0,0.10)' }}>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/10 text-secondary border border-secondary/15 mb-6">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              <span className="font-label-sm text-label-sm tracking-wide">Sistem Buku Tamu Digital</span>
            </div>

            <div className="flex flex-wrap items-center gap-6 mb-8">
              <div className="flex flex-col">
                <span className="font-headline-lg md:text-[32px] font-bold text-on-surface tabular-nums leading-none">
                  {time}
                </span>
                <span className="font-label-md text-label-md text-on-surface-variant mt-1">
                  {date}
                </span>
              </div>
              <div className="h-12 w-px bg-outline-variant hidden sm:block" />
              <div className="flex flex-col">
                <span className="font-headline-lg md:text-[32px] font-bold text-secondary leading-none">
                  {visitorCount}
                </span>
                <span className="font-label-md text-label-md text-on-surface-variant mt-1">
                  Pengunjung hari ini
                </span>
              </div>
            </div>

            <h1 className="font-headline-xl text-[40px] md:text-headline-xl text-on-surface mb-6 leading-[1.05] tracking-[-0.03em]">
              Selamat Datang di{' '}
              <span className="text-secondary">SIKATAMA</span>
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant mb-10 max-w-xl">
              <span className="font-semibold text-on-surface">SIKATAMA (Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama)</span> merupakan sistem buku tamu digital untuk pencatatan kunjungan yang tertib, transparan, dan mudah dipantau secara real-time.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/pengunjung"
                className="px-8 py-4 bg-secondary text-on-primary rounded-xl font-label-md text-label-md font-semibold shadow-[0_12px_24px_rgba(0,106,97,0.28)] hover:shadow-[0_18px_34px_rgba(0,106,97,0.34)] hover:-translate-y-1 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <span>Daftar Kunjungan</span>
                <Icon name="arrow_forward" />
              </Link>
              <div className="px-5 py-4 rounded-xl border border-outline-variant/70 bg-white/50 text-on-surface-variant font-label-md text-label-md flex items-center gap-2">
                <Icon name="schedule" className="text-secondary text-[20px]" />
                <span>Proses cepat & terdata</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
