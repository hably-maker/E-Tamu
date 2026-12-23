import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import Icon from '../Icon.jsx'
import { showToast } from '../FeedbackHost.jsx'
import useModalFocus from '../../hooks/useModalFocus.js'

function storagePathFromUrl(url) {
  if (!url) return null
  const marker = '/site-assets/'
  const idx = url.indexOf(marker)
  if (idx === -1) return null
  return decodeURIComponent(url.slice(idx + marker.length))
}

function parsePos(pos) {
  if (!pos || pos === 'center') return { x: 50, y: 50 }
  if (pos === 'top') return { x: 50, y: 0 }
  if (pos === 'bottom') return { x: 50, y: 100 }
  const parts = String(pos).trim().split(/\s+/)
  const x = parseFloat(parts[0]) || 50
  const y = parseFloat(parts[1]) || 50
  return { x, y }
}

function ImageField({ label, value, onUpload, previewClass, previewStyle, enablePositionDrag, position, onPositionChange, onPreviewClick }) {
  const [busy, setBusy] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [pendingFile, setPendingFile] = useState(null)
  const dragRef = useState({ startX: 0, startY: 0, startPosX: 50, startPosY: 50, dragging: false })[0]
  const containerRef = { current: null }

  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('File harus berupa gambar.', 'error')
      e.target.value = ''
      return
    }
    const MAX = 5 * 1024 * 1024
    if (file.size > MAX) {
      showToast('Ukuran maksimal 5 MB.', 'error')
      e.target.value = ''
      return
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPendingFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    e.target.value = ''
  }

  const handleUpload = async () => {
    if (!pendingFile) return
    setBusy(true)
    try {
      const ext = pendingFile.name.split('.').pop()
      const path = `${label.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.${ext}`
      const { error } = await supabase.storage
        .from('site-assets')
        .upload(path, pendingFile, { upsert: true })
      if (error) throw error
      const { data } = supabase.storage.from('site-assets').getPublicUrl(path)
      const oldPath = storagePathFromUrl(value)
      if (oldPath && oldPath !== path) {
        await supabase.storage.from('site-assets').remove([oldPath])
      }
      onUpload(data.publicUrl)
      setPendingFile(null)
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
        setPreviewUrl('')
      }
    } catch (err) {
      showToast(err.message || 'Gagal mengunggah gambar.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleCancel = () => {
    setPendingFile(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl('')
    }
  }

  const displaySrc = previewUrl || value

  const onMouseDown = (e) => {
    if (!enablePositionDrag || !displaySrc) return
    e.preventDefault()
    const p = parsePos(position || '50% 50%')
    dragRef.dragging = true
    dragRef.startX = e.clientX
    dragRef.startY = e.clientY
    dragRef.startPosX = p.x
    dragRef.startPosY = p.y
  }

  const onMouseMove = (e) => {
    if (!dragRef.dragging || !enablePositionDrag) return
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    const dx = e.clientX - dragRef.startX
    const dy = e.clientY - dragRef.startY
    // Dragging right should move image right => increase object-position x
    const newX = Math.max(0, Math.min(100, dragRef.startPosX + (dx / rect.width) * 100))
    const newY = Math.max(0, Math.min(100, dragRef.startPosY + (dy / rect.height) * 100))
    onPositionChange && onPositionChange(`${Math.round(newX)}% ${Math.round(newY)}%`)
  }

  const onMouseUp = () => {
    dragRef.dragging = false
  }

  return (
    <div>
      <p className="font-label-md text-label-md text-on-surface mb-3">{label}</p>
      <div
        ref={containerRef}
        className={`${previewClass} rounded-lg overflow-hidden border border-outline-variant mb-3 bg-surface-container-high ${enablePositionDrag && displaySrc ? 'cursor-move' : ''} ${onPreviewClick && displaySrc ? 'cursor-pointer' : ''}`}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onClick={() => { if (onPreviewClick && displaySrc) onPreviewClick() }}
      >
        {displaySrc ? (
          <img src={displaySrc} alt={label} className="w-full h-full object-cover select-none" style={previewStyle} draggable={false} />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
            <Icon name="image" className="text-[40px]" />
          </div>
        )}
      </div>
      {enablePositionDrag && displaySrc && (
        <p className="text-label-sm text-on-surface-variant mb-2">Seret gambar di pratinjau untuk mengatur posisi.</p>
      )}
      {pendingFile ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleUpload}
            disabled={busy}
            className="px-4 py-2 bg-secondary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-all disabled:opacity-60"
          >
            {busy ? 'Mengunggah...' : 'Unggah'}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={busy}
            className="px-4 py-2 border border-outline-variant text-on-surface rounded-lg font-label-md text-label-md hover:bg-surface-container-high transition-all"
          >
            Batal
          </button>
        </div>
      ) : (
        <label className="inline-block cursor-pointer px-4 py-2 bg-secondary-container text-on-secondary-container rounded-lg font-label-md text-label-md hover:opacity-90 transition-all">
          Pilih Gambar
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
      )}
    </div>
  )
}

