-- Run in Supabase Dashboard > SQL Editor.
-- Public visitors can INSERT bookings. Only authenticated admins can SELECT/DELETE.

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  service text not null,
  price numeric(10,2) not null,
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.bookings enable row level security;

drop policy if exists "Anyone can submit a booking" on public.bookings;
create policy "Anyone can submit a booking"
on public.bookings for insert to anon, authenticated
with check (
  length(trim(first_name)) > 0 and length(trim(last_name)) > 0
  and length(trim(email)) > 0 and length(trim(phone)) > 0
  and length(trim(message)) > 0
);

drop policy if exists "Admins can view bookings" on public.bookings;
create policy "Admins can view bookings"
on public.bookings for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete bookings" on public.bookings;
create policy "Admins can delete bookings"
on public.bookings for delete to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
