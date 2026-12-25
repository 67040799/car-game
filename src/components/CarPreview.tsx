import { CAR_MAP } from '../game/cars';
import { CarId } from '../game/types';

interface CarPreviewProps {
  carId: CarId;
  className?: string;
}

export function CarPreview({ carId, className = 'w-14 h-14' }: CarPreviewProps) {
  const car = CAR_MAP[carId];
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="60" cy="87" rx="40" ry="8" fill="rgba(70, 50, 100, 0.16)" />

      {/* Tires */}
      <rect x="17" y="61" width="18" height="24" rx="8" fill="#4E4466" />
      <rect x="85" y="61" width="18" height="24" rx="8" fill="#4E4466" />

      {/* Body shadow */}
      <rect x="15" y="42" width="90" height="39" rx="19" fill={car.bodyDark} />
      {/* Body main */}
      <rect x="15" y="37" width="90" height="39" rx="19" fill={car.body} />

      {/* Cute ear-like side mirrors */}
      <circle cx="17" cy="36" r="8" fill={car.bodyDark} />
      <circle cx="17" cy="34" r="6.5" fill={car.bodyLight} />
      <circle cx="103" cy="36" r="8" fill={car.bodyDark} />
      <circle cx="103" cy="34" r="6.5" fill={car.bodyLight} />

      {/* Racing stripes */}
      <rect x="52" y="37" width="5.5" height="38" rx="2.5" fill={car.stripe} opacity="0.88" />
      <rect x="62.5" y="37" width="5.5" height="38" rx="2.5" fill={car.stripe} opacity="0.88" />

      {/* Roof dome */}
      <rect x="26" y="13" width="68" height="37" rx="17" fill={car.bodyDark} />
      <rect x="26" y="10" width="68" height="36" rx="17" fill={car.roof} />

      {/* Windshield face */}
      <rect x="33" y="17" width="54" height="27" rx="12" fill="#FFFFFF" />
      <rect x="38" y="20" width="22" height="5" rx="2.5" fill="#EBF8FF" />

      {/* Rosy cheeks */}
      <ellipse cx="42" cy="35" rx="5" ry="3" fill={car.cheek} opacity="0.55" />
      <ellipse cx="78" cy="35" rx="5" ry="3" fill={car.cheek} opacity="0.55" />

      {/* Big glossy eyes */}
      <ellipse cx="48" cy="30" rx="5" ry="5.6" fill="#45355C" />
      <circle cx="46.5" cy="28" r="2.1" fill="#FFFFFF" />
      <circle cx="49.8" cy="32" r="1" fill="#FFFFFF" />

      <ellipse cx="72" cy="30" rx="5" ry="5.6" fill="#45355C" />
      <circle cx="70.5" cy="28" r="2.1" fill="#FFFFFF" />
      <circle cx="73.8" cy="32" r="1" fill="#FFFFFF" />

      {/* Sweet smiling mouth */}
      <path d="M55 34.5 A5 5 0 0 0 65 34.5 Z" fill="#FF729E" />
      <path d="M55 34.5 A5 5 0 0 0 65 34.5" fill="none" stroke="#45355C" strokeWidth="2" strokeLinecap="round" />

      {/* Bumper & headlights/taillights */}
      <rect x="19" y="64" width="82" height="11" rx="5.5" fill={car.bodyLight} />
      <circle cx="31" cy="59" r="7.5" fill="#FFFFFF" />
      <circle cx="31" cy="59" r="5" fill="#FF85B3" />
      <circle cx="29" cy="57" r="1.8" fill="#FFFFFF" />

      <circle cx="89" cy="59" r="7.5" fill="#FFFFFF" />
      <circle cx="89" cy="59" r="5" fill="#FF85B3" />
      <circle cx="87" cy="57" r="1.8" fill="#FFFFFF" />

      {/* Center number circle */}
      <circle cx="60" cy="59" r="9" fill="#FFFFFF" />
      <text
        x="60"
        y="63.5"
        textAnchor="middle"
        fontFamily="Fredoka, sans-serif"
        fontWeight="700"
        fontSize="12"
        fill={car.accentHex}
      >
        {car.number}
      </text>
    </svg>
  );
}
