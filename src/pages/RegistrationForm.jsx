import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import Icon from '../components/Icon.jsx'
import { useSiteSettings } from '../context/SiteSettingsContext.jsx'

const PURPOSE_OPTIONS = [
  { value: 'delivery', label: 'Pengiriman Berkas Perkara' },
  { value: 'trial', label: 'Persidangan' },
  { value: 'letter_delivery', label: 'Pengiriman Surat' },
  { value: 'maintenance', label: 'Pemeliharaan / Dukungan' },
  { value: 'personal', label: 'Kunjungan Pribadi' },
  { value: 'interview', label: 'Permohonan Informasi' },
  { value: 'business', label: 'Pertemuan Kemitraan atau pihak ketiga' },
  { value: 'other', label: 'Lainnya' }
]

const inputClass =
  'registration-input w-full pl-11 pr-4 py-3.5 rounded-xl border border-outline-variant bg-white/80 backdrop-blur-md shadow-[0_1px_2px_rgba(74,57,48,0.05),inset_0_1px_0_rgba(255,255,255,0.95)] focus:ring-2 focus:ring-secondary/25 focus:border-secondary/60 focus:bg-white/95 transition-all text-base placeholder:text-outline text-on-surface'

export default function RegistrationForm() {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [form, setForm] = useState({
    fullName: '',
    phoneNumber: '',
    purpose: '',
    otherPurpose: '',
    remarks: '',
    company: '' // honeypot anti-spam (harus tetap kosong)
  })
  const { settings, loading: settingsLoading } = useSiteSettings()
  const [employees, setEmployees] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [showToast, setShowToast] = useState(false)
  const [error, setError] = useState('')
  const toastTimer = useRef(null)

  // Autocomplete tujuan (yang ditemui)
  const [destInput, setDestInput] = useState('')
  const [destEmployeeId, setDestEmployeeId] = useState(null)
  const [destOther, setDestOther] = useState(false)
  const [destOtherText, setDestOtherText] = useState('')
  const [destOpen, setDestOpen] = useState(false)
  const destRef = useRef(null)

  const destMatches = useMemo(() => {
    const q = destInput.trim().toLowerCase()
    if (q.length < 2) return []
    return employees
      .filter((e) => {
        const name = (e.full_name || '').toLowerCase()
        const pos = (e.position || '').toLowerCase()
        const rk = (e.rank || '').toLowerCase()
        return name.includes(q) || pos.includes(q) || rk.includes(q)
      })
      .slice(0, 8)
  }, [destInput, employees])

  useEffect(() => {
    const onClick = (e) => {
      if (destRef.current && !destRef.current.contains(e.target)) setDestOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const pickEmployee = (emp) => {
    setDestInput(`${emp.full_name}${emp.rank ? ` (${emp.rank})` : ''}${emp.position ? ` - ${emp.position}` : ''}`)
    setDestEmployeeId(emp.id)
    setDestOther(false)
    setDestOtherText('')
    setDestOpen(false)
  }

  const chooseOther = () => {
    setDestOther(true)
    setDestEmployeeId(null)
    setDestOpen(false)
  }

  useEffect(() => {
    const update = () => {
      const now = new Date()
      setDate(now.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }))
      setTime(now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: true }))
    }
    update()
    const id = setInterval(update, 60000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase.rpc('public_employees_list')
      if (error) {
        console.error('Gagal memuat daftar pegawai:', error)
        return
      }
      setEmployees(data || [])
    }
    load()
  }, [])

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      // Satu RPC: insert visitor + insert visit dalam satu transaksi
      const { error } = await supabase.rpc('create_visit', {
        p_full_name: form.fullName.trim(),
        p_phone: form.phoneNumber.trim() || null,
        p_employee_id: destEmployeeId || null,
        p_destination_text: destOther ? destOtherText.trim() || null : null,
        p_purpose: form.purpose === 'other' ? form.otherPurpose.trim() : form.purpose,
        p_remarks: form.remarks.trim() || null,
        p_hp: form.company || null
      })
      if (error) throw error

      setForm({ fullName: '', phoneNumber: '', purpose: '', otherPurpose: '', remarks: '', company: '' })
      setDestInput('')
      setDestEmployeeId(null)
      setDestOther(false)
      setDestOtherText('')
      setShowToast(true)
      toastTimer.current = setTimeout(() => setShowToast(false), 5000)
    } catch (err) {
      console.warn('Gagal menyimpan registrasi:', err)
      const safeMessages = new Set([
        'Nama wajib diisi.',
        'Nama terlalu pendek.',
        'Format nomor telepon tidak valid.',
        'Tujuan kunjungan wajib diisi.',
        'Keperluan wajib diisi.',
        'Nama lengkap wajib diisi.',
        'Nama lengkap terlalu panjang (maks. 120 karakter).',
        'Nomor telepon terlalu panjang (maks. 30 karakter).',
        'Tujuan terlalu panjang (maks. 200 karakter).',
        'Keperluan terlalu panjang (maks. 120 karakter).',
        'Catatan terlalu panjang (maks. 1000 karakter).',
        'Pegawai tujuan tidak ditemukan.',
        'Pendaftaran terlalu sering. Coba lagi sebentar.',
        'Permintaan tidak valid.'
      ])
      const msg = typeof err?.message === 'string' ? err.message.trim() : ''
      setError(safeMessages.has(msg) ? msg : 'Gagal menyimpan registrasi. Silakan coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="registration-page bg-surface text-on-surface min-h-screen lg:min-h-[100vh] flex flex-col relative overflow-x-clip">
      {/* Glass backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_900px_500px_at_10%_0%,rgba(230,141,128,0.14),transparent_60%),radial-gradient(ellipse_700px_500px_at_90%_10%,rgba(0,106,97,0.10),transparent_60%),linear-gradient(180deg,#f7f4f0_0%,#fdfbf8_50%,#f1ebe4_100%)]" />
        <div className="floating-orb" style={{ width: 420, height: 420, left: '-80px', top: '120px', background: 'radial-gradient(circle at 30% 30%, rgba(230,141,128,0.28), rgba(183,125,122,0.06) 60%, transparent 72%)', filter: 'blur(2px)' }} />
        <div className="floating-orb orb-alt" style={{ width: 320, height: 320, right: '6%', top: '18%', background: 'radial-gradient(circle at 30% 30%, rgba(0,106,97,0.20), rgba(0,106,97,0.03) 60%, transparent 72%)', filter: 'blur(2px)' }} />
        <div className="absolute -bottom-24 left-1/3 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.9),rgba(255,255,255,0)_70%)] opacity-70" />
      </div>

      <main className="registration-main pt-20 pb-3 px-margin-mobile md:px-margin-desktop relative z-10 flex-1 flex items-center">
        <div className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: context image */}
          <div className="lg:col-span-4 hidden lg:flex flex-col min-h-0">
            <div className="relative rounded-3xl overflow-hidden h-full min-h-0 bg-surface-container-low border border-white/50 shadow-[0_24px_70px_rgba(15,23,42,0.16)]">
              {!settingsLoading && (
                <img
                  alt="Lobi korporat profesional"
                  className="absolute inset-0 w-full h-full object-cover scale-[1.01]"
                  style={{ objectPosition: settings.form_bg_pos === 'top' ? '50% 0%' : settings.form_bg_pos === 'bottom' ? '50% 100%' : (settings.form_bg_pos === 'center' || !settings.form_bg_pos ? '50% 50%' : settings.form_bg_pos) }}
                  src={settings.form_bg_url || 'https://lh3.googleusercontent.com/aida-public/AB6AXuADZ3rpZT5KecUPyHDx8h8WQ7yF1BTl-sGwOzPq0zsq66uQ4nNUbMR3o7bs6NLtJhoGj4q6eSWEBXGt76FkKUNbPb1x96TEu1LB8OzSTkHO-DP7XNEEbxIrFZNuwdy0_kGJO08Fm7rTBFRvaTatID3XVlhGP45a3FUdaAovkyJNPnfCTdvyRnEcRW4VqwloYpnf5Hf9L0UypOrCSbje44GVX5XX9JnUZKQSBK5rMdL951hLiD83eCY-NGBoII0jVZ6JAeQrrInnB1M'}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-primary-container/85 via-primary-container/20 to-transparent" />
              <div className="absolute top-5 left-5 right-5 flex justify-between items-start">
                <div className="px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white/90 font-label-sm text-label-sm">
                  SIKATAMA
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-lg">
                <div className="rounded-2xl bg-primary-container/25 backdrop-blur-xl border border-white/20 p-5 shadow-[0_10px_30px_rgba(42,33,28,0.16)]">
                  <h2 className="font-headline-lg text-headline-lg text-on-primary mb-sm">
                    Keamanan Ditingkatkan
                  </h2>
                  <p className="font-body-md text-body-md text-surface-variant/95">
                    Buku tamu digital kami memastikan setiap entri dilacak dan
                    diverifikasi untuk keamanan sesuai kebijakan Pengadilan Militer Utama.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: form */}
          <div className="lg:col-span-8">
            <section className="form-shell glass-float relative overflow-hidden p-5 md:p-6 rounded-3xl">
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,251,247,0.70)_0%,rgba(255,251,247,0.25)_45%,rgba(255,251,247,0.08)_100%)]" />
              <div className="pointer-events-none absolute -top-24 -right-24 w-56 h-56 rounded-full bg-secondary/10 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 -left-16 w-48 h-48 rounded-full bg-warm-coral/20 blur-3xl" />

              <div className="form-heading relative mb-4 flex flex-col md:flex-row md:items-end md:justify-between gap-3">
                <div>
                  <div className="form-badge inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/70 border border-white/85 text-secondary mb-2 shadow-[0_4px_12px_rgba(74,57,48,0.06)] backdrop-blur-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                    <span className="font-label-sm text-label-sm tracking-wide">Formulir Kunjungan</span>
                  </div>
                  <h1 className="font-headline-lg text-[36px] leading-tight text-on-surface">
                    Registrasi Pengunjung
                  </h1>
                  <p className="text-base text-on-surface-variant mt-1">
                    Lengkapi data di bawah untuk mendaftarkan kunjungan Anda.
                  </p>
                </div>
                <div className="hidden md:flex items-center gap-3 text-[15px] text-on-surface-variant bg-white/60 border border-white/80 rounded-xl px-3.5 py-2.5 backdrop-blur-md">
                  <span className="flex items-center gap-1.5"><Icon name="calendar_today" className="text-[18px] text-secondary" />{date}</span>
                  <span className="w-px h-4 bg-outline-variant/60" />
                  <span className="flex items-center gap-1.5"><Icon name="schedule" className="text-[18px] text-secondary" />{time}</span>
                </div>
              </div>

              {error && (
                <div className="relative mb-4 p-3 rounded-xl bg-error-container/90 text-on-error-container text-label-md border border-error/10 backdrop-blur-sm">
                  {error}
                </div>
              )}

              <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 md:hidden">
                <div className="bg-white/60 backdrop-blur-md px-3 py-2.5 rounded-xl border border-white/80 shadow-[0_8px_20px_rgba(74,57,48,0.06),inset_0_1px_0_rgba(255,255,255,0.9)]">
                  <span className="font-label-sm text-xs text-on-surface-variant block mb-0.5">Tanggal Hari Ini</span>
                  <div className="flex items-center gap-2 text-on-surface">
                    <Icon name="calendar_today" className="text-[18px] text-secondary" />
                    <span className="text-base font-medium">{date}</span>
                  </div>
                </div>
                <div className="bg-white/60 backdrop-blur-md px-3 py-2.5 rounded-xl border border-white/80 shadow-[0_8px_20px_rgba(74,57,48,0.06),inset_0_1px_0_rgba(255,255,255,0.9)]">
                  <span className="font-label-sm text-xs text-on-surface-variant block mb-0.5">Waktu Masuk</span>
                  <div className="flex items-center gap-2 text-on-surface">
                    <Icon name="schedule" className="text-[18px] text-secondary" />
                    <span className="text-base font-medium">{time}</span>
                  </div>
                </div>
              </div>

              <form className="registration-form relative space-y-3" onSubmit={handleSubmit}>
                {/* Honeypot anti-spam: jangan diisi manusia */}
                <div className="absolute -left-[9999px] top-auto h-0 w-0 overflow-hidden" aria-hidden="true">
                  <label htmlFor="company">Company</label>
                  <input
                    id="company"
                    name="company"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.company}
                    onChange={update('company')}
                  />
                </div>
                <div className="field-grid grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="field-box space-y-1.5 rounded-xl bg-white/55 border border-white/80 px-3 py-3 shadow-[0_4px_12px_rgba(74,57,48,0.05)]">
                    <label className="font-label-md text-base font-semibold text-on-surface" htmlFor="fullName">Nama Lengkap <span className="text-error" aria-hidden="true">*</span></label>
                    <div className="relative">
                      <Icon name="person" className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary/70 text-[22px]" />
                      <input
                        id="fullName"
                        required
                        maxLength={120}
                        value={form.fullName}
                        onChange={update('fullName')}
                        className={inputClass}
                        placeholder="Nama sesuai identitas"
                        type="text"
                      />
                    </div>
                  </div>

                  <div className="field-box space-y-1.5 rounded-xl bg-white/55 border border-white/80 px-3 py-3 shadow-[0_4px_12px_rgba(74,57,48,0.05)]">
                    <label className="font-label-md text-base font-semibold text-on-surface" htmlFor="phoneNumber">Nomor Telepon <span className="text-error" aria-hidden="true">*</span></label>
                    <div className="relative">
                      <Icon name="phone_iphone" className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary/70 text-[22px]" />
                      <input
                        id="phoneNumber"
                        required
                        maxLength={30}
                        value={form.phoneNumber}
                        onChange={update('phoneNumber')}
                        className={inputClass}
                        placeholder="+62 812-0000-0000"
                        type="tel"
                      />
                    </div>
                  </div>
                </div>

                <div className="field-grid grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="field-box space-y-1.5 rounded-xl bg-white/55 border border-white/80 px-3 py-3 shadow-[0_4px_12px_rgba(74,57,48,0.05)]" ref={destRef}>
                    <label className="font-label-md text-base font-semibold text-on-surface" htmlFor="destInput">Tujuan (Yang Ditemui) <span className="text-error" aria-hidden="true">*</span></label>
                    <div className="relative">
                      <Icon name="badge" className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary/70 text-[22px]" />
                      <input
                        id="destInput"
                        value={destInput}
                        onChange={(e) => {
                          setDestInput(e.target.value)
                          setDestEmployeeId(null)
                          setDestOther(false)
                          setDestOpen(true)
                        }}
                        onFocus={() => { if (destInput.trim().length >= 2) setDestOpen(true) }}
                        className={inputClass}
                        placeholder="Ketik nama pegawai..."
                        type="text"
                        autoComplete="off"
                      />
                      {destOpen && destInput.trim().length >= 2 && (
                        <div className="absolute z-20 mt-2 w-full bg-white/75 backdrop-blur-xl border border-white/70 rounded-xl shadow-[0_16px_40px_rgba(15,23,42,0.12)] max-h-52 overflow-y-auto">
                          {destMatches.length === 0 && (
                            <div className="px-4 py-3 text-base text-on-surface-variant">Tidak ada rekomendasi</div>
                          )}
                          {destMatches.map((emp) => (
                            <button
                              key={emp.id}
                              type="button"
                              onClick={() => pickEmployee(emp)}
                              className="w-full text-left px-4 py-2 hover:bg-white/70 transition-all flex flex-col"
                            >
                              <span className="text-base text-on-surface">
                                {emp.full_name}{emp.rank ? ` (${emp.rank})` : ''}
                              </span>
                              {emp.position && (
                                <span className="text-xs text-on-surface-variant">{emp.position}</span>
                              )}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={chooseOther}
                            className="w-full text-left px-4 py-2 hover:bg-secondary/5 transition-all flex items-center gap-2 border-t border-white/70"
                          >
                            <Icon name="add" className="text-[18px] text-secondary" />
                            <span className="text-base text-secondary">Lainnya (tulis sendiri)</span>
                          </button>
                        </div>
                      )}
                    </div>
                    {destOther && (
                      <div className="relative mt-2">
                        <Icon name="edit_note" className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary/70 text-[22px]" />
                        <input
                          value={destOtherText}
                          onChange={(e) => setDestOtherText(e.target.value)}
                          className={inputClass}
                          placeholder="Sebutkan nama yang dimaksud"
                          type="text"
                          maxLength={200}
                        />
                      </div>
                    )}
                  </div>

                  <div className="field-box space-y-1.5 rounded-xl bg-white/55 border border-white/80 px-3 py-3 shadow-[0_4px_12px_rgba(74,57,48,0.05)]">
                    <label className="font-label-md text-base font-semibold text-on-surface" htmlFor="purpose">Keperluan <span className="text-error" aria-hidden="true">*</span></label>
                    <div className="relative">
                      <Icon name="business_center" className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary/70 text-[22px]" />
                      <select
                        id="purpose"
                        required
                        value={form.purpose}
                        onChange={update('purpose')}
                        className={`${inputClass} appearance-none pr-10`}
                      >
                        <option disabled value="">Pilih keperluan</option>
                        {PURPOSE_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                      <Icon name="arrow_drop_down" className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant" />
                    </div>
                    {form.purpose === 'other' && (
                      <div className="relative mt-2">
                        <Icon name="edit_note" className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary/70 text-[22px]" />
                        <input
                          id="otherPurpose"
                          required
                          maxLength={200}
                          value={form.otherPurpose}
                          onChange={update('otherPurpose')}
                          className={inputClass}
                          placeholder="Sebutkan keperluan"
                          type="text"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="field-box space-y-1.5 rounded-xl bg-white/55 border border-white/80 px-3 py-3 shadow-[0_4px_12px_rgba(74,57,48,0.05)]">
                  <label className="font-label-md text-base font-semibold text-on-surface" htmlFor="remarks">Keterangan <span className="text-on-surface-variant font-normal">(opsional)</span></label>
                  <textarea
                    id="remarks"
                    maxLength={500}
                    value={form.remarks}
                    onChange={update('remarks')}
                    className="registration-input w-full px-4 py-3 rounded-xl border border-outline-variant bg-white/80 backdrop-blur-md shadow-[0_1px_2px_rgba(74,57,48,0.05),inset_0_1px_0_rgba(255,255,255,0.95)] focus:ring-2 focus:ring-secondary/25 focus:border-secondary/60 focus:bg-white/95 transition-all text-base placeholder:text-outline text-on-surface"
                    placeholder="Contoh: instansi asal, nomor surat, atau keperluan khusus"
                    rows="2"
                  />
                </div>

                <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="sm:min-w-[260px] bg-secondary text-on-primary h-12 px-7 rounded-xl font-label-md text-base font-bold shadow-[0_14px_28px_rgba(0,106,97,0.28)] hover:bg-secondary/90 hover:shadow-[0_18px_34px_rgba(0,106,97,0.34)] hover:-translate-y-0.5 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    <Icon name="how_to_reg" className="text-[22px]" />
                    {submitting ? 'Mendaftarkan...' : 'Kirim Registrasi'}
                  </button>
                  <p className="text-[15px] text-on-surface-variant/80">
                    Data kunjungan dicatat untuk keperluan administrasi dan keamanan.
                  </p>
                </div>
              </form>
            </section>
          </div>
        </div>
      </main>

            {/* Footer */}
      <footer className="w-full py-2.5 px-6 md:px-8 flex flex-col sm:flex-row justify-between items-center gap-1 bg-inverse-surface/95 border-t border-outline/60 relative z-10">
        <div className="flex items-center gap-3">
          <span className="font-headline-md text-sm font-semibold text-on-primary tracking-wide">SIKATAMA</span>
          <span className="hidden md:inline text-xs text-surface-variant/70">Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-surface-variant/80">
          <span>© 2026 Sistem Buku Tamu Digital</span>
          <span className="text-surface-variant/50">v1.2.1</span>
        </div>
      </footer>

      {/* Toast */}
      <div
        className={`fixed bottom-margin-desktop right-margin-desktop z-[100] transform transition-all duration-500 ease-out ${
          showToast
            ? 'translate-y-0 opacity-100'
            : 'translate-y-20 opacity-0 pointer-events-none'
        }`}
      >
        <div className="bg-inverse-surface text-inverse-on-surface flex items-center gap-md px-md py-4 rounded-xl shadow-2xl border border-outline-variant/20">
          <div className="bg-secondary p-1 rounded-full text-on-secondary">
            <Icon name="check_circle" className="" />
          </div>
          <div>
            <p className="font-label-md text-label-md font-bold">Registrasi Berhasil</p>
            <p className="font-label-sm text-label-sm text-surface-variant">
              Kartu pengunjung telah dibuat dan dikirim.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

