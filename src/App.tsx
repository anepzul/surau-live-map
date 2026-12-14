import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  List,
  Map as MapIcon,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { AddSurauModal } from './components/AddSurauModal';
import { ShareQrModal } from './components/ShareQrModal';
import {
  EmptySurauPinHint,
  SurauDetailPanel,
} from './components/SurauDetailPanel';
import { SurauMap } from './components/SurauMap';
import { UpdateStatusModal } from './components/UpdateStatusModal';
import { KL_CENTER } from './data/klSuraus';
import {
  confirmStatusUpdate,
  createSurau,
  loadSuraus,
  resetLocalDemoData,
  submitStatusUpdate,
  subscribeToLiveChanges,
} from './lib/dataService';
import {
  fetchKlPrayerTimes,
  format12Hour,
  formatCountdown,
  getPrayerCountdown,
} from './lib/prayerTimes';
import {
  CATEGORY_LABELS,
  distanceKm,
  formatDistance,
  formatRelativeTime,
  getEffectiveStatus,
  STATUS_META,
} from './lib/statusHelpers';
import type {
  FilterKey,
  NewStatusPayload,
  NewSurauPayload,
  PrayerTimings,
  SortMode,
  Surau,
} from './types/surau';

const FILTER_OPTIONS: Array<{ key: FilterKey; label: string }> = [
  { key: 'quiet', label: 'Quiet Now' },
  { key: 'womens', label: "Women's Area" },
  { key: 'telekung', label: 'Telekung' },
  { key: 'wheelchair', label: 'Wheelchair' },
  { key: 'mall', label: 'Mall Surau' },
  { key: 'masjid', label: 'Masjid' },
];

