import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import Icon from '../components/Icon.jsx'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      navigate('/admin')
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa email dan kata sandi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-margin-mobile relative overflow-hidden" style={{ background: 'radial-gradient(circle at 12% 10%, rgba(230,141,128,0.12), transparent 36%), radial-gradient(circle at 88% 85%, rgba(0,106,97,0.08), transparent 36%), #f7f4f0' }}>
      <div className="absolute inset-0 pointer-events-none">
        <div className="floating-orb" style={{ width: 320, height: 320, right: '-60px', top: '8%', background: 'radial-gradient(circle at 30% 30%, rgba(230,141,128,0.38), rgba(183,125,122,0.05) 60%, transparent 72%)' }} />
        <div className="floating-orb orb-alt" style={{ width: 260, height: 260, left: '-40px', bottom: '10%', background: 'radial-gradient(circle at 30% 30%, rgba(0,106,97,0.18), rgba(0,106,97,0.01) 65%, transparent 74%)' }} />
      </div>
      <div className="w-full max-w-md glass-float glass-panel-transition reveal-stagger rounded-3xl p-10 relative">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-secondary text-on-primary rounded-xl flex items-center justify-center shadow-[0_8px_18px_rgba(0,106,97,0.24)]">
            <Icon name="lock" />
          </div>
          <div>
            <h1 className="font-headline-md text-headline-md text-on-surface">Login Admin</h1>
            <p className="font-label-sm text-label-sm text-on-surface-variant leading-snug">
              Akses panel internal <span className="font-semibold text-on-surface">SIKATAMA</span><br/>
              <span className="text-[11px]">Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-error-container text-on-error-container text-label-md">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block font-label-md text-label-md text-on-surface mb-1" htmlFor="loginEmail">
              Email
            </label>
            <input
              id="loginEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-outline-variant bg-surface/90 px-4 py-2.5 text-body-md focus:outline-none focus:ring-2 focus:ring-secondary/25 focus:border-secondary/60"
              placeholder="admin@kantor.go.id"
            />
          </div>
          <div>
            <label className="block font-label-md text-label-md text-on-surface mb-1" htmlFor="loginPassword">
              Kata Sandi
            </label>
            <input
              id="loginPassword"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-outline-variant bg-surface/90 px-4 py-2.5 text-body-md focus:outline-none focus:ring-2 focus:ring-secondary/25 focus:border-secondary/60"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full px-8 py-3 bg-secondary text-on-primary rounded-xl font-label-md hover:opacity-90 active:scale-95 transition-all disabled:opacity-60"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/" className="font-label-sm text-label-sm text-secondary hover:underline">
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  )
}
