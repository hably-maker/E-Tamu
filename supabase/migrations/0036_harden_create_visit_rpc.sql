-- ============================================================
-- SIKATAMA - Migration 0036: harden create_visit (batas panjang & validasi)
-- Masalah: create_visit menerima input teks tanpa batas panjang, sehingga
--          dapat dipakai untuk menyimpan payload sangat besar / spam.
--          Error detail Supabase juga ditampilkan ke publik di frontend.
-- Solusi: validasi panjang/format dasar di RPC. Frontend disanitasi terpisah.
-- Jalankan di Supabase SQL Editor (aman diulang).
-- ============================================================

create or replace function public.create_visit(
  p_full_name text,
  p_phone text default null,
  p_employee_id uuid default null,
  p_destination_text text default null,
  p_purpose text default null,
  p_remarks text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_visitor_id uuid;
  v_visit_id uuid;
  v_full_name text;
  v_phone text;
  v_destination_text text;
  v_purpose text;
  v_remarks text;
begin
  v_full_name := left(trim(coalesce(p_full_name, '')), 120);
  v_phone := nullif(left(trim(coalesce(p_phone, '')), 30), '');
  v_destination_text := nullif(left(trim(coalesce(p_destination_text, '')), 200), '');
  v_purpose := nullif(left(trim(coalesce(p_purpose, '')), 200), '');
  v_remarks := nullif(left(trim(coalesce(p_remarks, '')), 500), '');

  if v_full_name = '' then
    raise exception 'Nama wajib diisi.';
  end if;

  if char_length(v_full_name) < 2 then
    raise exception 'Nama terlalu pendek.';
  end if;

  if v_phone is not null and v_phone !~ '^[0-9+()[:space:]-]{6,30}$' then
    raise exception 'Format nomor telepon tidak valid.';
  end if;

  if p_employee_id is null and v_destination_text is null then
    raise exception 'Tujuan kunjungan wajib diisi.';
  end if;

  if v_purpose is null then
    raise exception 'Keperluan wajib diisi.';
  end if;

  insert into public.visitors (full_name, phone)
  values (v_full_name, v_phone)
  returning id into v_visitor_id;

  insert into public.visits (visitor_id, employee_id, destination_text, purpose, remarks)
  values (v_visitor_id, p_employee_id, v_destination_text, v_purpose, v_remarks)
  returning id into v_visit_id;

  return v_visit_id;
end;
$$;

revoke all on function public.create_visit(text, text, uuid, text, text, text) from public;
grant execute on function public.create_visit(text, text, uuid, text, text, text) to anon;
grant execute on function public.create_visit(text, text, uuid, text, text, text) to authenticated;