export default function App() {
  const [suraus, setSuraus] = useState<Surau[]>([]);
  const [backendMode, setBackendMode] = useState<'supabase' | 'local'>('local');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedSurauId, setSelectedSurauId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState<FilterKey[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('distance');
  const [mobileTab, setMobileTab] = useState<'map' | 'list'>('map');

  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locatingUser, setLocatingUser] = useState(false);

  const [prayerTimings, setPrayerTimings] = useState<PrayerTimings | null>(null);
  const [, setClockTick] = useState(0);

  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [pickLocationMode, setPickLocationMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<[number, number] | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoadError(null);
      const { suraus: loaded, mode } = await loadSuraus();
      setSuraus(loaded);
      setBackendMode(mode);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load surau list.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
    const unsubscribe = subscribeToLiveChanges(() => {
      void fetchData();
    });
    return unsubscribe;
  }, [fetchData]);

  useEffect(() => {
    void fetchKlPrayerTimes().then(setPrayerTimings);
    const id = window.setInterval(() => setClockTick((t) => t + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  const refCoords = userLocation ?? KL_CENTER;

  const filteredSuraus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = suraus.filter((s) => {
      if (q) {
        const haystack =
          `${s.name} ${s.area} ${s.address} ${s.wayfindingNote}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      for (const f of activeFilters) {
        if (f === 'quiet' && getEffectiveStatus(s.latestUpdate) !== 'quiet') {
          return false;
        }
        if (f === 'womens' && !s.hasWomensArea) return false;
        if (f === 'telekung' && !s.hasTelekung) return false;
        if (f === 'wheelchair' && !s.hasWheelchair) return false;
        if (f === 'mall' && s.category !== 'mall') return false;
        if (f === 'masjid' && s.category !== 'masjid') return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'quietest') {
        const rankDiff =
          STATUS_META[getEffectiveStatus(a.latestUpdate)].rank -
          STATUS_META[getEffectiveStatus(b.latestUpdate)].rank;
        if (rankDiff !== 0) return rankDiff;
      }

      if (sortMode === 'recent') {
        const tsA = a.latestUpdate
          ? new Date(a.latestUpdate.createdAt).getTime()
          : 0;
        const tsB = b.latestUpdate
          ? new Date(b.latestUpdate.createdAt).getTime()
          : 0;
        if (tsA !== tsB) return tsB - tsA;
      }

      return (
        distanceKm(refCoords[0], refCoords[1], a.lat, a.lng) -
        distanceKm(refCoords[0], refCoords[1], b.lat, b.lng)
      );
    });
  }, [suraus, searchQuery, activeFilters, sortMode, refCoords]);

  const selectedSurau = useMemo(
    () => suraus.find((s) => s.id === selectedSurauId) ?? null,
    [suraus, selectedSurauId]
  );

  const nextKlPrayer = prayerTimings
    ? getPrayerCountdown(prayerTimings, 10)
    : null;

  const toggleFilter = (key: FilterKey) => {
    setActiveFilters((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      showToast('Location access is not supported in this browser.');
      return;
    }
    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setLocatingUser(false);
        showToast('Centered on your current location.');
      },
      () => {
        setLocatingUser(false);
        showToast('Location permission declined. Showing Kuala Lumpur.');
      },
      { timeout: 8000 }
    );
  };

  const handlePublishUpdate = async (payload: NewStatusPayload) => {
    await submitStatusUpdate(payload);
    await fetchData();
    showToast('Live status published to the KL map.');
  };

  const handleConfirmReport = async (surauId: string, updateId: string) => {
    setConfirmingId(updateId);
    try {
      await confirmStatusUpdate(surauId, updateId);
      await fetchData();
      showToast('Thanks for verifying this report.');
    } catch {
      showToast('Could not confirm report right now.');
    } finally {
      setConfirmingId(null);
    }
  };

  const handleAddSurau = async (payload: NewSurauPayload) => {
    const created = await createSurau(payload);
    await fetchData();
    setSelectedSurauId(created.id);
    setPickedCoords(null);
    setPickLocationMode(false);
    setMobileTab('map');
    showToast(`Added ${created.name} to the KL map.`);
  };

  const handlePickCoordsOnMap = useCallback((coords: [number, number]) => {
    setPickedCoords(coords);
    setPickLocationMode(false);
    setAddModalOpen(true);
  }, []);

  const handleResetDemo = () => {
    const fresh = resetLocalDemoData();
    setSuraus(fresh);
    setSelectedSurauId(null);
    showToast('Reset Kuala Lumpur demo data.');
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-sand-50 text-stone-900">
      {/* Top App Bar */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-courtyard-800 font-display text-lg font-bold text-sand-50"
            aria-hidden="true"
          >
            S
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-lg font-bold leading-none text-stone-900">
                SurauLive KL
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                  backendMode === 'supabase'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-sand-100 text-stone-700'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    backendMode === 'supabase'
                      ? 'bg-emerald-600'
                      : 'bg-courtyard-700'
                  }`}
                />
                {backendMode === 'supabase' ? 'Realtime' : 'Local Live'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-stone-500">
              Kuala Lumpur · Live crowd, wayfinding &amp; Iqamah
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {nextKlPrayer && (
            <div className="hidden items-center gap-2 rounded-lg border border-stone-200 bg-sand-50 px-3 py-1.5 text-xs md:flex">
              <Clock
                className="h-3.5 w-3.5 text-courtyard-700"
                aria-hidden="true"
              />
              <span className="font-semibold text-stone-900">
                KL {nextKlPrayer.prayerName}{' '}
                {format12Hour(nextKlPrayer.adhanTime)}
              </span>
              <span className="text-stone-500">
                ({formatCountdown(nextKlPrayer.minsUntilAdhan)})
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            aria-label="Open live demo QR code"
            title="Show Stage QR Code"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-sand-100"
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Stage QR</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPickLocationMode(false);
              setAddModalOpen(true);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-courtyard-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-courtyard-900"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Surau</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar (Desktop always visible; Mobile visible when mobileTab === 'list' or detail selected) */}
        <aside
          aria-label="Surau search, filters, and details"
          className={`z-10 flex w-full flex-col border-r border-stone-200 bg-white lg:w-[400px] lg:shrink-0 ${
            mobileTab === 'list' || selectedSurau ? 'flex' : 'hidden lg:flex'
          } ${
            selectedSurau
              ? 'fixed inset-x-0 bottom-0 top-[60px] lg:static lg:inset-auto'
              : ''
          }`}
        >
          {selectedSurau ? (
            <SurauDetailPanel
              surau={selectedSurau}
              distanceFromRefKm={distanceKm(
                refCoords[0],
                refCoords[1],
                selectedSurau.lat,
                selectedSurau.lng
              )}
              prayerTimings={prayerTimings}
              onClose={() => setSelectedSurauId(null)}
              onOpenUpdateModal={() => setUpdateModalOpen(true)}
              onConfirmReport={handleConfirmReport}
              confirmingId={confirmingId}
            />
          ) : (
            <div className="flex h-full flex-col">
              {/* Search & Filters */}
              <div className="space-y-3 border-b border-stone-200 bg-white p-3.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search KLCC, Pavilion, TRX, MRT..."
                    aria-label="Search Kuala Lumpur suraus and mosques"
                    className="min-h-[44px] w-full rounded-lg border border-stone-300 bg-sand-50 pl-9 pr-9 text-sm text-stone-900 placeholder:text-stone-400 focus:border-courtyard-700 focus:bg-white focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-stone-500 hover:bg-stone-200"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Filter chips */}
                <div
                  className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5"
                  role="group"
                  aria-label="Filter suraus"
                >
                  {FILTER_OPTIONS.map((opt) => {
                    const active = activeFilters.includes(opt.key);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => toggleFilter(opt.key)}
                        aria-pressed={active}
                        className={`min-h-[36px] shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-courtyard-800 bg-courtyard-800 text-white'
                            : 'border-stone-200 bg-white text-stone-700 hover:bg-sand-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Result count & sort */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-stone-600">
                    {filteredSuraus.length} of {suraus.length} KL spots
                  </span>
                  <div className="flex items-center gap-2">
                    <label htmlFor="sort-select" className="text-stone-500">
                      Sort:
                    </label>
                    <select
                      id="sort-select"
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      className="min-h-[32px] rounded-md border border-stone-200 bg-sand-50 px-2 py-1 text-xs font-semibold text-stone-800"
                    >
                      <option value="distance">
                        {userLocation ? 'Nearest to me' : 'Nearest to KLCC'}
                      </option>
                      <option value="quietest">Quietest first</option>
                      <option value="recent">Recently updated</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* List body with loading, error, empty, and populated states */}
              <div className="flex-1 overflow-y-auto p-3">
                {loading ? (
                  <div className="space-y-3" aria-live="polite">
                    <p className="text-xs font-medium text-stone-500">
                      Loading Kuala Lumpur suraus...
                    </p>
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="h-24 animate-pulse rounded-xl border border-stone-200 bg-sand-100"
                      />
                    ))}
                  </div>
                ) : loadError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                    <div className="flex items-center gap-2 font-semibold">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      Could not load surau data
                    </div>
                    <p className="mt-1 text-xs text-red-800">{loadError}</p>
                    <button
                      type="button"
                      onClick={() => void fetchData()}
                      className="mt-3 min-h-[38px] rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      Retry
                    </button>
                  </div>
                ) : filteredSuraus.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-stone-300 bg-sand-50 p-5 text-center">
                    <p className="text-sm font-semibold text-stone-800">
                      No suraus match these filters
                    </p>
                    <p className="mt-1 text-xs text-stone-500">
                      Try clearing a filter or searching another KL area.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveFilters([]);
                      }}
                      className="mt-3 min-h-[40px] rounded-lg bg-courtyard-800 px-4 py-2 text-xs font-semibold text-white hover:bg-courtyard-900"
                    >
                      Clear all filters
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {filteredSuraus.map((surau) => {
                      const status = getEffectiveStatus(surau.latestUpdate);
                      const meta = STATUS_META[status];
                      const km = distanceKm(
                        refCoords[0],
                        refCoords[1],
                        surau.lat,
                        surau.lng
                      );

                      return (
                        <li key={surau.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSurauId(surau.id);
                              setMobileTab('map');
                            }}
                            className="w-full rounded-xl border border-stone-200 bg-white p-3.5 text-left transition hover:border-courtyard-700/50 hover:bg-sand-50"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-stone-900">
                                  {surau.name}
                                </h2>
                                <p className="mt-0.5 text-xs text-stone-500">
                                  {CATEGORY_LABELS[surau.category]} · {surau.area}{' '}
                                  · {formatDistance(km)}
                                </p>
                              </div>
                              <span
                                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeBg} ${meta.badgeText}`}
                              >
                                <span
                                  className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                                />
                                {meta.shortLabel}
                              </span>
                            </div>

                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone-700">
                              {surau.wayfindingNote}
                            </p>

                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                              <div className="flex flex-wrap gap-1.5">
                                {surau.hasWomensArea && (
                                  <span className="rounded bg-sand-100 px-1.5 py-0.5 font-medium text-stone-700">
                                    Women&apos;s
                                  </span>
                                )}
                                {surau.hasTelekung && (
                                  <span className="rounded bg-sand-100 px-1.5 py-0.5 font-medium text-stone-700">
                                    Telekung
                                  </span>
                                )}
                                {surau.hasWheelchair && (
                                  <span className="rounded bg-sand-100 px-1.5 py-0.5 font-medium text-stone-700">
                                    Wheelchair
                                  </span>
                                )}
                              </div>
                              <span>
                                {surau.latestUpdate
                                  ? formatRelativeTime(
                                      surau.latestUpdate.createdAt
                                    )
                                  : 'No reports yet'}
                              </span>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Footer hint / Demo Reset */}
              <div className="flex items-center justify-between border-t border-stone-200 bg-sand-50 px-3.5 py-2.5">
                <EmptySurauPinHint />
                {backendMode === 'local' && (
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    title="Reset demo reports"
                    className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-stone-600 hover:bg-stone-200 hover:text-stone-900"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Reset
                  </button>
                )}
              </div>
            </div>
          )}
        </aside>

        {/* Map Canvas */}
        <section
          aria-label="Kuala Lumpur surau map"
          className={`relative flex-1 ${
            mobileTab === 'list' && !selectedSurau ? 'hidden lg:block' : 'block'
          }`}
        >
          <SurauMap
            suraus={filteredSuraus}
            selectedSurauId={selectedSurauId}
            onSelectSurau={(id) => setSelectedSurauId(id)}
            userLocation={userLocation}
            onLocateUser={handleLocateUser}
            locatingUser={locatingUser}
            pickLocationMode={pickLocationMode}
            pickedCoords={pickedCoords}
            onPickCoords={handlePickCoordsOnMap}
          />

          {/* Mobile floating Map/List toggle */}
          {!selectedSurau && !pickLocationMode && (
            <div className="absolute bottom-5 left-1/2 z-[400] -translate-x-1/2 lg:hidden">
              <button
                type="button"
                onClick={() =>
                  setMobileTab((t) => (t === 'map' ? 'list' : 'map'))
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-courtyard-800 px-5 py-2.5 text-sm font-semibold text-white shadow-lg"
              >
                <List className="h-4 w-4" aria-hidden="true" />
                List ({filteredSuraus.length})
              </button>
            </div>
          )}
        </section>

        {/* Mobile back-to-map floating button when in list view */}
        {mobileTab === 'list' && !selectedSurau && (
          <div className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileTab('map')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-courtyard-800 px-5 py-2.5 text-sm font-semibold text-white shadow-lg"
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              View Map
            </button>
          </div>
        )}
      </main>

      {/* Live Update Modal */}
      {updateModalOpen && selectedSurau && (
        <UpdateStatusModal
          surau={selectedSurau}
          onClose={() => setUpdateModalOpen(false)}
          onSubmit={handlePublishUpdate}
        />
      )}

      {/* Add Surau Modal */}
      {addModalOpen && (
        <AddSurauModal
          pickedCoords={pickedCoords}
          onRequestPickOnMap={() => {
            setAddModalOpen(false);
            setSelectedSurauId(null);
            setMobileTab('map');
            setPickLocationMode(true);
          }}
          onClose={() => {
            setAddModalOpen(false);
            setPickLocationMode(false);
          }}
          onSubmit={handleAddSurau}
        />
      )}

      {/* Stage QR Modal */}
      {qrModalOpen && (
        <ShareQrModal
          mode={backendMode}
          onClose={() => setQrModalOpen(false)}
        />
      )}

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[1100] rounded-lg bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
