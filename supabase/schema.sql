-- SurauLive KL — Supabase Schema + Realtime + Kuala Lumpur Seed Data
-- Run this once in your Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.suraus (
  id text primary key default ('kl-' || substr(gen_random_uuid()::text, 1, 8)),
  name text not null,
  area text not null,
  category text not null check (category in ('masjid', 'mall', 'transit', 'office')),
  lat double precision not null,
  lng double precision not null,
  address text not null,
  wayfinding_note text not null,
  has_womens_area boolean not null default true,
  has_telekung boolean not null default true,
  has_wheelchair boolean not null default false,
  has_ac boolean not null default true,
  iqamah_offset_mins integer not null default 10,
  created_at timestamptz not null default now()
);

create table if not exists public.status_updates (
  id uuid primary key default gen_random_uuid(),
  surau_id text not null references public.suraus(id) on delete cascade,
  crowd_level text not null check (crowd_level in ('quiet', 'moderate', 'packed')),
  wudu_queue text not null check (wudu_queue in ('clear', 'short', 'long')),
  telekung_status text not null check (telekung_status in ('available', 'low', 'bring_own')),
  note text,
  confirmations integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_status_updates_surau_created
  on public.status_updates (surau_id, created_at desc);

-- Atomic confirmation counter RPC
create or replace function public.increment_update_confirmations(target_update_id uuid)
returns void
language sql
security definer
as $$
  update public.status_updates
  set confirmations = confirmations + 1
  where id = target_update_id;
$$;

-- Open RLS policies for frictionless community reporting
alter table public.suraus enable row level security;
alter table public.status_updates enable row level security;

drop policy if exists "Public read suraus" on public.suraus;
create policy "Public read suraus" on public.suraus for select using (true);

drop policy if exists "Public insert suraus" on public.suraus;
create policy "Public insert suraus" on public.suraus for insert with check (true);

drop policy if exists "Public read status_updates" on public.status_updates;
create policy "Public read status_updates" on public.status_updates for select using (true);

drop policy if exists "Public insert status_updates" on public.status_updates;
create policy "Public insert status_updates" on public.status_updates for insert with check (true);

-- Enable Realtime broadcasts
alter publication supabase_realtime add table public.suraus;
alter publication supabase_realtime add table public.status_updates;

-- Seed Kuala Lumpur Hotspot Suraus & Mosques
insert into public.suraus (
  id, name, area, category, lat, lng, address, wayfinding_note,
  has_womens_area, has_telekung, has_wheelchair, has_ac, iqamah_offset_mins
) values
  ('kl-suria-klcc', 'Surau Al-Mizan, Suria KLCC', 'KLCC', 'mall', 3.1578, 101.7117,
   'Suria KLCC, Jalan Ampang, 50088 Kuala Lumpur',
   'Concourse Level (C), Ramlee Mall Wing, corridor beside Cold Storage & escalators.',
   true, true, true, true, 10),
  ('kl-masjid-assyakirin', 'Masjid As-Syakirin KLCC', 'KLCC Park', 'masjid', 3.1566, 101.7159,
   'Lot 41, Seksyen 58, Jalan Pinang, 50450 Kuala Lumpur',
   'East edge of KLCC Park, 3-minute covered walk from Suria KLCC Park Mall exit.',
   true, true, true, true, 12),
  ('kl-pavilion', 'Surau Pavilion Kuala Lumpur', 'Bukit Bintang', 'mall', 3.1490, 101.7133,
   '168 Jalan Bukit Bintang, 55100 Kuala Lumpur',
   'Level 1M, Connection / Bukit Bintang wing. Take the lift beside Mercato or escalator near Parkson.',
   true, true, true, true, 10),
  ('kl-exchange-trx', 'Surau The Exchange TRX', 'Tun Razak Exchange', 'mall', 3.1422, 101.7186,
   'Persiaran TRX, Imbi, 55188 Kuala Lumpur',
   'Concourse Level (C), near TRX MRT exit corridor and central lift lobby.',
   true, true, true, true, 10),
  ('kl-masjid-negara', 'Masjid Negara (National Mosque)', 'Lake Gardens', 'masjid', 3.1419, 101.6917,
   'Jalan Perdana, Tasik Perdana, 50480 Kuala Lumpur',
   'Main pedestrian bridge connects directly from Kuala Lumpur KTM station.',
   true, true, true, true, 15),
  ('kl-masjid-jamek', 'Masjid Jamek Sultan Abdul Samad', 'Dataran Merdeka', 'masjid', 3.1489, 101.6956,
   'Jalan Tun Perak, City Centre, 50050 Kuala Lumpur',
   'Right outside Masjid Jamek LRT interchange exit (River of Life confluence).',
   true, true, true, false, 12),
  ('kl-midvalley-north', 'Surau Mid Valley Megamall (North)', 'Mid Valley City', 'mall', 3.1177, 101.6774,
   'Lingkaran Syed Putra, Mid Valley City, 59200 Kuala Lumpur',
   'Level 3, North Court corridor past GSC Cinema towards the north lift lobby.',
   true, true, true, true, 10),
  ('kl-gardens-mall', 'Surau The Gardens Mall', 'Mid Valley City', 'mall', 3.1185, 101.6758,
   'Lingkaran Syed Putra, Mid Valley City, 59200 Kuala Lumpur',
   'Level 3, South Wing next to the quiet lift lobby (2-min bridge walk from Mid Valley).',
   true, true, true, true, 10),
  ('kl-nu-sentral', 'Surau NU Sentral & KL Sentral', 'KL Sentral', 'transit', 3.1336, 101.6869,
   '201 Jalan Tun Sambanthan, Brickfields, 50470 Kuala Lumpur',
   'Level LG inside NU Sentral near the escalator down from the ERL/Monorail link.',
   true, true, true, true, 10),
  ('kl-lalaport', 'Surau LaLaport BBCC', 'Pudu / Bukit Bintang', 'mall', 3.1399, 101.7094,
   '2 Jalan Hang Tuah, Bukit Bintang, 55100 Kuala Lumpur',
   'Level 3 near the Central Rooftop Garden link and Hang Tuah LRT walkway.',
   true, true, true, true, 10),
  ('kl-times-square', 'Surau Berjaya Times Square', 'Imbi', 'mall', 3.1422, 101.7105,
   '1 Jalan Imbi, 55100 Kuala Lumpur',
   'Level 5, East Wing corridor near the Theme Park entrance and east lifts.',
   true, true, false, true, 10),
  ('kl-mytown', 'Surau MyTOWN Shopping Centre', 'Cheras / Cochrane', 'mall', 3.1348, 101.7229,
   '6 Jalan Cochrane, Seksyen 90, 55100 Kuala Lumpur',
   'Basement 1 (B1), corridor near IKEA Cheras link bridge and Cochrane MRT access.',
   true, true, true, true, 10),
  ('kl-sunway-velocity', 'Surau Sunway Velocity Mall', 'Cheras / Maluri', 'mall', 3.1282, 101.7248,
   'Lingkaran SV, Sunway Velocity, 55100 Kuala Lumpur',
   'Level 3, Vanity Atrium wing behind the cinema escalator lobby.',
   true, true, true, true, 10),
  ('kl-masjid-wilayah', 'Masjid Wilayah Persekutuan', 'Jalan Duta', 'masjid', 3.1717, 101.6713,
   'Jalan Tuanku Abdul Halim, Kompleks Kerajaan, 50480 Kuala Lumpur',
   'Enter via Gate A for covered basement parking directly beneath the main prayer hall.',
   true, true, true, true, 15),
  ('kl-publika', 'Surau Publika Shopping Gallery', 'Solaris Dutamas', 'mall', 3.1707, 101.6656,
   '1 Jalan Dutamas 1, Solaris Dutamas, 50480 Kuala Lumpur',
   'Level G2, Blue Zone corridor near the Solaris entrance and BIG Grocer escalators.',
   true, true, true, true, 10),
  ('kl-bangsar-village', 'Surau Bangsar Village II', 'Bangsar', 'mall', 3.1304, 101.6712,
   '2 Jalan Telawi 1, Bangsar Baru, 59100 Kuala Lumpur',
   'Level 3, next to the covered multi-storey carpark link bridge.',
   true, true, false, true, 10)
on conflict (id) do nothing;

insert into public.status_updates (surau_id, crowd_level, wudu_queue, telekung_status, note, confirmations, created_at)
values
  ('kl-suria-klcc', 'moderate', 'short', 'available', 'Clean floor, steady office crowd. Extra sejadah on side rack.', 4, now() - interval '9 minutes'),
  ('kl-masjid-assyakirin', 'quiet', 'clear', 'available', 'Spacious main prayer hall, plenty of wudu taps open.', 6, now() - interval '14 minutes'),
  ('kl-pavilion', 'packed', 'long', 'low', 'Women wudu queue about 6 people right now.', 5, now() - interval '6 minutes'),
  ('kl-exchange-trx', 'quiet', 'clear', 'available', 'Very clean, fresh telekung stocked, bright wudu area.', 7, now() - interval '11 minutes'),
  ('kl-midvalley-north', 'packed', 'long', 'low', 'Busy right now; The Gardens Level 3 surau next door is quieter.', 8, now() - interval '5 minutes'),
  ('kl-gardens-mall', 'quiet', 'clear', 'available', 'Quiet alternative to Mid Valley. Freshly cleaned.', 5, now() - interval '16 minutes');
