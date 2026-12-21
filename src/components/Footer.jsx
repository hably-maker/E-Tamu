export default function Footer() {
  return (
    <footer className="w-full py-2.5 px-6 md:px-8 flex flex-col sm:flex-row justify-between items-center gap-1 bg-inverse-surface/95 border-t border-warm-rose/30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span className="font-headline-md text-sm font-semibold text-on-primary tracking-wide">SIKATAMA</span>
          <span className="hidden md:inline text-xs text-surface-variant/70">Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-surface-variant/80">
          <span>© 2026 Sistem Buku Tamu Digital</span>
          <span className="text-surface-variant/50">v1.2.1</span>
        </div>
      </footer>
  )
}
