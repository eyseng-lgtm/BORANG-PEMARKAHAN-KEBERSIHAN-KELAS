import { useState } from 'react';
import {
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Sembunyikan jika aplikasi sudah dipasang dan dibuka dalam mod standalone
  if (isInstalled) {
    return null;
  }

  async function handleClick() {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-teal-700/20 bg-teal-50/90 px-4 py-2 text-xs sm:text-sm font-semibold text-teal-800 shadow-xs transition hover:bg-teal-100/80 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="h-4 w-4 text-teal-700" aria-hidden="true" />
        <span>Pasang App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="pwa-install-title"
                  className="font-display text-lg font-bold text-navy-900"
                >
                  Pasang Aplikasi di Telefon
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  Buka aplikasi terus dari skrin utama seperti app biasa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan pemasangan"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Apple iOS Guide */}
              <div
                className={`rounded-2xl border p-4 ${
                  isIOS
                    ? 'border-navy-700/30 bg-navy-50/70'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="text-xs font-bold uppercase tracking-wide text-navy-900">
                  Apple iPhone / iPad (Safari)
                </div>
                <ol className="mt-2.5 space-y-2 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">
                      1
                    </span>
                    <span className="inline-flex flex-wrap items-center gap-1">
                      Buka pautan ini dalam <strong>Safari</strong>, kemudian
                      tekan ikon <Share className="inline h-4 w-4 text-navy-900" />{' '}
                      <strong>Share</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">
                      2
                    </span>
                    <span className="inline-flex flex-wrap items-center gap-1">
                      Skrol ke bawah dan pilih{' '}
                      <PlusSquare className="inline h-4 w-4 text-navy-900" />{' '}
                      <strong>Add to Home Screen</strong>, lalu tekan{' '}
                      <strong>Add</strong>.
                    </span>
                  </li>
                </ol>
              </div>

              {/* Android Guide */}
              <div
                className={`rounded-2xl border p-4 ${
                  !isIOS
                    ? 'border-teal-600/30 bg-teal-50/60'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="text-xs font-bold uppercase tracking-wide text-teal-800">
                  Android (Google Chrome)
                </div>
                <ol className="mt-2.5 space-y-2 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[11px] font-bold text-white">
                      1
                    </span>
                    <span className="inline-flex flex-wrap items-center gap-1">
                      Buka pautan ini dalam <strong>Chrome</strong>, kemudian
                      tekan menu{' '}
                      <MoreVertical className="inline h-4 w-4 text-teal-800" />{' '}
                      (tiga titik) di bucu atas.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[11px] font-bold text-white">
                      2
                    </span>
                    <span>
                      Pilih <strong>Install app</strong> atau{' '}
                      <strong>Add to Home screen</strong>, lalu sahkan{' '}
                      <strong>Install</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-2xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800 cursor-pointer"
            >
              Faham
            </button>
          </div>
        </div>
      )}
    </>
  );
}
