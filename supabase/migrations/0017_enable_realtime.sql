-- ============================================================
-- SIKATAMA (Sistem Informasi Kunjungan dan Administrasi Tamu Pengadilan Militer Utama) — Aktifkan Realtime untuk tabel visits & visitors
-- ============================================================

alter publication supabase_realtime add table public.visits;
alter publication supabase_realtime add table public.visitors;
