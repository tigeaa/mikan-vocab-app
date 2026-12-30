interface MascotProps {
  variant?: 'calm' | 'happy' | 'love' | 'cheer';
  className?: string;
}

export function Mascot({ variant = 'calm', className = 'w-16 h-16' }: MascotProps) {
  return (
    <svg
      viewBox="0 0 120 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {variant === 'love' && (
        <path
          d="M28 28 C18 14, 2 24, 16 44 L36 62 L52 44 C64 26, 48 14, 38 28 Z"
          fill="#EF4444"
          transform="rotate(-14 32 40)"
        />
      )}
      {variant === 'love' && (
        <path
          d="M94 22 C90 16, 82 20, 88 28 L96 36 L104 28 C110 20, 102 16, 98 22 Z"
          fill="#EF4444"
        />
      )}
      {/* Mikan orange body */}
      <ellipse cx="60" cy="64" rx="46" ry="38" fill="#FF921C" stroke="#2D2D2D" strokeWidth="3.5" />
      {/* Subtle lower shading */}
      <path
        d="M22 72 C32 94, 88 94, 98 72 C88 86, 32 86, 22 72 Z"
        fill="#F07B0A"
        opacity="0.6"
      />
      {/* Stem / calyx */}
      <g transform="translate(60, 32)">
        <path d="M0 -8 L2 -2 L8 -4 L4 0 L8 4 L2 2 L0 8 L-2 2 L-8 4 L-4 0 L-8 -4 L-2 -2 Z" fill="#1F8A4C" />
      </g>
      {/* Rosy cheeks */}
      <ellipse cx="36" cy="70" rx="8" ry="4.5" fill="#EF4444" opacity="0.65" />
      <ellipse cx="84" cy="70" rx="8" ry="4.5" fill="#EF4444" opacity="0.65" />
      {/* Eyes & expression */}
      {variant === 'calm' && (
        <>
          <line x1="42" y1="64" x2="52" y2="64" stroke="#2D2D2D" strokeWidth="4" strokeLinecap="round" />
          <line x1="68" y1="64" x2="78" y2="64" stroke="#2D2D2D" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {variant === 'love' && (
        <>
          <path d="M40 62 Q47 68 54 62" stroke="#2D2D2D" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M66 62 Q73 68 80 62" stroke="#2D2D2D" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </>
      )}
      {(variant === 'happy' || variant === 'cheer') && (
        <>
          <circle cx="46" cy="60" r="4" fill="#2D2D2D" />
          <circle cx="74" cy="60" r="4" fill="#2D2D2D" />
          <path d="M51 70 Q60 79 69 70" stroke="#2D2D2D" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </>
      )}
      {variant === 'cheer' && (
        <>
          <path d="M18 46 L10 38" stroke="#FF7A00" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M102 46 L110 38" stroke="#FF7A00" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M60 14 L60 6" stroke="#FF7A00" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
