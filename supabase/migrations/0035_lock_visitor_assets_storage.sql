-- ============================================================
-- SIKATAMA - Migration 0035: kunci bucket visitor-assets yang tidak dipakai
-- Masalah: 0001 membuat bucket visitor-assets (public) dengan policy insert/read
--          publik tanpa batas role/auth. Fitur foto/tanda tangan tamu tidak
--          dipakai aplikasi, sehingga bucket ini menjadi permukaan abuse.
-- Solusi: hapus policy publik dan set bucket ke private.
-- Jalankan di Supabase SQL Editor (aman diulang).
-- ============================================================

-- Hapus policy publik lama (nama dari 0001)
drop policy if exists "visitor_assets_read_public" on storage.objects;
drop policy if exists "visitor_assets_insert_public" on storage.objects;

-- Pastikan tidak ada policy tulis/baca publik tersisa untuk bucket ini
drop policy if exists "visitor_assets_update_public" on storage.objects;
drop policy if exists "visitor_assets_delete_public" on storage.objects;

-- Jadikan bucket private (tidak ada akses publik). Jika bucket belum ada, no-op.
update storage.buckets
set public = false
where id = 'visitor-assets';
