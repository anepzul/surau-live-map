import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { getCooldownRemainingSeconds } from '../lib/dataService';
import type {
  CrowdLevel,
  NewStatusPayload,
  Surau,
  TelekungStatus,
  WuduQueue,
} from '../types/surau';

interface UpdateStatusModalProps {
  surau: Surau;
  onClose: () => void;
  onSubmit: (payload: NewStatusPayload) => Promise<void>;
}

const CROWD_OPTIONS: Array<{
  value: CrowdLevel;
  label: string;
  desc: string;
  activeClass: string;
}> = [
  {
    value: 'quiet',
    label: 'Quiet',
    desc: 'Plenty of prayer space',
    activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-900',
  },
  {
    value: 'moderate',
    label: 'Moderate',
    desc: 'Steady flow, space open',
    activeClass: 'border-amber-600 bg-amber-50 text-amber-900',
  },
  {
    value: 'packed',
    label: 'Packed',
    desc: 'Full / waiting for mats',
    activeClass: 'border-red-600 bg-red-50 text-red-900',
  },
];

const WUDU_OPTIONS: Array<{ value: WuduQueue; label: string }> = [
  { value: 'clear', label: 'No queue' },
  { value: 'short', label: 'Short wait' },
  { value: 'long', label: 'Long queue' },
];

const TELEKUNG_OPTIONS: Array<{ value: TelekungStatus; label: string }> = [
  { value: 'available', label: 'Clean & available' },
  { value: 'low', label: 'Running low' },
  { value: 'bring_own', label: 'Bring your own' },
];

export function UpdateStatusModal({
  surau,
  onClose,
  onSubmit,
}: UpdateStatusModalProps) {
  const [crowdLevel, setCrowdLevel] = useState<CrowdLevel>('quiet');
  const [wuduQueue, setWuduQueue] = useState<WuduQueue>('clear');
  const [telekungStatus, setTelekungStatus] =
    useState<TelekungStatus>('available');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldownSecs, setCooldownSecs] = useState(() =>
    getCooldownRemainingSeconds(surau.id)
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (cooldownSecs <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSecs(getCooldownRemainingSeconds(surau.id));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSecs, surau.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownSecs > 0) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        surauId: surau.id,
        crowdLevel,
        wuduQueue,
        telekungStatus,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save update. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-stone-950/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-status-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between border-b border-stone-200 px-5 py-4">
          <div>
            <h2
              id="update-status-title"
              className="font-display text-lg font-bold text-stone-900"
            >
              Update Live Status
            </h2>
            <p className="mt-0.5 text-xs font-medium text-stone-500">
              {surau.name} · {surau.area}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close update modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 transition hover:bg-sand-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {cooldownSecs > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              You recently updated this surau. You can report again in{' '}
              {cooldownSecs}s.
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          {/* Crowd Level */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wide text-stone-600">
              1. Crowd Right Now
            </legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {CROWD_OPTIONS.map((opt) => {
                const selected = crowdLevel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCrowdLevel(opt.value)}
                    aria-pressed={selected}
                    className={`min-h-[64px] rounded-xl border-2 p-2.5 text-left transition ${
                      selected
                        ? opt.activeClass
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-sand-50'
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.label}</div>
                    <div className="mt-0.5 text-[11px] leading-tight opacity-80">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Wudu Queue */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wide text-stone-600">
              2. Wudu Queue
            </legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {WUDU_OPTIONS.map((opt) => {
                const selected = wuduQueue === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setWuduQueue(opt.value)}
                    aria-pressed={selected}
                    className={`min-h-[44px] rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                      selected
                        ? 'border-courtyard-800 bg-courtyard-800 text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-sand-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Telekung */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wide text-stone-600">
              3. Telekung &amp; Sejadah
            </legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {TELEKUNG_OPTIONS.map((opt) => {
                const selected = telekungStatus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTelekungStatus(opt.value)}
                    aria-pressed={selected}
                    className={`min-h-[44px] rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                      selected
                        ? 'border-courtyard-800 bg-courtyard-800 text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-sand-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="status-note"
              className="block text-xs font-bold uppercase tracking-wide text-stone-600"
            >
              Optional 1-Line Tip
            </label>
            <input
              id="status-note"
              type="text"
              maxLength={140}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Women's AC cool, telekung rack just restocked"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-courtyard-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-sand-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || cooldownSecs > 0}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-courtyard-800 px-5 py-2 text-sm font-semibold text-white transition hover:bg-courtyard-900 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Publishing...' : 'Publish Live Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
