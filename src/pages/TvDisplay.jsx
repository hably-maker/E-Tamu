import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useSiteSettings } from '../context/SiteSettingsContext.jsx'
import Icon from '../components/Icon.jsx'

const TICKER_ITEMS = [
  { icon: 'campaign', text: 'Selamat datang di Corporate Plaza. Semua pengunjung wajib menunjukkan tanda pengenal yang berlaku.' },
  { icon: 'schedule', text: 'Jam Operasional: Sen-Jum 08:00 - 18:00. Akses akhir pekan hanya dengan izin khusus.' },
  { icon: 'coffee', text: 'Refreshment tersedia gratis di ruang tunggu Lobby Utara.' },
  { icon: 'wifi', text: 'Wi-Fi Tamu: SIKATAMA_Guest | Kata Sandi: akses2024' }
]

function initialOf(name = '?') {
  return name.charAt(0).toUpperCase()
}

function formatClock(d) {
  return d.toLocaleTimeString('id-ID', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function formatDate(d) {
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

function formatArrival(value) {
  if (!value) return '-'
  return new Date(value).toLocaleTimeString('id-ID', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function TvDisplay() {
  const [clock, setClock] = useState(() => formatClock(new Date()))
  const [date, setDate] = useState(() => formatDate(new Date()))
  const [visits, setVisits] = useState([])
  const { settings } = useSiteSettings()

  // Teks pengumuman: pakai site_settings.ticker_items (text[]) bila diisi
  const tickerItems = useMemo(() => {
    const fromSettings = (settings.ticker_items || [])
      .filter((t) => typeof t === 'string' && t.trim())
      .map((t) => ({ icon: 'campaign', text: t }))
    return fromSettings.length ? fromSettings : TICKER_ITEMS
  }, [settings.ticker_items])

  // Live clock
  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date()
      setClock(formatClock(now))
      setDate(formatDate(now))
    }, 1000)
    return () => clearInterval(id)
  }, [])

  // Live visitors (recent check-ins) via RPC admin_visits_page (migration 0031)
  // Query langsung ke tabel visits tidak bisa dipakai di sini karena RLS
  // hanya mengizinkan admin.
  const [todayTotal, setTodayTotal] = useState(0)
  const [loadError, setLoadError] = useState('')
  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase.rpc('admin_visits_page', {
        p_page: 1,
        p_page_size: 12,
        p_tz_offset_minutes: -new Date().getTimezoneOffset()
      })
      if (error) {
        setLoadError(error.message)
        return
      }
      setLoadError('')
      setVisits(data?.rows || [])
      setTodayTotal(Number(data?.today) || 0)
    }
    load()

    const channel = supabase
      .channel('tv-visits')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'visits' },
        () => load()
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  return (
    <div
      className="bg-primary-container text-on-primary-fixed overflow-hidden h-screen flex flex-col font-body-md"
      style={{ backgroundImage: 'radial-gradient(circle at 12% 0%, rgba(230,141,128,0.16), transparent 42%), radial-gradient(circle at 88% 100%, rgba(0,106,97,0.20), transparent 46%)' }}
    >
      {/* Header */}
      <header className="h-32 flex items-center justify-between px-xl bg-primary-container/80 backdrop-blur-md border-b border-white/10 shadow-2xl relative z-10">
        <div className="flex items-center gap-md">
          <div className="w-16 h-16 bg-secondary rounded-lg flex items-center justify-center shadow-lg">
            <Icon name="security" className="text-on-secondary text-5xl" />
          </div>
          <div>
            <h1 className="font-headline-xl text-headline-xl text-on-primary tracking-tighter">SIKATAMA</h1>
            <p className="text-sm text-on-primary-container/80 mt-1 max-w-2xl leading-snug">
              Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama
            </p>
            <p className="font-label-md text-label-md text-secondary tracking-widest uppercase opacity-80 mt-1">
              Sistem Keamanan Perusahaan
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <div className="font-headline-xl text-[64px] leading-none font-bold text-on-primary">{clock}</div>
          <div className="font-headline-md text-headline-md text-on-primary-container uppercase tracking-wide">{date}</div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 grid grid-cols-12 gap-lg p-lg overflow-hidden">
        {/* Left: visitors */}
        <section className="col-span-8 flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-lg text-headline-lg text-on-primary flex items-center gap-sm">
              <Icon name="group" className="text-secondary text-4xl" />
              Pengunjung Terbaru
            </h2>
            <div className="px-md py-xs bg-secondary-container rounded-full text-on-secondary-container font-label-md">
              UPDATE LANGSUNG
            </div>
          </div>
          <div className="flex-1 tv-glass rounded-xl overflow-hidden shadow-inner">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-highest/10 sticky top-0">
                <tr>
                  <th className="p-md font-label-md text-secondary uppercase tracking-wider border-b border-white/5">
                    Nama Pengunjung
                  </th>
                  <th className="p-md font-label-md text-secondary uppercase tracking-wider border-b border-white/5">
                    Host / Departemen
                  </th>
                  <th className="p-md font-label-md text-secondary uppercase tracking-wider border-b border-white/5 text-right">
                    Waktu Kedatangan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {visits.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-md text-center text-on-primary-container">
                      {loadError
                        ? 'Data tidak dapat dimuat. Jalankan migration 0031_admin_visits_page_rpc.sql.'
                        : 'Belum ada kunjungan.'}
                    </td>
                  </tr>
                )}
                {visits.map((v) => (
                  <tr key={v.id} className="transition-colors hover:bg-white/5 group">
                    <td className="p-md font-headline-md text-on-primary py-lg">
                      <div className="flex items-center gap-md">
                        <div className="w-12 h-12 rounded-full bg-surface-container-highest/20 flex items-center justify-center text-secondary font-bold text-xl">
                          {initialOf(v.visitors?.full_name)}
                        </div>
                        {v.visitors?.full_name}
                      </div>
                    </td>
                    <td className="p-md font-body-lg text-on-primary-container">
                      {v.employees?.full_name || v.destination_text || 'Lobi'}
                    </td>
                    <td className="p-md font-headline-md text-secondary text-right font-mono">
                      {formatArrival(v.check_in_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: stats */}
        <aside className="col-span-4 flex flex-col gap-lg">
          <div className="tv-glass p-lg rounded-xl flex flex-col justify-between h-1/2 border-l-4 border-secondary">
            <div className="flex justify-between items-start">
              <span className="font-label-md text-on-primary-container uppercase tracking-widest">
                Pengunjung Hari Ini
              </span>
              <Icon name="analytics" className="text-secondary text-4xl" />
            </div>
            <div className="mt-auto">
              <div className="font-headline-xl text-[84px] text-on-primary font-extrabold leading-none">
                {todayTotal}
              </div>
              <div className="flex items-center gap-xs text-secondary mt-sm">
                <Icon name="trending_up" className="text-sm" />
                <span className="font-label-md">Update otomatis</span>
              </div>
            </div>
          </div>

          <div className="tv-glass p-lg rounded-xl flex flex-col justify-between h-1/2 border-l-4 border-secondary-container">
            <div className="flex justify-between items-start">
              <span className="font-label-md text-on-primary-container uppercase tracking-widest">
                Status Terminal
              </span>
              <Icon name="timer" className="text-secondary-container text-4xl" />
            </div>
            <div className="mt-auto">
              <div className="font-headline-xl text-[84px] text-on-primary font-extrabold leading-none">
                <span className="text-headline-md font-normal text-on-primary-container ml-xs">Online</span>
              </div>
              <div className="flex items-center gap-xs text-on-primary-container mt-sm">
                <Icon name="check_circle" className="text-sm" />
                <span className="font-label-md">Terminal Resepsionis Aktif</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-sm mt-auto p-md bg-white/5 rounded-lg border border-white/5">
            <div className="w-3 h-3 bg-secondary rounded-full animate-pulse shadow-[0_0_8px_#006a61]"></div>
            <span className="font-label-md text-on-primary-container">Terminal Resepsionis 1-4 Online</span>
          </div>
        </aside>
      </main>

      {/* Ticker */}
      <footer className="h-20 bg-inverse-surface flex items-center overflow-hidden border-t border-white/10 relative">
        <div className="absolute left-0 top-0 bottom-0 px-lg bg-inverse-surface z-20 flex items-center font-label-md text-secondary tracking-widest uppercase border-r border-white/10">
          Pengumuman
        </div>
        <div className="flex-1 relative overflow-hidden h-full flex items-center">
          <div className="ticker-animation whitespace-nowrap flex gap-xl items-center text-on-primary font-body-lg text-lg">
                {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} className="flex items-center gap-sm">
                <Icon name={item.icon} className="text-secondary" />
                {item.text}
              </span>
            ))}
          </div>
        </div>
        <div className="absolute right-0 top-0 bottom-0 px-lg bg-inverse-surface z-20 flex items-center font-label-md text-on-primary-container">
          V 2.4.0
        </div>
      </footer>
    </div>
  )
}
