-- ============================================================
-- SIKATAMA - Migration 0034: tutup kebocoran SELECT publik visitors/visits
-- Masalah: 0020 memberi SELECT anon ke visits & visitors (using true),
--          sehingga siapa pun dengan anon key bisa membaca PII (nama/telepon)
--          dan seluruh data kunjungan. Realtime (0017) memperparah ini.
-- Solusi:
--   1) Hapus policy SELECT publik pada visits/visitors.
--   2) Sediakan RPC count-only untuk Hero (tanpa membuka data baris).
-- Jalankan di Supabase SQL Editor (aman diulang).
-- ============================================================

-- 1. Cabut akses baca publik langsung ke tabel berisi PII
drop policy if exists "visits_select_public" on public.visits;
drop policy if exists "visitors_select_public" on public.visitors;

-- 2. RPC count kunjungan hari ini (zona waktu lokal dari klien)
--    Hanya mengembalikan angka, tidak mengembalikan data pengunjung.
create or replace function public.public_visits_today_count(p_tz_offset_minutes int default 0)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::bigint
  from public.visits v
  where ((v.check_in_at at time zone 'utc') + make_interval(mins => p_tz_offset_minutes))::date
      = ((now() at time zone 'utc') + make_interval(mins => p_tz_offset_minutes))::date;
$$;

revoke all on function public.public_visits_today_count(int) from public;
grant execute on function public.public_visits_today_count(int) to anon;
grant execute on function public.public_visits_today_count(int) to authenticated;
