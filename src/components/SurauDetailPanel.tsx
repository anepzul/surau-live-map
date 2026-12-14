import {
  Accessibility,
  Check,
  Clock,
  Compass,
  Droplets,
  MapPin,
  Navigation,
  RefreshCw,
  Shirt,
  ThumbsUp,
  Users,
  Wind,
  X,
} from 'lucide-react';
import {
  format12Hour,
  formatCountdown,
  getPrayerCountdown,
} from '../lib/prayerTimes';
import {
  CATEGORY_LABELS,
  formatDistance,
  formatRelativeTime,
  getEffectiveStatus,
  STATUS_META,
  TELEKUNG_LABELS,
  WUDU_LABELS,
} from '../lib/statusHelpers';
import { hasConfirmedUpdate } from '../lib/dataService';
import type { PrayerTimings, Surau } from '../types/surau';

interface SurauDetailPanelProps {
  surau: Surau;
  distanceFromRefKm: number | null;
  prayerTimings: PrayerTimings | null;
  onClose: () => void;
  onOpenUpdateModal: () => void;
  onConfirmReport: (surauId: string, updateId: string) => void;
  confirmingId: string | null;
}

export function SurauDetailPanel({
  surau,
  distanceFromRefKm,
  prayerTimings,
  onClose,
  onOpenUpdateModal,
  onConfirmReport,
  confirmingId,
}: SurauDetailPanelProps) {
  const status = getEffectiveStatus(surau.latestUpdate);
  const meta = STATUS_META[status];
  const latest = surau.latestUpdate;
  const alreadyConfirmed = latest ? hasConfirmedUpdate(latest.id) : false;

  const countdown = prayerTimings
    ? getPrayerCountdown(prayerTimings, surau.iqamahOffsetMins)
    : null;

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${surau.lat},${surau.lng}`;

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-4 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-sand-100 px-2 py-0.5 text-xs font-semibold text-stone-700">
              {CATEGORY_LABELS[surau.category]}
            </span>
            <span className="text-xs font-medium text-stone-500">
              {surau.area}
              {distanceFromRefKm !== null
                ? ` · ${formatDistance(distanceFromRefKm)}`
                : ''}
            </span>
          </div>
          <h2 className="mt-1.5 font-display text-xl font-bold leading-snug text-stone-900">
            {surau.name}
          </h2>
          <p className="mt-0.5 text-xs text-stone-500">{surau.address}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close surau details"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition hover:bg-sand-100 hover:text-stone-900"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {/* Live status block */}
        <section aria-label="Live crowd status">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-sm font-semibold ${meta.badgeBg} ${meta.badgeText}`}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
              {meta.label}
            </span>
            <span className="text-xs font-medium text-stone-500">
              {latest
                ? status === 'stale'
                  ? `Last report ${formatRelativeTime(latest.createdAt)} (expired)`
                  : `Updated ${formatRelativeTime(latest.createdAt)}`
                : 'No reports yet today'}
            </span>
          </div>

          {latest && status !== 'stale' ? (
            <div className="mt-3 space-y-3 rounded-xl border border-stone-200 bg-sand-50 p-3.5">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-start gap-2">
                  <Droplets
                    className="mt-0.5 h-4 w-4 shrink-0 text-courtyard-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium text-stone-500">Wudu Queue</p>
                    <p className="font-semibold text-stone-900">
                      {WUDU_LABELS[latest.wuduQueue]}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Shirt
                    className="mt-0.5 h-4 w-4 shrink-0 text-courtyard-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium text-stone-500">Telekung</p>
                    <p className="font-semibold text-stone-900">
                      {TELEKUNG_LABELS[latest.telekungStatus]}
                    </p>
                  </div>
                </div>
              </div>

              {latest.note && (
                <p className="border-t border-stone-200/80 pt-2.5 text-sm leading-relaxed text-stone-800">
                  “{latest.note}”
                </p>
              )}

              <div className="flex items-center justify-between border-t border-stone-200/80 pt-2.5">
                <span className="text-xs text-stone-500">
                  {latest.confirmations > 0
                    ? `${latest.confirmations} ${
                        latest.confirmations === 1 ? 'person' : 'people'
                      } confirmed this`
                    : 'Is this still accurate?'}
                </span>
                <button
                  type="button"
                  disabled={alreadyConfirmed || confirmingId === latest.id}
                  onClick={() => onConfirmReport(surau.id, latest.id)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-800 transition hover:bg-sand-100 disabled:border-emerald-200 disabled:bg-emerald-50 disabled:text-emerald-800"
                >
                  {alreadyConfirmed ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Confirmed
                    </>
                  ) : (
                    <>
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      Confirm accurate
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-3 rounded-xl border border-dashed border-stone-300 bg-sand-50 p-3.5 text-sm text-stone-600">
              Reports expire after 3 hours so old rush alerts never mislead you.
              At this surau right now? Tap <strong>Update Status</strong> below.
            </div>
          )}
        </section>

        {/* Indoor Wayfinding — the core feature Google Maps misses */}
        <section
          aria-label="Exact indoor wayfinding"
          className="rounded-xl border border-courtyard-700/20 bg-courtyard-700/[0.05] p-3.5"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-courtyard-800">
            <Compass className="h-4 w-4" aria-hidden="true" />
            Exact Wayfinding
          </div>
          <p className="mt-1.5 text-sm font-medium leading-relaxed text-stone-900">
            {surau.wayfindingNote}
          </p>
        </section>

        {/* Prayer & Iqamah Countdown */}
        {countdown && (
          <section
            aria-label="Next prayer and Iqamah estimate"
            className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3.5"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-courtyard-800 text-white">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-stone-500">
                  {countdown.phase === 'between_adhan_and_iqamah'
                    ? `${countdown.prayerName} Adhan called`
                    : `Next: ${countdown.prayerName} (${format12Hour(
                        countdown.adhanTime
                      )})`}
                </p>
                <p className="text-sm font-bold text-stone-900">
                  Est. Iqamah in {formatCountdown(countdown.minsUntilIqamah)}
                </p>
              </div>
            </div>
            <span className="text-right text-xs font-medium text-stone-500">
              +{surau.iqamahOffsetMins}m offset
            </span>
          </section>
        )}

        {/* Facilities checklist */}
        <section aria-label="Facilities">
          <h3 className="text-xs font-bold uppercase tracking-wide text-stone-500">
            Facilities
          </h3>
          <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs font-medium">
            <FacilityRow
              icon={<Users className="h-4 w-4" aria-hidden="true" />}
              label="Women's Area"
              available={surau.hasWomensArea}
            />
            <FacilityRow
              icon={<Shirt className="h-4 w-4" aria-hidden="true" />}
              label="Telekung Rack"
              available={surau.hasTelekung}
            />
            <FacilityRow
              icon={<Accessibility className="h-4 w-4" aria-hidden="true" />}
              label="Wheelchair Access"
              available={surau.hasWheelchair}
            />
            <FacilityRow
              icon={<Wind className="h-4 w-4" aria-hidden="true" />}
              label="Air-Conditioned"
              available={surau.hasAc}
            />
          </div>
        </section>

        {/* Recent Updates History */}
        {surau.recentUpdates.length > 1 && (
          <section aria-label="Recent community reports">
            <h3 className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Earlier Reports
            </h3>
            <ul className="mt-2 space-y-2">
              {surau.recentUpdates.slice(1, 4).map((upd) => {
                const m = STATUS_META[upd.crowdLevel];
                return (
                  <li
                    key={upd.id}
                    className="rounded-lg border border-stone-200 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-semibold ${m.badgeText}`}>
                        {m.shortLabel} · {WUDU_LABELS[upd.wuduQueue]}
                      </span>
                      <span className="text-stone-500">
                        {formatRelativeTime(upd.createdAt)}
                      </span>
                    </div>
                    {upd.note && (
                      <p className="mt-1 text-stone-700">{upd.note}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      {/* Sticky Action Footer */}
      <div className="grid grid-cols-2 gap-2.5 border-t border-stone-200 bg-white p-3.5">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-sand-100"
        >
          <Navigation className="h-4 w-4" aria-hidden="true" />
          Directions
        </a>
        <button
          type="button"
          onClick={onOpenUpdateModal}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-courtyard-800 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-courtyard-900"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Update Status
        </button>
      </div>
    </div>
  );
}

function FacilityRow({
  icon,
  label,
  available,
}: {
  icon: React.ReactNode;
  label: string;
  available: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 ${
        available
          ? 'border-stone-200 bg-white text-stone-800'
          : 'border-stone-200/60 bg-stone-50 text-stone-400 line-through'
      }`}
    >
      <span className={available ? 'text-courtyard-700' : 'text-stone-400'}>
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </div>
  );
}

export function EmptySurauPinHint() {
  return (
    <div className="flex items-center gap-2 text-xs text-stone-500">
      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
      Tap any pin on the map to inspect wayfinding and live reports.
    </div>
  );
}
