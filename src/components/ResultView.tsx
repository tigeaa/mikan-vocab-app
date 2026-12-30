import { useMemo } from 'react';
import { X } from 'lucide-react';
import type { SessionResult } from '../types';
import { MASTERY_COLORS } from '../types';
import { Mascot } from './Mascot';

interface ResultViewProps {
  result: SessionResult;
  onNextSet: () => void;
  onClose: () => void;
}

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => {
  const colors = ['#FF7A00', '#FFD166', '#00A843', '#61A5FF', '#FF6B9D', '#A3E635'];
  return {
    id: i,
    left: `${(i * 3.6 + 2) % 96}%`,
    color: colors[i % colors.length],
    delay: `${(i % 8) * 0.14}s`,
    duration: `${2.2 + (i % 5) * 0.35}s`,
    driftX: `${(i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 12)}px`,
    size: i % 3 === 0 ? 10 : 7,
  };
});

export function ResultView({ result, onNextSet, onClose }: ResultViewProps) {
  const progressPercent = useMemo(() => {
    const total = result.afterCounts.total || 1;
    return Math.round((result.afterCounts.mastered / total) * 100);
  }, [result.afterCounts]);

  const remainingGoal = Math.max(0, result.dailyGoal - result.todayStudiedAfter);
  const goalReached = result.todayStudiedAfter >= result.dailyGoal;

  const correctCount = result.records.filter((r) => r.outcome === 'correct').length;
  const cheerMessage = goalReached
    ? `すごい！今日の目標${result.dailyGoal}問を達成したよ！`
    : correctCount >= Math.ceil(result.records.length * 0.7)
      ? 'いい調子！この勢いで覚えよう！'
      : 'おつかれさま！繰り返すほど記憶が定着するよ！';

  const breakdownRows = [
    {
      key: 'mastered' as const,
      label: '完璧',
      color: MASTERY_COLORS.mastered,
      count: result.afterCounts.mastered,
      delta: result.afterCounts.mastered - result.beforeCounts.mastered,
    },
    {
      key: 'almost' as const,
      label: 'ほぼ覚えた',
      color: MASTERY_COLORS.almost,
      count: result.afterCounts.almost,
      delta: result.afterCounts.almost - result.beforeCounts.almost,
    },
    {
      key: 'vague' as const,
      label: 'うろ覚え',
      color: MASTERY_COLORS.vague,
      count: result.afterCounts.vague,
      delta: result.afterCounts.vague - result.beforeCounts.vague,
    },
    {
      key: 'weak' as const,
      label: '苦手',
      color: MASTERY_COLORS.weak,
      count: result.afterCounts.weak,
      delta: result.afterCounts.weak - result.beforeCounts.weak,
    },
  ];

  return (
    <div className="min-h-screen bg-white relative overflow-hidden flex flex-col">
      {/* Confetti overlay */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        {CONFETTI_PIECES.map((piece) => (
          <span
            key={piece.id}
            className="animate-confetti-fall absolute top-0 rounded-sm"
            style={
              {
                left: piece.left,
                width: piece.size,
                height: piece.size * 1.4,
                backgroundColor: piece.color,
                '--delay': piece.delay,
                '--duration': piece.duration,
                '--drift-x': piece.driftX,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Top Close Button */}
      <header className="relative z-10 h-14 px-4 flex items-center max-w-lg mx-auto w-full">
        <button
          type="button"
          onClick={onClose}
          aria-label="閉じる"
          className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-6 h-6" />
        </button>
      </header>

      <main className="relative z-10 flex-1 max-w-lg mx-auto w-full px-5 pb-10 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          {/* Chapter / Lesson title + progress */}
          <div className="text-center space-y-3 pt-2">
            <h1 className="text-xl font-extrabold text-slate-800">{result.lessonTitle}</h1>
            <div className="text-4xl font-black text-[#FF7A00] tabular-nums">
              {progressPercent} %
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FF7A00] transition-all duration-500"
                style={{ width: `${Math.max(4, progressPercent)}%` }}
              />
            </div>
            <p className="text-sm font-bold text-[#FF7A00]">
              {goalReached
                ? `今日の目標${result.dailyGoal}問を突破`
                : `今日の目標まであと ${remainingGoal} 問`}
            </p>
          </div>

          {/* Mastery breakdown & deltas */}
          <section className="bg-white/95 rounded-3xl border border-slate-100 shadow-sm divide-y divide-slate-100">
            {breakdownRows.map((row) => (
              <div key={row.key} className="flex items-center justify-between px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                  <span className="text-[15px] font-bold text-slate-700">{row.label}</span>
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="text-lg font-extrabold text-slate-800">{row.count}</span>
                  <span
                    className={`min-w-[40px] text-right text-sm font-bold ${
                      row.delta > 0
                        ? 'text-[#00A843]'
                        : row.delta < 0
                          ? 'text-slate-400'
                          : 'text-slate-300'
                    }`}
                  >
                    {row.delta > 0 ? `+${row.delta}` : row.delta < 0 ? `${row.delta}` : '±0'}
                  </span>
                </div>
              </div>
            ))}
          </section>

          {/* Character icon + encouraging speech bubble */}
          <div className="flex items-center gap-3.5 px-1">
            <div className="shrink-0">
              <Mascot variant="cheer" className="w-16 h-16" />
            </div>
            <div className="relative flex-1 bg-[#FFF5EC] rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 leading-relaxed">
              {cheerMessage}
              <span
                className="absolute -left-2 top-5 w-0 h-0 border-t-[7px] border-b-[7px] border-r-[9px] border-t-transparent border-b-transparent border-r-[#FFF5EC]"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={onNextSet}
            className="w-full py-4 rounded-2xl bg-[#FF7A00] text-white text-[17px] font-extrabold shadow-[0_4px_0_#E06A00] hover:bg-[#f27300] active:translate-y-0.5 transition-all cursor-pointer"
          >
            次の問題
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 text-sm font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
          >
            教材へ戻る
          </button>
        </div>
      </main>
    </div>
  );
}
