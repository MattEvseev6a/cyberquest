export default function Mascot({ mood = 'idle', message, label = 'Робот Байт // Наставник' }) {
  const neonColor = '#00f0ff';

  return (
    <div className="mascot-banner">
      <div className="mascot-float" aria-label="Маскот Байт">
        <svg width="78" height="78" viewBox="0 0 80 80" fill="none">
          {/* Антенна */}
          <line x1="40" y1="18" x2="40" y2="8" stroke={neonColor} strokeWidth="2.5" />
          <circle cx="40" cy="6" r="3.5" fill={neonColor} />
          {/* Голова робота (без ушей, единый цвет) */}
          <rect x="14" y="18" width="52" height="46" rx="16" fill="#111827" stroke={neonColor} strokeWidth="2.5" />
          {/* Визор */}
          <rect x="21" y="29" width="38" height="16" rx="8" fill="#060b14" stroke={neonColor} strokeWidth="2" />
          {/* Глаза */}
          {mood === 'alert' ? (
            <>
              <path d="M29 34L35 40M35 34L29 40" stroke={neonColor} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M45 34L51 40M51 34L45 40" stroke={neonColor} strokeWidth="2.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="32" cy="37" r="3.5" fill={neonColor} />
              <circle cx="48" cy="37" r="3.5" fill={neonColor} />
            </>
          )}
          {/* Рот / индикатор */}
          <path
            d={mood === 'alert' ? 'M33 55Q40 50 47 55' : 'M32 52Q40 58 48 52'}
            stroke={neonColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>

      {message && (
        <div className="mascot-bubble">
          <span className="mascot-name">{label}</span>
          {message}
        </div>
      )}
    </div>
  );
}