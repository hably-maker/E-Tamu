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
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)

    const loadCount = async () => {
      const { count } = await supabase
        .from('visits')
        .select('*', { count: 'exact', head: true })
        .gte('check_in_at', startOfDay.toISOString())
      if (typeof count === 'number') setVisitorCount(count)
    }
    loadCount()

    const channel = supabase
      .channel('hero-visits')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'visits' },
        loadCount
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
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
          className={`w-full h-full bg-cover brightness-75 transition-opacity duration-500 ${
            loading ? 'opacity-0' : 'opacity-100'
          }`}
          style={{ backgroundImage: `url('${bg}')`, backgroundPosition: settings.hero_bg_pos === 'top' ? '50% 0%' : settings.hero_bg_pos === 'bottom' ? '50% 100%' : (settings.hero_bg_pos === 'center' || !settings.hero_bg_pos ? '50% 50%' : settings.hero_bg_pos) }}
        />
      </div>
      <div className="container mx-auto px-margin-mobile md:px-margin-desktop relative z-10 flex justify-end">
        <div className="max-w-3xl glass-card p-10 md:p-16 rounded-3xl animate-in fade-in slide-in-from-bottom-8 duration-1000">
          <div className="flex items-center gap-6 mb-6">
            <div className="flex flex-col">
              <span className="font-headline-lg text-headline-lg font-bold text-on-surface tabular-nums leading-none">
                {time}
              </span>
              <span className="font-label-md text-label-md text-on-surface-variant mt-1">
                {date}
              </span>
            </div>
            <div className="h-12 w-px bg-outline-variant" />
            <div className="flex flex-col">
              <span className="font-headline-lg text-headline-lg font-bold text-secondary leading-none">
                {visitorCount}
              </span>
              <span className="font-label-md text-label-md text-on-surface-variant mt-1">
                Pengunjung hari ini
              </span>
            </div>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface mb-6 leading-tight">
            Selamat Datang di{' '}
            <span className="text-secondary">SIKATAMA</span>
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant mb-10 max-w-xl">
            <span className="font-semibold text-on-surface">SIKATAMA (Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama)</span> merupakan sistem buku tamu digital yang dirancang untuk mendukung layanan penerimaan pengunjung di Pengadilan Militer Utama. Melalui pencatatan yang terstruktur, pemantauan kunjungan secara real-time, serta alur yang sederhana dan aman, SIKATAMA membantu menciptakan proses kedatangan yang tertib, transparan, dan efisien bagi tamu maupun petugas.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              to="/pengunjung"
              className="px-8 py-4 bg-secondary text-on-primary rounded-xl font-headline-md text-label-md hover:shadow-lg hover:-translate-y-1 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <span>Daftar Kunjungan</span>
              <Icon name="arrow_forward" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
