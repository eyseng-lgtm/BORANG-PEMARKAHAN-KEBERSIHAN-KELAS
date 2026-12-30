import { useState } from 'react';
import { SCHOOL_LOGO_URL, SCHOOL_NAME_MS } from '../types';

interface SchoolLogoProps {
  className?: string;
}

export function SchoolLogo({ className = 'h-12 w-12' }: SchoolLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} flex shrink-0 items-center justify-center rounded-2xl bg-navy-900 border border-gold-600/40 shadow-sm`}
        aria-label={SCHOOL_NAME_MS}
      >
        <svg viewBox="0 0 64 64" className="h-4/5 w-4/5" aria-hidden="true">
          <path
            d="M32 4 L56 14 L52 39 C50 49 41 56 32 60 C23 56 14 49 12 39 L8 14 Z"
            fill="#102542"
            stroke="#d97706"
            strokeWidth="3"
          />
          <text
            x="32"
            y="30"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="14"
            fontWeight="700"
            fontFamily="Noto Sans SC, sans-serif"
          >
            中华
          </text>
          <text
            x="32"
            y="45"
            textAnchor="middle"
            fill="#fde68a"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            CHB
          </text>
        </svg>
      </div>
    );
  }

  return (
    <img
      src={SCHOOL_LOGO_URL}
      alt={`Logo ${SCHOOL_NAME_MS}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} shrink-0 object-contain`}
    />
  );
}
