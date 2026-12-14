import { createInitialKlSuraus } from '../data/klSuraus';
import type {
  NewStatusPayload,
  NewSurauPayload,
  StatusUpdate,
  Surau,
} from '../types/surau';
import { isSupabaseConfigured, supabase } from './supabase';

const STORAGE_KEY = 'suraulive_kl_data_v1';
const COOLDOWN_KEY = 'suraulive_kl_cooldown_v1';
const VOTED_KEY = 'suraulive_kl_voted_v1';
const CHANNEL_NAME = 'suraulive_kl_realtime';

/** Lightweight per-surau rate limit (60s so stage demos stay smooth while curbing spam). */
export const REPORT_COOLDOWN_SECONDS = 60;

interface DbSurauRow {
  id: string;
  name: string;
  area: string;
  category: Surau['category'];
  lat: number;
  lng: number;
  address: string;
  wayfinding_note: string;
  has_womens_area: boolean;
  has_telekung: boolean;
  has_wheelchair: boolean;
  has_ac: boolean;
  iqamah_offset_mins: number;
}

interface DbStatusRow {
  id: string;
  surau_id: string;
  crowd_level: StatusUpdate['crowdLevel'];
  wudu_queue: StatusUpdate['wuduQueue'];
  telekung_status: StatusUpdate['telekungStatus'];
  note: string | null;
  confirmations: number;
  created_at: string;
}

function mapStatusRow(row: DbStatusRow): StatusUpdate {
  return {
    id: row.id,
    surauId: row.surau_id,
    crowdLevel: row.crowd_level,
    wuduQueue: row.wudu_queue,
    telekungStatus: row.telekung_status,
    note: row.note ?? undefined,
    confirmations: row.confirmations ?? 0,
    createdAt: row.created_at,
  };
}

function readLocalSuraus(): Surau[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Surau[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fall back to fresh seed
  }
  const seeded = createInitialKlSuraus();
  writeLocalSuraus(seeded);
  return seeded;
}

function writeLocalSuraus(suraus: Surau[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(suraus));
  } catch {
    // ignore quota errors
  }
}

function notifyLocalTabs(): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.postMessage({ type: 'refresh', ts: Date.now() });
    bc.close();
  } catch {
    // ignore unsupported environments
  }
}

export function getCooldownRemainingSeconds(surauId: string): number {
  try {
    const map = JSON.parse(localStorage.getItem(COOLDOWN_KEY) || '{}') as Record<
      string,
      number
    >;
    const lastTs = map[surauId];
    if (!lastTs) return 0;
    const elapsed = Math.floor((Date.now() - lastTs) / 1000);
    return Math.max(0, REPORT_COOLDOWN_SECONDS - elapsed);
  } catch {
    return 0;
  }
}

