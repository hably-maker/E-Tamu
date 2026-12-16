export default function Footer() {
  return (
    <footer className="w-full py-6 px-6 md:px-8 flex flex-col md:flex-row justify-between items-center gap-md bg-inverse-surface border-t border-outline">
      <div className="flex flex-col gap-1 items-center md:items-start">
        <span className="font-headline-lg text-headline-lg text-on-primary">
          SIKATAMA
        </span>
        <span className="text-xs text-surface-variant/90 max-w-xl text-center md:text-left">
          Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama
        </span>
        <p className="font-body-md text-body-md text-surface-variant text-center md:text-left mt-1">
          © 2026 Sistem Buku Tamu Digital.
        </p>
      </div>
      <div className="flex items-center self-center md:self-end pl-1">
        <span className="font-label-md text-label-md text-surface-variant">
          v1.0.0
        </span>
      </div>
    </footer>
  )
}
