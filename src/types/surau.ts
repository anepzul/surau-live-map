export type SurauCategory = 'masjid' | 'mall' | 'transit' | 'office';

export type CrowdLevel = 'quiet' | 'moderate' | 'packed';

export type EffectiveStatus = CrowdLevel | 'stale';

export type WuduQueue = 'clear' | 'short' | 'long';

export type TelekungStatus = 'available' | 'low' | 'bring_own';

export interface StatusUpdate {
  id: string;
  surauId: string;
  crowdLevel: CrowdLevel;
  wuduQueue: WuduQueue;
  telekungStatus: TelekungStatus;
  note?: string;
  confirmations: number;
  createdAt: string; // ISO timestamp
}

export interface Surau {
  id: string;
  name: string;
  area: string;
  category: SurauCategory;
  lat: number;
  lng: number;
  address: string;
  wayfindingNote: string;
  hasWomensArea: boolean;
  hasTelekung: boolean;
  hasWheelchair: boolean;
  hasAc: boolean;
  iqamahOffsetMins: number;
  latestUpdate: StatusUpdate | null;
  recentUpdates: StatusUpdate[];
}

export interface NewStatusPayload {
  surauId: string;
  crowdLevel: CrowdLevel;
  wuduQueue: WuduQueue;
  telekungStatus: TelekungStatus;
  note?: string;
}

export interface NewSurauPayload {
  name: string;
  area: string;
  category: SurauCategory;
  lat: number;
  lng: number;
  address: string;
  wayfindingNote: string;
  hasWomensArea: boolean;
  hasTelekung: boolean;
  hasWheelchair: boolean;
  hasAc: boolean;
  iqamahOffsetMins: number;
}

export type FilterKey =
  | 'quiet'
  | 'womens'
  | 'telekung'
  | 'wheelchair'
  | 'mall'
  | 'masjid';

export type SortMode = 'distance' | 'recent' | 'quietest';

export interface PrayerTimings {
  Fajr: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  dateLabel: string;
  source: 'aladhan' | 'fallback';
}
