import type { CoverTheme } from '../types';
import { Mascot } from './Mascot';

const THEME_CLASSES: Record<CoverTheme, { bg: string; frame: string; headerGrad: string }> = {
  blue: {
    bg: 'bg-[#1D44B8]',
    frame: 'bg-[#FFF5EC]',
    headerGrad: 'from-[#1B3FA8] via-[#2B436E] to-[#7A532E]',
  },
  indigo: {
    bg: 'bg-[#433E8E]',
    frame: 'bg-[#FFF5EC]',
    headerGrad: 'from-[#3B3580] via-[#4A437A] to-[#7D4F38]',
  },
  rose: {
    bg: 'bg-[#D95C8A]',
    frame: 'bg-[#FFF5EC]',
    headerGrad: 'from-[#B84571] via-[#914965] to-[#734A3C]',
  },
  emerald: {
    bg: 'bg-[#15803D]',
    frame: 'bg-[#F0FDF4]',
    headerGrad: 'from-[#166534] via-[#275A44] to-[#6B5432]',
  },
  amber: {
    bg: 'bg-[#D97706]',
    frame: 'bg-[#FFFBEB]',
    headerGrad: 'from-[#B45309] via-[#8F5320] to-[#6E4728]',
  },
  slate: {
    bg: 'bg-[#334155]',
    frame: 'bg-[#F8FAFC]',
    headerGrad: 'from-[#1E293B] via-[#3B4252] to-[#6B4F35]',
  },
};

export function getBookHeaderGradient(theme: CoverTheme): string {
  return THEME_CLASSES[theme]?.headerGrad ?? THEME_CLASSES.blue.headerGrad;
}

interface BookCoverProps {
  title: string;
  theme: CoverTheme;
  progressPercent?: number;
  size?: 'sm' | 'md' | 'lg';
}

export function BookCover({ title, theme, progressPercent, size = 'md' }: BookCoverProps) {
  const palette = THEME_CLASSES[theme] ?? THEME_CLASSES.blue;
  const dims =
    size === 'sm'
      ? 'w-[76px] h-[106px] rounded-xl p-2'
      : size === 'lg'
        ? 'w-[96px] h-[132px] rounded-xl p-2.5'
        : 'w-[108px] h-[146px] rounded-xl p-2.5';

  const mascotVariant = theme === 'indigo' ? 'love' : theme === 'rose' ? 'happy' : 'calm';

  return (
    <div
      className={`relative overflow-hidden flex flex-col justify-between shrink-0 shadow-sm ${palette.bg} ${dims}`}
    >
      <div
        className={`text-white font-bold leading-tight tracking-tight text-left line-clamp-3 z-10 [text-wrap:balance] ${
          size === 'sm' ? 'text-[10.5px]' : 'text-[11.5px]'
        }`}
      >
        {title}
      </div>
      <div className="flex justify-center -mb-3 z-0">
        <Mascot
          variant={mascotVariant}
          className={size === 'sm' ? 'w-16 h-14' : 'w-24 h-20'}
        />
      </div>
      {typeof progressPercent === 'number' && (
        <span className="absolute left-1.5 bottom-1.5 bg-black/75 text-white text-[11px] font-bold px-1.5 py-0.5 rounded tabular-nums z-10">
          {progressPercent}%
        </span>
      )}
    </div>
  );
}
