# SurauLive KL

A real-time community status map for suraus and mosques across **Kuala Lumpur**, built to surface the practical information standard maps miss: exact indoor mall wayfinding (floor/wing), live crowd & wudu queue levels, telekung availability, women's section & wheelchair filters, and estimated Iqamah countdowns.

## Key Features

- **Kuala Lumpur Hotspot Coverage:** Pre-seeded with 16 major KL mosques and mall/transit suraus (Suria KLCC, Masjid As-Syakirin, Pavilion KL, The Exchange TRX, Masjid Negara, Masjid Jamek, Mid Valley, The Gardens, NU Sentral, LaLaport BBCC, MyTOWN, Sunway Velocity, Masjid Wilayah, Publika, Bangsar Village II, Berjaya Times Square).
- **Color-Coded Live Pins:** Interactive OpenStreetMap/CartoDB map (via Leaflet — zero API keys or billing cards required) showing **Quiet (Q)**, **Moderate (M)**, **Packed (P)**, and **Expired / No Recent Report (?)**.
- **Exact Indoor Wayfinding:** Highlights exact mall floor, wing, and lift/escalator directions.
- **KL Prayer & Iqamah Countdown:** Pulls JAKIM-method Kuala Lumpur prayer times (with offline fallback) and calculates per-surau estimated Iqamah windows.
- **1-Tap Live Updates & Confirmation:** Frictionless Waze-style reporting (Crowd, Wudu Queue, Telekung Status, optional 1-line tip) with a 60-second anti-spam cooldown and "Confirm accurate" voting.
- **3-Hour Staleness Decay:** Reports older than 3 hours automatically revert to grey (`No Recent Report`) so Friday rush reports never mislead users hours later.
- **Add Missing Surau:** Drop a pin anywhere on the KL map to add a new surau with floor directions and facility flags.
- **Built-In Stage QR Modal:** One click shows a scannable QR code of the live URL for interactive audience/judge demos.
- **Dual-Mode Backend:** Runs out-of-the-box with zero configuration (**Local Live Mode** with `localStorage` + multi-tab `BroadcastChannel` sync), and switches automatically to **Supabase Realtime** when environment keys are configured.

## Quick Start (Local)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Everything works immediately without any API keys.

## Connect Supabase Realtime (2 Minutes)

To sync updates live across phones and the stage projector:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and paste your project credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

4. Restart `npm run dev` (or add the same two variables in Vercel Project Settings). The top badge automatically switches from **Local Live** to **Realtime**.

## Deploy to Vercel

1. Import this GitHub repository in [vercel.com/new](https://vercel.com/new).
2. Vercel auto-detects **Vite** (`npm run build` -> `dist`).
3. Optional: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Environment Variables.
4. Click **Deploy** and open **Stage QR** during your pitch.
