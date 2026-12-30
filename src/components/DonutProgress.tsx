import type { MasteryCounts } from '../types';
import { MASTERY_COLORS } from '../types';

interface DonutProgressProps {
  counts: MasteryCounts;
  centerLabel: string | number;
  size?: number;
  strokeWidth?: number;
}

export function DonutProgress({
  counts,
  centerLabel,
  size = 112,
  strokeWidth = 14,
}: DonutProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = counts.total || 1;

  const segments = [
    { key: 'mastered', value: counts.mastered, color: MASTERY_COLORS.mastered },
    { key: 'almost', value: counts.almost, color: MASTERY_COLORS.almost },
    { key: 'vague', value: counts.vague, color: MASTERY_COLORS.vague },
    { key: 'weak', value: counts.weak, color: MASTERY_COLORS.weak },
  ].filter((s) => s.value > 0);

  let cumulativeOffset = 0;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Lesson ${centerLabel}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {/* Background unlearned ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={MASTERY_COLORS.unlearned}
          strokeWidth={strokeWidth}
        />
        {counts.total > 0 &&
          segments.map((seg) => {
            const length = (seg.value / total) * circumference;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += length;
            return (
              <circle
                key={seg.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${length} ${circumference}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
      </svg>
      <span
        className={`absolute font-extrabold text-slate-800 tabular-nums leading-none ${
          size <= 52 ? 'text-base' : size <= 72 ? 'text-xl' : 'text-3xl'
        }`}
      >
        {centerLabel}
      </span>
    </div>
  );
}
