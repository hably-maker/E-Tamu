-- Tambah posisi background (object-position / background-position)
alter table public.site_settings
  add column if not exists hero_bg_pos text not null default 'center',
  add column if not exists form_bg_pos text not null default 'center';
