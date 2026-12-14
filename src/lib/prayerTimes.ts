import type { PrayerTimings } from '../types/surau';

const CACHE_KEY_PREFIX = 'suraulive_kl_prayer_';

/** Reliable Kuala Lumpur baseline timings (JAKIM Zone WLY01 average) used if offline. */
const FALLBACK_KL_TIMINGS: Omit<PrayerTimings, 'dateLabel' | 'source'> = {
  Fajr: '05:56',
  Dhuhr: '13:12',
  Asr: '16:34',
  Maghrib: '19:08',
  Isha: '20:22',
};

const PRAYER_ORDER: Array<keyof typeof FALLBACK_KL_TIMINGS> = [
  'Fajr',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
];

function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function cleanTime(raw: string): string {
  const match = raw.match(/(\d{2}:\d{2})/);
  return match ? match[1] : '00:00';
}

export async function fetchKlPrayerTimes(): Promise<PrayerTimings> {
  const key = `${CACHE_KEY_PREFIX}${todayKey()}`;

  try {
    const cached = localStorage.getItem(key);
    if (cached) {
      return JSON.parse(cached) as PrayerTimings;
    }
  } catch {
    // ignore storage access issues
  }

  const fallbackDate = new Date().toLocaleDateString('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  try {
    // Method 17 = Jabatan Kemajuan Islam Malaysia (JAKIM)
    const res = await fetch(
      'https://api.aladhan.com/v1/timingsByCity?city=Kuala+Lumpur&country=Malaysia&method=17'
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const t = json?.data?.timings;
    if (!t?.Fajr || !t?.Dhuhr || !t?.Asr || !t?.Maghrib || !t?.Isha) {
      throw new Error('Incomplete prayer response');
    }

    const result: PrayerTimings = {
      Fajr: cleanTime(t.Fajr),
      Dhuhr: cleanTime(t.Dhuhr),
      Asr: cleanTime(t.Asr),
      Maghrib: cleanTime(t.Maghrib),
      Isha: cleanTime(t.Isha),
      dateLabel: json?.data?.date?.readable ?? fallbackDate,
      source: 'aladhan',
    };

    try {
      localStorage.setItem(key, JSON.stringify(result));
    } catch {
      // ignore quota errors
    }
    return result;
  } catch {
    return {
      ...FALLBACK_KL_TIMINGS,
      dateLabel: fallbackDate,
      source: 'fallback',
    };
  }
}

function toMinutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function format12Hour(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = hRaw ?? 0;
  const m = String(mRaw ?? 0).padStart(2, '0');
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

export function formatCountdown(totalMinutes: number): string {
  if (totalMinutes <= 0) return 'Now';
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins === 0 ? `${hrs} hr` : `${hrs} hr ${mins} min`;
}

export interface IqamahWindowInfo {
  prayerName: string;
  adhanTime: string;
  iqamahTime: string;
  phase: 'before_adhan' | 'between_adhan_and_iqamah';
  minsUntilAdhan: number;
  minsUntilIqamah: number;
}

export function getPrayerCountdown(
  timings: PrayerTimings,
  iqamahOffsetMins = 10,
  now = new Date()
): IqamahWindowInfo {
  const nowMins = now.getHours() * 60 + now.getMinutes();

  for (const name of PRAYER_ORDER) {
    const adhanMins = toMinutesOfDay(timings[name]);
    const iqamahMins = adhanMins + iqamahOffsetMins;

    if (nowMins < adhanMins) {
      const iqamahH = Math.floor(iqamahMins / 60) % 24;
      const iqamahM = iqamahMins % 60;
      const iqamahStr = `${String(iqamahH).padStart(2, '0')}:${String(iqamahM).padStart(2, '0')}`;
      return {
        prayerName: name,
        adhanTime: timings[name],
        iqamahTime: iqamahStr,
        phase: 'before_adhan',
        minsUntilAdhan: adhanMins - nowMins,
        minsUntilIqamah: iqamahMins - nowMins,
      };
    }

    if (nowMins >= adhanMins && nowMins < iqamahMins) {
      const iqamahH = Math.floor(iqamahMins / 60) % 24;
      const iqamahM = iqamahMins % 60;
      const iqamahStr = `${String(iqamahH).padStart(2, '0')}:${String(iqamahM).padStart(2, '0')}`;
      return {
        prayerName: name,
        adhanTime: timings[name],
        iqamahTime: iqamahStr,
        phase: 'between_adhan_and_iqamah',
        minsUntilAdhan: 0,
        minsUntilIqamah: iqamahMins - nowMins,
      };
    }
  }

  // After Isha Iqamah -> next day's Fajr
  const fajrMins = toMinutesOfDay(timings.Fajr);
  const minsUntilAdhan = 24 * 60 - nowMins + fajrMins;
  const iqamahTotal = fajrMins + iqamahOffsetMins;
  const iqamahStr = `${String(Math.floor(iqamahTotal / 60) % 24).padStart(2, '0')}:${String(
    iqamahTotal % 60
  ).padStart(2, '0')}`;

  return {
    prayerName: 'Fajr',
    adhanTime: timings.Fajr,
    iqamahTime: iqamahStr,
    phase: 'before_adhan',
    minsUntilAdhan,
    minsUntilIqamah: minsUntilAdhan + iqamahOffsetMins,
  };
}