function recordCooldown(surauId: string): void {
  try {
    const map = JSON.parse(localStorage.getItem(COOLDOWN_KEY) || '{}') as Record<
      string,
      number
    >;
    map[surauId] = Date.now();
    localStorage.setItem(COOLDOWN_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function hasConfirmedUpdate(updateId: string): boolean {
  try {
    const voted = JSON.parse(localStorage.getItem(VOTED_KEY) || '[]') as string[];
    return voted.includes(updateId);
  } catch {
    return false;
  }
}

function markConfirmedUpdate(updateId: string): void {
  try {
    const voted = JSON.parse(localStorage.getItem(VOTED_KEY) || '[]') as string[];
    if (!voted.includes(updateId)) {
      voted.push(updateId);
      localStorage.setItem(VOTED_KEY, JSON.stringify(voted.slice(-100)));
    }
  } catch {
    // ignore
  }
}

export async function loadSuraus(): Promise<{
  suraus: Surau[];
  mode: 'supabase' | 'local';
}> {
  if (isSupabaseConfigured && supabase) {
    const [surauRes, updatesRes] = await Promise.all([
      supabase.from('suraus').select('*').order('name', { ascending: true }),
      supabase
        .from('status_updates')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
    ]);

    if (surauRes.error) throw new Error(surauRes.error.message);
    if (updatesRes.error) throw new Error(updatesRes.error.message);

    const updatesBySurau = new Map<string, StatusUpdate[]>();
    for (const row of (updatesRes.data ?? []) as DbStatusRow[]) {
      const mapped = mapStatusRow(row);
      const list = updatesBySurau.get(mapped.surauId) ?? [];
      list.push(mapped);
      updatesBySurau.set(mapped.surauId, list);
    }

    const suraus: Surau[] = ((surauRes.data ?? []) as DbSurauRow[]).map((row) => {
      const recent = (updatesBySurau.get(row.id) ?? []).slice(0, 5);
      return {
        id: row.id,
        name: row.name,
        area: row.area,
        category: row.category,
        lat: Number(row.lat),
        lng: Number(row.lng),
        address: row.address,
        wayfindingNote: row.wayfinding_note,
        hasWomensArea: row.has_womens_area,
        hasTelekung: row.has_telekung,
        hasWheelchair: row.has_wheelchair,
        hasAc: row.has_ac,
        iqamahOffsetMins: row.iqamah_offset_mins,
        latestUpdate: recent[0] ?? null,
        recentUpdates: recent,
      };
    });

    return { suraus, mode: 'supabase' };
  }

  return { suraus: readLocalSuraus(), mode: 'local' };
}

export async function submitStatusUpdate(
  payload: NewStatusPayload
): Promise<StatusUpdate> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('status_updates')
      .insert({
        surau_id: payload.surauId,
        crowd_level: payload.crowdLevel,
        wudu_queue: payload.wuduQueue,
        telekung_status: payload.telekungStatus,
        note: payload.note?.trim() || null,
        confirmations: 0,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    recordCooldown(payload.surauId);
    return mapStatusRow(data as DbStatusRow);
  }

  const update: StatusUpdate = {
    id: `upd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    surauId: payload.surauId,
    crowdLevel: payload.crowdLevel,
    wuduQueue: payload.wuduQueue,
    telekungStatus: payload.telekungStatus,
    note: payload.note?.trim() || undefined,
    confirmations: 0,
    createdAt: new Date().toISOString(),
  };

  const current = readLocalSuraus();
  const next = current.map((s) =>
    s.id === payload.surauId
      ? {
          ...s,
          latestUpdate: update,
          recentUpdates: [update, ...s.recentUpdates].slice(0, 5),
        }
      : s
  );
  writeLocalSuraus(next);
  recordCooldown(payload.surauId);
  notifyLocalTabs();
  return update;
}

export async function confirmStatusUpdate(
  surauId: string,
  updateId: string
): Promise<void> {
  if (hasConfirmedUpdate(updateId)) return;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.rpc('increment_update_confirmations', {
      target_update_id: updateId,
    });
    if (error) throw new Error(error.message);
    markConfirmedUpdate(updateId);
    return;
  }

  const current = readLocalSuraus();
  const next = current.map((s) => {
    if (s.id !== surauId) return s;
    const updatedList = s.recentUpdates.map((u) =>
      u.id === updateId ? { ...u, confirmations: u.confirmations + 1 } : u
    );
    const updatedLatest =
      s.latestUpdate?.id === updateId
        ? { ...s.latestUpdate, confirmations: s.latestUpdate.confirmations + 1 }
        : s.latestUpdate;
    return {
      ...s,
      latestUpdate: updatedLatest,
      recentUpdates: updatedList,
    };
  });
  writeLocalSuraus(next);
  markConfirmedUpdate(updateId);
  notifyLocalTabs();
}

export async function createSurau(payload: NewSurauPayload): Promise<Surau> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('suraus')
      .insert({
        name: payload.name.trim(),
        area: payload.area.trim(),
        category: payload.category,
        lat: payload.lat,
        lng: payload.lng,
        address: payload.address.trim(),
        wayfinding_note: payload.wayfindingNote.trim(),
        has_womens_area: payload.hasWomensArea,
        has_telekung: payload.hasTelekung,
        has_wheelchair: payload.hasWheelchair,
        has_ac: payload.hasAc,
        iqamah_offset_mins: payload.iqamahOffsetMins,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    const row = data as DbSurauRow;
    return {
      id: row.id,
      name: row.name,
      area: row.area,
      category: row.category,
      lat: Number(row.lat),
      lng: Number(row.lng),
      address: row.address,
      wayfindingNote: row.wayfinding_note,
      hasWomensArea: row.has_womens_area,
      hasTelekung: row.has_telekung,
      hasWheelchair: row.has_wheelchair,
      hasAc: row.has_ac,
      iqamahOffsetMins: row.iqamah_offset_mins,
      latestUpdate: null,
      recentUpdates: [],
    };
  }

  const created: Surau = {
    id: `kl-custom-${Date.now()}`,
    name: payload.name.trim(),
    area: payload.area.trim(),
    category: payload.category,
    lat: payload.lat,
    lng: payload.lng,
    address: payload.address.trim(),
    wayfindingNote: payload.wayfindingNote.trim(),
    hasWomensArea: payload.hasWomensArea,
    hasTelekung: payload.hasTelekung,
    hasWheelchair: payload.hasWheelchair,
    hasAc: payload.hasAc,
    iqamahOffsetMins: payload.iqamahOffsetMins,
    latestUpdate: null,
    recentUpdates: [],
  };

  const current = readLocalSuraus();
  writeLocalSuraus([created, ...current]);
  notifyLocalTabs();
  return created;
}

export function resetLocalDemoData(): Surau[] {
  const fresh = createInitialKlSuraus();
  writeLocalSuraus(fresh);
  try {
    localStorage.removeItem(COOLDOWN_KEY);
    localStorage.removeItem(VOTED_KEY);
  } catch {
    // ignore
  }
  notifyLocalTabs();
  return fresh;
}

export function subscribeToLiveChanges(onRefresh: () => void): () => void {
  if (isSupabaseConfigured && supabase) {
    const client = supabase;
    const channel = client
      .channel('suraulive-kl-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'status_updates' },
        () => onRefresh()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'suraus' },
        () => onRefresh()
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === STORAGE_KEY) onRefresh();
  };
  window.addEventListener('storage', onStorage);

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    bc = new BroadcastChannel(CHANNEL_NAME);
    bc.onmessage = () => onRefresh();
  }

  return () => {
    window.removeEventListener('storage', onStorage);
    bc?.close();
  };
}
