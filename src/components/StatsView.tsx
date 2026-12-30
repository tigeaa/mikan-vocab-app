import { useMemo } from 'react';
import { Check } from 'lucide-react';
import type { DailyLog, VocabWord } from '../types';
import { MASTERY_COLORS, MASTERY_LABELS } from '../types';
import {
  buildLast7DaysChart,
  computeMasteryCounts,
  computeStreakDays,
  formatStudyDuration,
  getDateKey,
} from '../utils/studyLogic';

interface StatsViewProps {
  words: VocabWord[];
  dailyLogs: DailyLog[];
  dailyGoal: number;
}

export function StatsView({ words, dailyLogs, dailyGoal }: StatsViewProps) {
  const chartDays = useMemo(() => buildLast7DaysChart(dailyLogs), [dailyLogs]);
  const streakDays = useMemo(() => computeStreakDays(dailyLogs), [dailyLogs]);
  const studiedDaysCount = useMemo(
    () => dailyLogs.filter((l) => l.wordsStudied > 0).length,
    [dailyLogs]
  );

  const todayKey = getDateKey();
  const todayLog = useMemo(
    () => dailyLogs.find((l) => l.dateKey === todayKey),
    [dailyLogs, todayKey]
  );
  const todayDuration = formatStudyDuration(todayLog?.studySeconds ?? 0);

  const totalLearnedWords = useMemo(
    () => words.filter((w) => w.mastery !== 'unlearned').length,
    [words]
  );

  const masteryCounts = useMemo(() => computeMasteryCounts(words), [words]);

  const maxBarValue = useMemo(() => {
    const dataMax = Math.max(...chartDays.map((d) => d.count), dailyGoal, 10);
    return Math.ceil((dataMax * 1.4) / 20) * 20;
  }, [chartDays, dailyGoal]);

  const goalLinePercent = Math.min(100, (dailyGoal / maxBarValue) * 100);

  const breakdownOrder: ('mastered' | 'almost' | 'vague' | 'weak' | 'unlearned')[] = [
    'mastered',
    'almost',
    'vague',
    'weak',
    'unlearned',
  ];

  return (
    <div className="min-h-screen bg-[#FFF6EE]">
      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-5 pb-24 space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-slate-800">学習データ</h1>
          <div className="text-sm font-bold text-[#FF7A00] tabular-nums">
            連続 {streakDays} 日
          </div>
        </header>

        {/* 7-Day Daily Bar Chart Card (Matches screenshot 1000004408!) */}
        <section className="bg-white rounded-3xl p-5 shadow-sm">
          {/* Date + Day + Checkmark Header Row */}
          <div className="grid grid-cols-7 gap-1 mb-5 pl-9">
            {chartDays.map((d) => {
              const metGoal = d.count >= dailyGoal;
              return (
                <div key={d.dateKey} className="flex flex-col items-center gap-1">
                  <span
                    className={`text-[11px] font-medium tabular-nums ${
                      d.isToday ? 'text-slate-700 font-bold' : 'text-slate-400'
                    }`}
                  >
                    {d.labelDate}
                  </span>
                  <span
                    className={`text-base font-extrabold ${
                      d.isToday ? 'text-slate-800' : 'text-slate-600'
                    }`}
                  >
                    {d.labelDay}
                  </span>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center mt-0.5 ${
                      metGoal ? 'bg-[#FF7A00] text-white' : 'bg-slate-100 text-slate-300'
                    }`}
                    aria-label={metGoal ? '目標達成' : '未達成'}
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </span>
                </div>
              );
            })}
          </div>

          {/* Chart Body */}
          <div className="relative h-56 pl-9">
            {/* Y-axis max label */}
            <span className="absolute left-0 top-0 -translate-y-1/2 text-xs font-medium text-slate-400 tabular-nums">
              {maxBarValue}
            </span>
            <div className="absolute left-9 right-0 top-0 h-px bg-slate-200" />

            {/* Y-axis 0 label */}
            <span className="absolute left-2 bottom-0 translate-y-1/2 text-xs font-medium text-slate-400 tabular-nums">
              0
            </span>
            <div className="absolute left-9 right-0 bottom-0 h-px bg-slate-200" />

            {/* Dashed orange goal target line */}
            <div
              className="absolute left-9 right-0 border-t-2 border-dashed border-[#FF7A00]/80 pointer-events-none"
              style={{ bottom: `${goalLinePercent}%` }}
            />
            <div
              className="absolute left-0 -translate-y-1/2 flex flex-col items-start leading-tight"
              style={{ bottom: `${goalLinePercent}%` }}
            >
              <span className="text-[10px] font-bold text-[#FF7A00]">目標</span>
              <span className="text-xs font-extrabold text-[#FF7A00] tabular-nums">
                {dailyGoal}
              </span>
            </div>

            {/* Bars */}
            <div className="grid grid-cols-7 gap-1 h-full items-end relative z-10">
              {chartDays.map((d) => {
                const heightPct = Math.min(100, (d.count / maxBarValue) * 100);
                return (
                  <div
                    key={d.dateKey}
                    className="h-full flex flex-col items-center justify-end"
                  >
                    <span className="text-xs font-extrabold text-[#FF7A00] tabular-nums mb-1">
                      {d.count}
                    </span>
                    <div
                      className="w-5 sm:w-7 rounded-t-full rounded-b-sm bg-[#FF7A00] transition-all duration-300"
                      style={{ height: d.count > 0 ? `${Math.max(4, heightPct)}%` : '3px' }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 学習時間・日数 */}
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-slate-800">学習時間・日数</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 shadow-sm space-y-2">
              <div className="text-xs font-bold text-slate-500">学習した日数</div>
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-3xl font-extrabold text-slate-800">
                  {studiedDaysCount}
                </span>
                <span className="text-xs font-bold text-slate-500">日</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm space-y-2">
              <div className="text-xs font-bold text-slate-500">学習単語数</div>
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-3xl font-extrabold text-slate-800">
                  {totalLearnedWords}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  / {words.length}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm space-y-2 col-span-2 sm:col-span-1">
              <div className="text-xs font-bold text-slate-500">本日の学習時間</div>
              <div className="flex items-baseline gap-1 flex-wrap tabular-nums">
                <span className="text-2xl font-extrabold text-slate-800">
                  {todayDuration.hours}
                </span>
                <span className="text-xs font-bold text-slate-500">時間</span>
                <span className="text-2xl font-extrabold text-slate-800 ml-0.5">
                  {todayDuration.minutes}
                </span>
                <span className="text-xs font-bold text-slate-500">分</span>
                <span className="text-2xl font-extrabold text-slate-800 ml-0.5">
                  {todayDuration.seconds}
                </span>
                <span className="text-xs font-bold text-slate-500">秒</span>
              </div>
            </div>
          </div>
        </section>

        {/* 習熟度内訳 */}
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-slate-800">習熟度内訳</h2>
          <div className="bg-white rounded-3xl p-5 shadow-sm space-y-4">
            {/* Stacked Horizontal Bar */}
            <div className="w-full h-4 rounded-full bg-slate-100 overflow-hidden flex">
              {masteryCounts.total > 0 &&
                breakdownOrder.map((key) => {
                  const val = masteryCounts[key];
                  if (val === 0) return null;
                  return (
                    <div
                      key={key}
                      style={{
                        width: `${(val / masteryCounts.total) * 100}%`,
                        backgroundColor: MASTERY_COLORS[key],
                      }}
                    />
                  );
                })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {breakdownOrder.map((key) => (
                <div key={key} className="flex items-center justify-between sm:flex-col sm:items-start gap-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: MASTERY_COLORS[key] }}
                    />
                    <span className="text-xs font-bold text-slate-600">
                      {MASTERY_LABELS[key]}
                    </span>
                  </div>
                  <span className="text-lg font-extrabold text-slate-800 tabular-nums">
                    {masteryCounts[key]}
                    <span className="text-xs font-medium text-slate-400 ml-0.5">問</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