export default function SettingsTab({ settings, onChange, onSave, saving }) {
  const [modal, setModal] = useState(null) // null | { type: 'hero' } | { type: 'form' }
  const modalRef = useModalFocus(!!modal, () => setModal(null))
  return (
    <>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
            Pengaturan Tampilan
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Ubah foto background beranda, foto background halaman registrasi, dan logo SIKATAMA (Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama).
          </p>
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 bg-secondary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-all disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-xl shadow-sm">
          <ImageField
            label="Background Beranda"
            value={settings.hero_bg_url}
            onUpload={(url) => onChange('hero_bg_url', url)}
            previewClass="h-48"
            previewStyle={{ objectPosition: settings.hero_bg_pos || '50% 50%', objectFit: 'cover' }}
            enablePositionDrag
            position={settings.hero_bg_pos || '50% 50%'}
            onPositionChange={(pos) => onChange('hero_bg_pos', pos)}
            onPreviewClick={() => setModal({ type: 'hero' })}
          />
          <p className="text-label-sm text-on-surface-variant mt-2">Pratinjau seperti tampilan beranda (lebar). Seret gambar untuk mengatur posisi crop.</p>
        </div>
        <div className="glass-card p-6 rounded-xl shadow-sm">
          <ImageField
            label="Background Registrasi"
            value={settings.form_bg_url}
            onUpload={(url) => onChange('form_bg_url', url)}
            previewClass="h-72"
            previewStyle={{ objectPosition: settings.form_bg_pos || '50% 50%', objectFit: 'cover' }}
            enablePositionDrag
            position={settings.form_bg_pos || '50% 50%'}
            onPositionChange={(pos) => onChange('form_bg_pos', pos)}
            onPreviewClick={() => setModal({ type: 'form' })}
          />
          <p className="text-label-sm text-on-surface-variant mt-2">Pratinjau seperti panel kiri halaman kunjungan. Seret gambar untuk mengatur posisi crop.</p>
        </div>
        <ImageField
          label="Logo SIKATAMA (Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama)"
          value={settings.logo_url}
          onUpload={(url) => onChange('logo_url', url)}
          previewClass="h-40"
        />
        <ImageField
          label="Favicon (Icon Tab Browser)"
          value={settings.favicon_url}
          onUpload={(url) => onChange('favicon_url', url)}
          previewClass="h-20"
        />
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setModal(null)}>
          <div ref={modalRef} className="glass-float rounded-2xl max-w-3xl w-full p-4 md:p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-headline-md text-headline-md text-on-surface">
                {modal.type === 'hero' ? 'Atur posisi — Background Beranda' : 'Atur posisi — Background Registrasi'}
              </h3>
              <button type="button" onClick={() => setModal(null)} className="p-2 rounded-lg hover:bg-surface-container-high text-on-surface-variant">
                <Icon name="close" />
              </button>
            </div>
            <p className="text-body-md text-on-surface-variant mb-4">
              Seret gambar di dalam frame untuk mengatur bagian yang tampil. Frame menunjukkan batas tampilan di halaman terkait.
            </p>
            {modal.type === 'hero' ? (
              <div>
                <p className="font-label-md text-label-md text-on-surface mb-2">Batas tampilan Beranda (lanskap)</p>
                <div
                  className="w-full h-64 md:h-80 rounded-lg overflow-hidden border-2 border-secondary bg-surface-container-high cursor-move"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    const p = parsePos(settings.hero_bg_pos || '50% 50%')
                    const startX = e.clientX, startY = e.clientY, startPx = p.x, startPy = p.y
                    const el = e.currentTarget
                    const onMove = (ev) => {
                      const rect = el.getBoundingClientRect()
                      const dx = ev.clientX - startX
                      const dy = ev.clientY - startY
                      const newX = Math.max(0, Math.min(100, startPx + (dx / rect.width) * 100))
                      const newY = Math.max(0, Math.min(100, startPy + (dy / rect.height) * 100))
                      onChange('hero_bg_pos', `${Math.round(newX)}% ${Math.round(newY)}%`)
                    }
                    const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
                    window.addEventListener('mousemove', onMove)
                    window.addEventListener('mouseup', onUp)
                  }}
                >
                  {settings.hero_bg_url ? (
                    <img src={settings.hero_bg_url} alt="Hero" className="w-full h-full object-cover select-none" style={{ objectPosition: settings.hero_bg_pos || '50% 50%' }} draggable={false} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-on-surface-variant">Belum ada gambar</div>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <p className="font-label-md text-label-md text-on-surface mb-2">Batas tampilan Halaman Kunjungan (panel kiri, lebih tinggi)</p>
                <div className="flex justify-center">
                  <div
                    className="w-full max-w-xs h-[420px] rounded-lg overflow-hidden border-2 border-secondary bg-surface-container-high cursor-move"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      const p = parsePos(settings.form_bg_pos || '50% 50%')
                      const startX = e.clientX, startY = e.clientY, startPx = p.x, startPy = p.y
                      const el = e.currentTarget
                      const onMove = (ev) => {
                        const rect = el.getBoundingClientRect()
                        const dx = ev.clientX - startX
                        const dy = ev.clientY - startY
                        const newX = Math.max(0, Math.min(100, startPx + (dx / rect.width) * 100))
                        const newY = Math.max(0, Math.min(100, startPy + (dy / rect.height) * 100))
                        onChange('form_bg_pos', `${Math.round(newX)}% ${Math.round(newY)}%`)
                      }
                      const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
                      window.addEventListener('mousemove', onMove)
                      window.addEventListener('mouseup', onUp)
                    }}
                  >
                    {settings.form_bg_url ? (
                      <img src={settings.form_bg_url} alt="Registrasi" className="w-full h-full object-cover select-none" style={{ objectPosition: settings.form_bg_pos || '50% 50%' }} draggable={false} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-on-surface-variant">Belum ada gambar</div>
                    )}
                  </div>
                </div>
              </div>
            )}
            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 bg-secondary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90">
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
