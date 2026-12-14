import type {
  EffectiveStatus,
  StatusUpdate,
  SurauCategory,
  TelekungStatus,
  WuduQueue,
} from '../types/surau';

/** Status reports older than 3 hours decay to "stale" so old rush alerts never mislead users. */
export const STALE_AFTER_MINUTES = 180;

export function getMinutesSince(isoString: string): number {
  const diffMs = Date.now() - new Date(isoString).getTime();
  return Math.max(0, Math.floor(diffMs / 60000));
}

export function getEffectiveStatus(update: StatusUpdate | null): EffectiveStatus {
  if (!update) return 'stale';
  if (getMinutesSince(update.createdAt) >= STALE_AFTER_MINUTES) return 'stale';
  return update.crowdLevel;
}

export function formatRelativeTime(isoString: string): string {
  const mins = getMinutesSince(isoString);
  if (mins < 1) return 'Just now';
  if (mins === 1) return '1 min ago';
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs === 1) return '1 hr ago';
  if (hrs < 24) return `${hrs} hrs ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const STATUS_META: Record<
  EffectiveStatus,
  {
    label: string;
    shortLabel: string;
    pinHex: string;
    badgeBg: string;
    badgeText: string;
    dotClass: string;
    rank: number;
  }
> = {
  quiet: {
    label: 'Quiet Now',
    shortLabel: 'Quiet',
    pinHex: '#059669',
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-emerald-800',
    dotClass: 'bg-emerald-600',
    rank: 0,
  },
  moderate: {
    label: 'Moderate Crowd',
    shortLabel: 'Moderate',
    pinHex: '#D97706',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-900',
    dotClass: 'bg-amber-500',
    rank: 1,
  },
  packed: {
    label: 'Packed / Busy',
    shortLabel: 'Packed',
    pinHex: '#DC2626',
    badgeBg: 'bg-red-50 border-red-200',
    badgeText: 'text-red-800',
    dotClass: 'bg-red-600',
    rank: 2,
  },
  stale: {
    label: 'No Recent Report',
    shortLabel: 'No Report',
    pinHex: '#64748B',
    badgeBg: 'bg-stone-100 border-stone-200',
    badgeText: 'text-stone-700',
    dotClass: 'bg-stone-400',
    rank: 3,
  },
};

export const WUDU_LABELS: Record<WuduQueue, string> = {
  clear: 'No queue',
  short: 'Short wait (2-4 min)',
  long: 'Long queue (5+ min)',
};

export const TELEKUNG_LABELS: Record<TelekungStatus, string> = {
  available: 'Clean & available',
  low: 'Running low',
  bring_own: 'Best to bring own',
};

export const CATEGORY_LABELS: Record<SurauCategory, string> = {
  masjid: 'Masjid',
  mall: 'Mall Surau',
  transit: 'Transit Hub',
  office: 'Office / Tower',
};

/** Haversine distance in kilometers between two lat/lng coordinates. */
export function distanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}
