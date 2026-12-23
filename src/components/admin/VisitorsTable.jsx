import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { purposeLabel, formatTime, formatDate, initials } from '../../lib/visitFormat.js'

const TH = 'px-6 py-4 font-label-sm text-label-sm text-secondary uppercase tracking-widest'

export default function VisitorsTable({
  visits,
  employees,
  filters,
  onFilterChange,
  onResetFilters,
  hasVisitFilter,
  visitsLoading,
  notice,
  totalVisits,
  page,
  pageSize = 20,
  totalPages,
  onPageChange,
  onEdit,
  onDelete,
  deletingId,
  onLogout,
  query,
  onSearchChange,
  searchLoading
}) {
  const [filtersOpen, setFiltersOpen] = useState(false)

  return (
    <div className="glass-card rounded-xl overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b border-outline-variant flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h4 className="font-headline-md text-headline-md text-on-surface">Pengunjung Terbaru</h4>
          <div className="flex items-center gap-2 w-full sm:w-80">
            <div className="relative flex-1">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]" />
              <input
                value={query || ''}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-outline-variant/60 rounded-lg font-body-md text-body-md focus:ring-2 focus:ring-secondary/20 outline-none"
                placeholder="Cari pengunjung, telepon, tujuan..."
                aria-label="Cari pengunjung"
                type="text"
              />
              {searchLoading && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              aria-expanded={filtersOpen}
              aria-controls="visit-filters"
              className={`sm:hidden shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border font-label-sm transition-all ${
                hasVisitFilter
                  ? 'border-secondary text-secondary'
                  : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              <Icon name="filter_list" className="text-[18px]" />
              Filter
            </button>
          </div>
        </div>
        {notice && (
          <span className="font-label-sm text-label-sm text-on-error-container bg-error-container px-3 py-1.5 rounded-lg inline-block">
            {notice}
          </span>
        )}
        <div
          id="visit-filters"
          className={`${filtersOpen ? 'flex' : 'hidden'} sm:flex gap-2 items-center flex-wrap`}
        >
          <div className="relative">
            <Icon
              name="filter_list"
              className="absolute left-2 top-1/2 -translate-y-1/2 text-outline text-[18px]"
            />
            <select
              value={filters.employeeFilter}
              onChange={(e) => onFilterChange({ employeeId: e.target.value })}
              className="pl-8 pr-4 py-1.5 bg-surface-container-low border-none rounded-lg font-label-sm text-label-sm outline-none focus:ring-1 focus:ring-secondary cursor-pointer"
              aria-label="Filter tujuan kunjungan"
            >
              <option value="all">Semua Tujuan</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="date"
              value={filters.dateFilterStart}
              onChange={(e) => onFilterChange({ dateStart: e.target.value })}
              className="px-2 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg font-label-sm text-label-sm outline-none focus:ring-1 focus:ring-secondary"
              aria-label="Tanggal mulai"
            />
            <span className="text-on-surface-variant text-label-sm">-</span>
            <input
              type="date"
              value={filters.dateFilterEnd}
              onChange={(e) => onFilterChange({ dateEnd: e.target.value })}
              className="px-2 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg font-label-sm text-label-sm outline-none focus:ring-1 focus:ring-secondary"
              aria-label="Tanggal akhir"
            />
          </div>
          {hasVisitFilter && (
            <button
              onClick={onResetFilters}
              className="px-2 py-1.5 rounded-lg border border-outline-variant text-on-surface-variant font-label-sm text-label-sm hover:bg-surface-container-high transition-all"
            >
              Reset filter
            </button>
          )}
        </div>
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low">
            <tr>
              <th className={`${TH} w-14`}>No</th>
              <th className={TH}>Nama Pengunjung</th>
              <th className={TH}>No. Telepon</th>
              <th className={`${TH} min-w-[150px]`}>Tujuan (Yang Ditemui)</th>
              <th className={TH}>Keperluan</th>
              <th className={TH}>Catatan</th>
              <th className={TH}>Tanggal</th>
              <th className={TH}>Waktu Masuk</th>
              <th className={`${TH} text-right`}>Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/50">
            {visits.length === 0 && (
              <tr>
                <td colSpan={9} className="px-6 py-8 text-center text-on-surface-variant">
                  {visitsLoading
                    ? 'Memuat data...'
                    : hasVisitFilter
                      ? 'Tidak ada kunjungan yang cocok dengan filter/pencarian.'
                      : 'Belum ada data kunjungan.'}
                </td>
              </tr>
            )}
            {visits.map((v, i) => (
              <tr key={v.id} className="hover:bg-surface-container-low transition-colors">
                <td className="px-6 py-4 font-body-md text-body-md text-on-surface-variant tabular-nums">
                  {totalVisits - ((page - 1) * pageSize + i)}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-surface-container-highest flex items-center justify-center font-bold text-secondary">
                      {initials(v.visitors?.full_name || '?')}
                    </div>
                    <div>
                      <p className="font-label-md text-label-md font-bold text-on-surface">
                        {v.visitors?.full_name}
                      </p>
                      <p className="text-[12px] text-on-surface-variant">
                        {v.visitors?.organization || '-'}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 font-body-md text-body-md text-on-surface-variant">
                  {v.visitors?.phone || '-'}
                </td>
                <td className="px-6 py-4 align-top" title={v.employees?.full_name || v.destination_text || 'Lobi'}>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label-md text-label-md text-on-surface font-bold">
                      {v.employees?.full_name || v.destination_text || 'Lobi'}
                    </span>
                    {v.employees?.rank && (
                      <span className="text-[12px] text-on-surface-variant">
                        {v.employees.rank}
                      </span>
                    )}
                    {v.employees?.position && (
                      <span className="text-[12px] text-on-surface-variant">
                        {v.employees.position}
                      </span>
                    )}
                    {!v.employees?.position && v.destination_text && (
                      <span className="text-[12px] text-on-surface-variant">Tujuan lainnya</span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 font-body-md text-body-md text-on-surface-variant">
                  {purposeLabel(v.purpose)}
                </td>
                <td className="px-6 py-4 font-body-md text-body-md text-on-surface-variant max-w-[12rem] truncate" title={v.remarks || '-'}>
                  {v.remarks || '-'}
                </td>
                <td className="px-6 py-4 font-body-md text-body-md text-on-surface-variant whitespace-nowrap">
                  {formatDate(v.check_in_at)}
                </td>
                <td className="px-6 py-4 font-body-md text-body-md text-on-surface-variant whitespace-nowrap">
                  {formatTime(v.check_in_at)}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => onEdit(v)}
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-secondary transition-all"
                      title="Edit"
                    >
                      <Icon name="edit" className="text-[18px]" />
                    </button>
                    <button
                      onClick={() => onDelete(v.id)}
                      disabled={deletingId === v.id}
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container transition-all disabled:opacity-50"
                      title="Hapus"
                    >
                      <Icon name="delete" className="text-[18px]" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tampilan HP: kartu ringkas (tanpa scroll horizontal) */}
      <div className="md:hidden divide-y divide-outline-variant/50">
        {visits.length === 0 && (
          <div className="px-4 py-8 text-center text-on-surface-variant">
            {visitsLoading
              ? 'Memuat data...'
              : hasVisitFilter
                ? 'Tidak ada kunjungan yang cocok dengan filter/pencarian.'
                : 'Belum ada data kunjungan.'}
          </div>
        )}
        {visits.map((v, i) => (
          <div key={v.id} className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-surface-container-highest flex items-center justify-center font-bold text-secondary shrink-0">
                {initials(v.visitors?.full_name || '?')}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-label-md text-label-md font-bold text-on-surface truncate">
                      {v.visitors?.full_name || '-'}
                    </p>
                    <p className="text-[12px] text-on-surface-variant truncate">
                      {v.visitors?.organization || v.visitors?.phone || '-'}
                    </p>
                  </div>
                  <span className="shrink-0 text-[12px] font-semibold text-on-surface-variant tabular-nums">
                    No. {totalVisits - ((page - 1) * pageSize + i)}
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-1 gap-1 text-[13px]">
                  <div className="flex gap-1.5">
                    <span className="text-on-surface-variant/70 shrink-0">Tujuan:</span>
                    <span className="text-on-surface font-medium break-words">
                      {v.employees?.full_name || v.destination_text || 'Lobi'}
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <span className="text-on-surface-variant/70 shrink-0">Keperluan:</span>
                    <span className="text-on-surface">{purposeLabel(v.purpose)}</span>
                  </div>
                  {v.remarks && (
                    v.remarks.length > 60 ? (
                      <details className="group mt-0.5">
                        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                          <span className="flex items-start gap-1.5 group-open:hidden">
                            <span className="text-on-surface-variant/70 shrink-0">Catatan:</span>
                            <span className="text-on-surface line-clamp-2 flex-1 break-words">{v.remarks}</span>
                          </span>
                          <span className="text-secondary text-[12px] font-medium mt-0.5 inline-block group-open:hidden">
                            Selengkapnya
                          </span>
                          <span className="text-secondary text-[12px] font-medium inline-block hidden group-open:inline">
                            Tutup catatan
                          </span>
                        </summary>
                        <p className="mt-1 text-[13px] text-on-surface whitespace-pre-wrap break-words">{v.remarks}</p>
                      </details>
                    ) : (
                      <div className="flex gap-1.5">
                        <span className="text-on-surface-variant/70 shrink-0">Catatan:</span>
                        <span className="text-on-surface break-words">{v.remarks}</span>
                      </div>
                    )
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[12px] text-on-surface-variant whitespace-nowrap">
                    {formatDate(v.check_in_at)} · {formatTime(v.check_in_at)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onEdit(v)}
                      className="w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-secondary active:scale-95 transition-all"
                      title="Edit"
                    >
                      <Icon name="edit" className="text-[18px]" />
                    </button>
                    <button
                      onClick={() => onDelete(v.id)}
                      disabled={deletingId === v.id}
                      className="w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container active:scale-95 transition-all disabled:opacity-50"
                      title="Hapus"
                    >
                      <Icon name="delete" className="text-[18px]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="px-6 py-4 border-t border-outline-variant flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="font-label-sm text-label-sm text-on-surface-variant">
          {visitsLoading
            ? 'Memuat...'
            : `${hasVisitFilter ? 'Total (filter aktif)' : 'Total'} ${totalVisits} kunjungan · Halaman ${page} dari ${totalPages}`}
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1 || visitsLoading}
            className="px-3 py-1.5 rounded-lg border border-outline-variant text-on-surface font-label-md hover:bg-surface-container-high transition-all disabled:opacity-50"
          >
            Sebelumnya
          </button>
          <button
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages || visitsLoading}
            className="px-3 py-1.5 rounded-lg border border-outline-variant text-on-surface font-label-md hover:bg-surface-container-high transition-all disabled:opacity-50"
          >
            Berikutnya
          </button>
        </div>
        <Link
          to="/login"
          onClick={onLogout}
          className="lg:hidden font-label-sm text-label-sm text-secondary underline"
        >
          Keluar
        </Link>
      </div>
    </div>
  )
}
