-- ============================================================
-- SIKATAMA - Migration 0038: harden security (profiles, public reads, RPCs)
-- Fixes:
--   1) Prevent privilege escalation on profiles (role/is_super_admin/must_change_password)
--   2) Remove public PII read on employees; provide safe public RPC for registration
--   3) Clamp timezone offset on public/stats RPCs
--   4) Add basic anti-abuse checks to create_visit (honeypot + duplicate burst guard)
--   5) Drop unused register_visitor RPC
--   6) Tighten profiles insert/update policies (no direct client privilege changes)
-- Jalankan di Supabase SQL Editor (aman diulang).
-- ============================================================

-- ------------------------------------------------------------
-- 0. Helper: current user is super admin
-- ------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_super_admin = true
  );
$$;

revoke all on function public.is_super_admin() from public;
grant execute on function public.is_super_admin() to authenticated;

-- ------------------------------------------------------------
-- 1. Profiles: block privilege escalation / unsafe direct updates
-- ------------------------------------------------------------
create or replace function public.guard_profile_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_super boolean := false;
begin
  -- Allow service/trigger contexts with no JWT user (e.g. auth trigger inserts).
  if v_uid is null then
    return new;
  end if;

  select exists (
    select 1 from public.profiles p
    where p.id = v_uid and p.is_super_admin = true
  ) into v_is_super;

  -- Nobody may change identity/privilege columns except super admin via controlled flow.
  if new.role is distinct from old.role then
    if not v_is_super then
      raise exception 'Tidak diizinkan mengubah peran.';
    end if;
  end if;

  if new.is_super_admin is distinct from old.is_super_admin then
    if not v_is_super then
      raise exception 'Tidak diizinkan mengubah status super admin.';
    end if;
    -- prevent demoting/leaking super admin flag by non-self target mistakes
  end if;

  -- must_change_password: super admin may set/reset; normal user may only clear their own flag (true -> false)
  if new.must_change_password is distinct from old.must_change_password then
    if v_is_super then
      -- allowed
      null;
    elsif v_uid = old.id and old.must_change_password = true and new.must_change_password = false then
      -- allowed self-clear after password change
      null;
    else
      raise exception 'Tidak diizinkan mengubah status wajib ganti kata sandi.';
    end if;
  end if;

  -- Non-admin/non-self updates are already blocked by RLS; keep this as defense-in-depth.
  if v_uid <> old.id and not public.is_admin() then
    raise exception 'Tidak diizinkan mengubah profil pengguna lain.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_profile_changes on public.profiles;
create trigger trg_guard_profile_changes
  before update on public.profiles
  for each row execute function public.guard_profile_changes();

-- Replace overly-permissive profile policies
drop policy if exists "profiles_update_self_or_admin" on public.profiles;
drop policy if exists "profiles_insert_admin" on public.profiles;

-- Self can update own row (column-level safety enforced by trigger above).
create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Super admin can update any profile (still guarded by trigger for sensitive fields).
create policy "profiles_update_super_admin"
  on public.profiles for update
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- No direct client inserts. Profiles are created by auth trigger / SECURITY DEFINER RPCs.
-- (No insert policy)

-- RPC: clear own must_change_password flag (used by profile page after password change)
create or replace function public.clear_my_must_change_password()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi.';
  end if;

  update public.profiles
  set must_change_password = false
  where id = v_uid;
end;
$$;

revoke all on function public.clear_my_must_change_password() from public;
grant execute on function public.clear_my_must_change_password() to authenticated;

-- ------------------------------------------------------------
-- 2. Employees: remove public PII read, expose safe RPC for registration
-- ------------------------------------------------------------
drop policy if exists "employees_read_public" on public.employees;

create or replace function public.public_employees_list()
returns table (
  id uuid,
  full_name text,
  "position" text,
  rank text,
  sort_order int
)
language sql
stable
security definer
set search_path = public
as $$
  select e.id, e.full_name, e."position", e.rank, e.sort_order
  from public.employees e
  order by e.sort_order asc nulls last, e.full_name asc;
$$;

revoke all on function public.public_employees_list() from public;
grant execute on function public.public_employees_list() to anon, authenticated;

