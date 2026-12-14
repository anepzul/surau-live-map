import { useEffect, useState } from 'react';
import { AlertCircle, MapPin, Plus, X } from 'lucide-react';
import { KL_CENTER } from '../data/klSuraus';
import type { NewSurauPayload, SurauCategory } from '../types/surau';

interface AddSurauModalProps {
  pickedCoords: [number, number] | null;
  onRequestPickOnMap: () => void;
  onClose: () => void;
  onSubmit: (payload: NewSurauPayload) => Promise<void>;
}

export function AddSurauModal({
  pickedCoords,
  onRequestPickOnMap,
  onClose,
  onSubmit,
}: AddSurauModalProps) {
  const [name, setName] = useState('');
  const [area, setArea] = useState('Kuala Lumpur');
  const [category, setCategory] = useState<SurauCategory>('mall');
  const [address, setAddress] = useState('');
  const [wayfindingNote, setWayfindingNote] = useState('');
  const [lat, setLat] = useState(
    String(pickedCoords?.[0] ?? KL_CENTER[0])
  );
  const [lng, setLng] = useState(
    String(pickedCoords?.[1] ?? KL_CENTER[1])
  );
  const [hasWomensArea, setHasWomensArea] = useState(true);
  const [hasTelekung, setHasTelekung] = useState(true);
  const [hasWheelchair, setHasWheelchair] = useState(false);
  const [hasAc, setHasAc] = useState(true);
  const [iqamahOffsetMins, setIqamahOffsetMins] = useState(10);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pickedCoords) {
      setLat(String(pickedCoords[0]));
      setLng(String(pickedCoords[1]));
    }
  }, [pickedCoords]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);

    if (!name.trim() || !wayfindingNote.trim()) {
      setError('Please enter both the surau name and indoor wayfinding note.');
      return;
    }
    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
      setError('Please provide valid latitude and longitude coordinates.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        area: area.trim() || 'Kuala Lumpur',
        category,
        lat: parsedLat,
        lng: parsedLng,
        address: address.trim() || `${area.trim() || 'Kuala Lumpur'}, Malaysia`,
        wayfindingNote: wayfindingNote.trim(),
        hasWomensArea,
        hasTelekung,
        hasWheelchair,
        hasAc,
        iqamahOffsetMins,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to add surau. Try again.'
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
      aria-labelledby="add-surau-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
        <div className="sticky top-0 flex items-start justify-between border-b border-stone-200 bg-white px-5 py-4">
          <div>
            <h2
              id="add-surau-title"
              className="font-display text-lg font-bold text-stone-900"
            >
              Add a Kuala Lumpur Surau
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Help others find hidden mall, office, or transit suraus.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add surau modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 transition hover:bg-sand-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="surau-name"
                className="block text-xs font-semibold text-stone-700"
              >
                Surau / Masjid Name *
              </label>
              <input
                id="surau-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Surau Menara Ilham"
                className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400"
              />
            </div>

            <div>
              <label
                htmlFor="surau-area"
                className="block text-xs font-semibold text-stone-700"
              >
                KL Area / Neighbourhood *
              </label>
              <input
                id="surau-area"
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Ampang Park / KLCC"
                className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="surau-category"
                className="block text-xs font-semibold text-stone-700"
              >
                Type
              </label>
              <select
                id="surau-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SurauCategory)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              >
                <option value="mall">Mall Surau</option>
                <option value="masjid">Masjid</option>
                <option value="transit">Transit Hub (LRT/MRT)</option>
                <option value="office">Office / Tower</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="surau-iqamah"
                className="block text-xs font-semibold text-stone-700"
              >
                Iqamah Offset (mins)
              </label>
              <input
                id="surau-iqamah"
                type="number"
                min={5}
                max={30}
                value={iqamahOffsetMins}
                onChange={(e) =>
                  setIqamahOffsetMins(Math.max(5, Number(e.target.value) || 10))
                }
                className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="surau-wayfinding"
              className="block text-xs font-semibold text-stone-700"
            >
              Exact Floor / Wing Directions *
            </label>
            <textarea
              id="surau-wayfinding"
              required
              rows={2}
              value={wayfindingNote}
              onChange={(e) => setWayfindingNote(e.target.value)}
              placeholder="e.g. Level 2, East Wing behind escalator beside lift lobby B"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400"
            />
          </div>

          <div>
            <label
              htmlFor="surau-address"
              className="block text-xs font-semibold text-stone-700"
            >
              Street Address
            </label>
            <input
              id="surau-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Jalan Binjai, 50450 Kuala Lumpur"
              className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400"
            />
          </div>

          {/* Pin Location Picker */}
          <div className="rounded-xl border border-stone-200 bg-sand-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-stone-700">
                Map Coordinates
              </span>
              <button
                type="button"
                onClick={onRequestPickOnMap}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-courtyard-700 bg-white px-2.5 py-1 text-xs font-semibold text-courtyard-800 transition hover:bg-courtyard-700/10"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                Pick Pin on Map
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="surau-lat"
                  className="block text-[11px] font-medium text-stone-500"
                >
                  Latitude
                </label>
                <input
                  id="surau-lat"
                  type="text"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="mt-0.5 min-h-[38px] w-full rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs text-stone-900"
                />
              </div>
              <div>
                <label
                  htmlFor="surau-lng"
                  className="block text-[11px] font-medium text-stone-500"
                >
                  Longitude
                </label>
                <input
                  id="surau-lng"
                  type="text"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="mt-0.5 min-h-[38px] w-full rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs text-stone-900"
                />
              </div>
            </div>
          </div>

          {/* Facilities */}
          <fieldset>
            <legend className="text-xs font-semibold text-stone-700">
              Facilities Available
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <label className="flex min-h-[42px] items-center gap-2 rounded-lg border border-stone-200 px-3 py-2">
                <input
                  type="checkbox"
                  checked={hasWomensArea}
                  onChange={(e) => setHasWomensArea(e.target.checked)}
                  className="h-4 w-4 accent-courtyard-800"
                />
                <span>Women&apos;s Area</span>
              </label>
              <label className="flex min-h-[42px] items-center gap-2 rounded-lg border border-stone-200 px-3 py-2">
                <input
                  type="checkbox"
                  checked={hasTelekung}
                  onChange={(e) => setHasTelekung(e.target.checked)}
                  className="h-4 w-4 accent-courtyard-800"
                />
                <span>Telekung Rack</span>
              </label>
              <label className="flex min-h-[42px] items-center gap-2 rounded-lg border border-stone-200 px-3 py-2">
                <input
                  type="checkbox"
                  checked={hasWheelchair}
                  onChange={(e) => setHasWheelchair(e.target.checked)}
                  className="h-4 w-4 accent-courtyard-800"
                />
                <span>Wheelchair Access</span>
              </label>
              <label className="flex min-h-[42px] items-center gap-2 rounded-lg border border-stone-200 px-3 py-2">
                <input
                  type="checkbox"
                  checked={hasAc}
                  onChange={(e) => setHasAc(e.target.checked)}
                  className="h-4 w-4 accent-courtyard-800"
                />
                <span>Air-Conditioned</span>
              </label>
            </div>
          </fieldset>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-sand-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-courtyard-800 px-5 py-2 text-sm font-semibold text-white transition hover:bg-courtyard-900 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Adding...' : 'Add to KL Map'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
