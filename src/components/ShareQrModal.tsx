import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, X } from 'lucide-react';

interface ShareQrModalProps {
  mode: 'supabase' | 'local';
  onClose: () => void;
}

export function ShareQrModal({ mode, onClose }: ShareQrModalProps) {
  const [copied, setCopied] = useState(false);
  const shareUrl =
    typeof window !== 'undefined' ? window.location.href : 'https://localhost';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-stone-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-qr-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2
              id="share-qr-title"
              className="font-display text-lg font-bold text-stone-900"
            >
              Scan for Live Demo
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Open on another phone to test live surau updates.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 transition hover:bg-sand-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="my-5 flex justify-center rounded-xl border border-stone-200 bg-sand-50 p-5">
          <QRCodeSVG value={shareUrl} size={196} level="M" />
        </div>

        <p className="mb-3 rounded-lg bg-sand-100 px-3 py-2 text-xs text-stone-700">
          Sync status:{' '}
          <strong>
            {mode === 'supabase'
              ? 'Supabase Realtime (live across devices)'
              : 'Local Live Mode (syncs tabs on this browser; add Supabase keys in .env for cross-device sync)'}
          </strong>
        </p>

        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="App link"
            className="min-h-[42px] flex-1 truncate rounded-lg border border-stone-300 bg-sand-50 px-3 text-xs text-stone-700"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-courtyard-800 px-3.5 text-xs font-semibold text-white transition hover:bg-courtyard-900"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