-- ------------------------------------------------------------
-- 3. Drop unused legacy RPC
-- ------------------------------------------------------------
revoke all on function public.register_visitor(text, text) from public;
drop function if exists public.register_visitor(text, text);

-- ------------------------------------------------------------
-- 4. Clamp timezone offsets
-- ------------------------------------------------------------
create or replace function public.public_visits_today_count(p_tz_offset_minutes int default 0)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  with cfg as (
    select greatest(-840, least(840, coalesce(p_tz_offset_minutes, 0))) as tz
  )
  select count(*)
  from public.visits v, cfg
  where v.check_in_at >= (
    date_trunc('day', timezone('utc', now()) + make_interval(mins => cfg.tz))
    - make_interval(mins => cfg.tz)
  )
  and v.check_in_at < (
    date_trunc('day', timezone('utc', now()) + make_interval(mins => cfg.tz))
    + interval '1 day'
    - make_interval(mins => cfg.tz)
  );
$$;

revoke all on function public.public_visits_today_count(int) from public;
grant execute on function public.public_visits_today_count(int) to anon, authenticated;

-- ------------------------------------------------------------
-- 5. Harden create_visit: honeypot + duplicate burst guard
-- ------------------------------------------------------------
create or replace function public.create_visit(
  p_full_name text,
  p_phone text default null,
  p_employee_id uuid default null,
  p_destination_text text default null,
  p_purpose text default null,
  p_remarks text default null,
  p_hp text default null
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
  v_recent_count int;
begin
  -- Honeypot: bots often fill hidden fields. Silently reject.
  if coalesce(trim(p_hp), '') <> '' then
    raise exception 'Permintaan tidak valid.';
  end if;

  v_full_name := nullif(trim(coalesce(p_full_name, '')), '');
  v_phone := nullif(trim(coalesce(p_phone, '')), '');
  v_destination_text := nullif(trim(coalesce(p_destination_text, '')), '');
  v_purpose := nullif(trim(coalesce(p_purpose, '')), '');
  v_remarks := nullif(trim(coalesce(p_remarks, '')), '');

  if v_full_name is null then
    raise exception 'Nama lengkap wajib diisi.';
  end if;
  if char_length(v_full_name) > 120 then
    raise exception 'Nama lengkap terlalu panjang (maks. 120 karakter).';
  end if;
  if v_phone is not null and char_length(v_phone) > 30 then
    raise exception 'Nomor telepon terlalu panjang (maks. 30 karakter).';
  end if;
  if v_phone is not null and v_phone !~ '^[0-9+()[:space:]-]+$' then
    raise exception 'Format nomor telepon tidak valid.';
  end if;
  if v_destination_text is not null and char_length(v_destination_text) > 200 then
    raise exception 'Tujuan terlalu panjang (maks. 200 karakter).';
  end if;
  if v_purpose is not null and char_length(v_purpose) > 120 then
    raise exception 'Keperluan terlalu panjang (maks. 120 karakter).';
  end if;
  if v_remarks is not null and char_length(v_remarks) > 1000 then
    raise exception 'Catatan terlalu panjang (maks. 1000 karakter).';
  end if;

  -- Simple burst guard: same phone or same name+purpose within 20 seconds.
  select count(*) into v_recent_count
  from public.visits vi
  join public.visitors vt on vt.id = vi.visitor_id
  where vi.check_in_at > now() - interval '20 seconds'
    and (
      (v_phone is not null and vt.phone = v_phone)
      or (lower(vt.full_name) = lower(v_full_name) and coalesce(vi.purpose, '') = coalesce(v_purpose, ''))
    );

  if v_recent_count > 0 then
    raise exception 'Pendaftaran terlalu sering. Coba lagi sebentar.';
  end if;

  if p_employee_id is not null then
    if not exists (select 1 from public.employees e where e.id = p_employee_id) then
      raise exception 'Pegawai tujuan tidak ditemukan.';
    end if;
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

revoke all on function public.create_visit(text, text, uuid, text, text, text, text) from public;
grant execute on function public.create_visit(text, text, uuid, text, text, text, text) to anon, authenticated;
