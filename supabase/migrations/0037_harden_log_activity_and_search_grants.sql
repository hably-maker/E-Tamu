-- ============================================================
-- SIKATAMA - Migration 0037: harden log_activity & grant search_global
-- Masalah:
--   1) log_activity menerima p_admin_id/p_admin_name dari client, sehingga
--      admin yang sah bisa memalsukan identitas log.
--   2) search_global (0026) tidak revoke EXECUTE dari PUBLIC (pola tidak konsisten).
-- Solusi:
--   - Ambil identitas admin dari auth.uid() + profiles di server-side.
--   - Revoke/grant search_global secara eksplisit.
-- Jalankan di Supabase SQL Editor (aman diulang).
-- ============================================================

create or replace function public.log_activity(
  p_action text,
  p_target_type text,
  p_admin_id uuid default null,
  p_admin_name text default 'Admin',
  p_target_id uuid default null,
  p_target_name text default null,
  p_detail text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid;
  v_admin_name text;
begin
  v_admin_id := auth.uid();

  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat mencatat aktivitas.';
  end if;

  select coalesce(nullif(trim(p.full_name), ''), 'Admin')
    into v_admin_name
  from public.profiles p
  where p.id = v_admin_id;

  v_admin_name := coalesce(v_admin_name, 'Admin');

  insert into public.activity_logs (
    admin_id,
    admin_name,
    action,
    target_type,
    target_id,
    target_name,
    detail
  ) values (
    v_admin_id,
    v_admin_name,
    p_action,
    p_target_type,
    p_target_id,
    p_target_name,
    p_detail
  );
end;
$$;

revoke all on function public.log_activity(text, text, uuid, text, uuid, text, text) from public;
grant execute on function public.log_activity(text, text, uuid, text, uuid, text, text) to authenticated;

-- Rapikan grant search_global (fungsi dari 0026 sudah punya cek is_admin() internal)
revoke all on function public.search_global(text, text, int, int) from public;
grant execute on function public.search_global(text, text, int, int) to authenticated;
grant execute on function public.search_global(text, text, int, int) to service_role;
