import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, RotateCcw } from 'lucide-react';
import { KL_CENTER } from '../data/klSuraus';
import { getEffectiveStatus, STATUS_META } from '../lib/statusHelpers';
import type { EffectiveStatus, Surau } from '../types/surau';

interface SurauMapProps {
  suraus: Surau[];
  selectedSurauId: string | null;
  onSelectSurau: (surauId: string) => void;
  userLocation: [number, number] | null;
  onLocateUser: () => void;
  locatingUser: boolean;
  pickLocationMode: boolean;
  pickedCoords: [number, number] | null;
  onPickCoords: (coords: [number, number]) => void;
}

const PIN_LETTER: Record<EffectiveStatus, string> = {
  quiet: 'Q',
  moderate: 'M',
  packed: 'P',
  stale: '?',
};

export function SurauMap({
  suraus,
  selectedSurauId,
  onSelectSurau,
  userLocation,
  onLocateUser,
  locatingUser,
  pickLocationMode,
  pickedCoords,
  onPickCoords,
}: SurauMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const pickedMarkerRef = useRef<L.Marker | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: KL_CENTER,
      zoom: 13,
      zoomControl: false,
    });

    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
        maxZoom: 19,
      }
    ).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Handle pick-location click listener
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const container = map.getContainer();
    container.style.cursor = pickLocationMode ? 'crosshair' : '';

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (!pickLocationMode) return;
      onPickCoords([
        Number(e.latlng.lat.toFixed(5)),
        Number(e.latlng.lng.toFixed(5)),
      ]);
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
      container.style.cursor = '';
    };
  }, [pickLocationMode, onPickCoords]);

  // Render picked pin when adding a new surau
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickedMarkerRef.current) {
      pickedMarkerRef.current.remove();
      pickedMarkerRef.current = null;
    }

    if (pickLocationMode && pickedCoords) {
      const icon = L.divIcon({
        className: 'surau-pin-wrapper',
        html: `<div class="surau-pin surau-pin--selected" style="background:#0F5C48">+</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      pickedMarkerRef.current = L.marker(pickedCoords, { icon }).addTo(map);
    }
  }, [pickLocationMode, pickedCoords]);

  // Render surau pins
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    suraus.forEach((surau) => {
      const status = getEffectiveStatus(surau.latestUpdate);
      const meta = STATUS_META[status];
      const isSelected = surau.id === selectedSurauId;

      const icon = L.divIcon({
        className: 'surau-pin-wrapper',
        html: `<div class="surau-pin ${
          isSelected ? 'surau-pin--selected' : ''
        }" style="background:${meta.pinHex}" title="${surau.name} (${
          meta.shortLabel
        })">${PIN_LETTER[status]}</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      const marker = L.marker([surau.lat, surau.lng], {
        icon,
        zIndexOffset: isSelected ? 500 : 0,
      });

      marker.bindTooltip(`${surau.name} · ${meta.shortLabel}`, {
        direction: 'top',
        offset: [0, -18],
      });

      marker.on('click', () => {
        if (!pickLocationMode) {
          onSelectSurau(surau.id);
        }
      });

      marker.addTo(layer);
    });
  }, [suraus, selectedSurauId, onSelectSurau, pickLocationMode]);

  // Pan smoothly to selected surau
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedSurauId) return;
    const target = suraus.find((s) => s.id === selectedSurauId);
    if (!target) return;
    map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 15), {
      duration: 0.45,
    });
  }, [selectedSurauId, suraus]);

  // Render user location blue dot
  useEffect(() => {
    const layer = userLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (userLocation) {
      L.circleMarker(userLocation, {
        radius: 8,
        color: '#ffffff',
        weight: 3,
        fillColor: '#2563EB',
        fillOpacity: 1,
      })
        .bindTooltip('Your location')
        .addTo(layer);
      map.flyTo(userLocation, 14, { duration: 0.5 });
    }
  }, [userLocation]);

  const handleRecenterKL = () => {
    mapRef.current?.flyTo(KL_CENTER, 13, { duration: 0.45 });
  };

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interactive Kuala Lumpur surau and masjid status map"
      />

      {pickLocationMode && (
        <div className="pointer-events-none absolute left-1/2 top-4 z-[400] -translate-x-1/2 rounded-lg border border-courtyard-700 bg-courtyard-800 px-4 py-2 text-center text-sm font-medium text-white shadow-md">
          Tap anywhere on the Kuala Lumpur map to place the new surau pin
        </div>
      )}

      {/* Map utility controls */}
      <div className="absolute right-3 top-3 z-[400] flex flex-col gap-2">
        <button
          type="button"
          onClick={onLocateUser}
          disabled={locatingUser}
          aria-label="Center map on my location"
          title="Use my location"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-800 shadow-sm transition hover:bg-sand-100 disabled:opacity-60"
        >
          <Crosshair
            className={`h-5 w-5 ${locatingUser ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={handleRecenterKL}
          aria-label="Recenter map on Kuala Lumpur"
          title="Recenter on KL"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-800 shadow-sm transition hover:bg-sand-100"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Compact status legend */}
      <div className="absolute bottom-4 left-3 z-[400] hidden items-center gap-3 rounded-lg border border-stone-200 bg-white/95 px-3 py-2 text-xs font-medium text-stone-700 shadow-sm sm:flex">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
          Quiet (Q)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          Moderate (M)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
          Packed (P)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-stone-400" />
          &gt;3h / No report (?)
        </span>
      </div>
    </div>
  );
}
