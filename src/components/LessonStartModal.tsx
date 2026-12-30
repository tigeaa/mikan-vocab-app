import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import type {
  QuestionFormat,
  StudyMode,
  TargetFilter,
  VocabLesson,
  VocabWord,
} from '../types';
import { FILTER_OPTIONS, FORMAT_LABELS, MODE_LABELS } from '../types';
import { computeMasteryCounts } from '../utils/studyLogic';
import { DonutProgress } from './DonutProgress';

interface LessonStartModalProps {
  lesson: VocabLesson;
  words: VocabWord[];
  filter: TargetFilter;
  mode: StudyMode;
  format: QuestionFormat;
  onChangeFilter: (filter: TargetFilter) => void;
  onChangeMode: (mode: StudyMode) => void;
  onChangeFormat: (format: QuestionFormat) => void;
  onOpenSettings: () => void;
  onStart: () => void;
  onClose: () => void;
}

export function LessonStartModal({
  lesson,
  words,
  filter,
  mode,
  format,
  onChangeFilter,
  onChangeMode,
  onChangeFormat,
  onOpenSettings,
  onStart,
  onClose,
}: LessonStartModalProps) {
  const counts = useMemo(() => computeMasteryCounts(words), [words]);

  const getFilterCount = (id: TargetFilter): number => {
    if (id === 'auto') return counts.total;
    return counts[id];
  };

  const selectedCount = getFilterCount(filter);
  const canStart = selectedCount > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-start-title"
    >
      <div
        className="absolute inset-0 bg-black/45 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 bg-white w-full max-w-xl rounded-t-3xl max-h-[92vh] overflow-y-auto animate-sheet-up shadow-2xl">
        {/* Drag handle */}
        <div className="pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-200" />
        </div>

        <div className="px-5 pb-6 space-y-5">
          {/* Donut ring + lesson title */}
          <div className="flex flex-col items-center gap-3 pt-1">
            <DonutProgress
              counts={counts}
              centerLabel={lesson.lessonNumber}
              size={118}
              strokeWidth={14}
            />
            <h2
              id="lesson-start-title"
              className="text-lg font-extrabold text-slate-800 text-center"
            >
              {lesson.title}
            </h2>
          </div>

          {/* 7 Target Filter Cards (NO おまかせ explanation banner!) */}
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
            {FILTER_OPTIONS.map((opt) => {
              const count = getFilterCount(opt.id);
              const isSelected = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeFilter(opt.id)}
                  className={`shrink-0 w-[92px] rounded-2xl py-3 px-2 flex flex-col items-center gap-1.5 border-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#FF7A00] bg-white shadow-sm'
                      : count === 0
                        ? 'border-slate-100 bg-slate-100 text-slate-400'
                        : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: opt.dotColor }}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-[13px] font-bold whitespace-nowrap ${
                      isSelected ? 'text-slate-800' : count === 0 ? 'text-slate-400' : 'text-slate-700'
                    }`}
                  >
                    {opt.label}
                  </span>
                  <span className="text-xs font-medium text-slate-400 tabular-nums">
                    {count}問
                  </span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-5">
            {/* 学習モード (4択 / カード / タイピング — NO P/L badges!) */}
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50/70 p-2 flex flex-col justify-center gap-1.5 shrink-0" aria-hidden="true">
                <div className="h-1.5 w-8 bg-slate-300 rounded mx-auto mb-0.5" />
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="flex items-center gap-1">
                    <span className="text-[7px] font-bold text-slate-400 leading-none">{n}</span>
                    <div className="h-1 flex-1 bg-slate-300 rounded" />
                  </div>
                ))}
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <div className="text-sm font-extrabold text-slate-800">学習モード</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['four_choice', 'card', 'typing'] as StudyMode[]).map((m) => {
                    const active = mode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onChangeMode(m)}
                        className={`h-11 rounded-xl border-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-[#FF7A00] text-slate-800 bg-white'
                            : 'border-slate-200 text-slate-700 bg-white hover:bg-slate-50'
                        }`}
                      >
                        {MODE_LABELS[m]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 出題形式 (英日 / 日英 / リスニング — NO P/L badges!) */}
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col items-center justify-center shrink-0 font-bold text-slate-400 text-sm leading-tight" aria-hidden="true">
                <span className="-ml-3">A</span>
                <span className="text-[10px] leading-none">↘</span>
                <span className="ml-3">あ</span>
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <div className="text-sm font-extrabold text-slate-800">出題形式</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['en_ja', 'ja_en', 'listening'] as QuestionFormat[]).map((f) => {
                    const active = format === f;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => onChangeFormat(f)}
                        className={`h-11 rounded-xl border-2 text-[13px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-[#FF7A00] text-slate-800 bg-white'
                            : 'border-slate-200 text-slate-700 bg-white hover:bg-slate-50'
                        }`}
                      >
                        {FORMAT_LABELS[f]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 詳細設定 > */}
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <span>詳細設定</span>
              <ChevronRight className="w-5 h-5 text-slate-400" />
            </button>

            {/* スタート button */}
            <button
              type="button"
              onClick={onStart}
              disabled={!canStart}
              className="w-full py-4 rounded-2xl bg-[#FF7A00] text-white text-[17px] font-extrabold shadow-[0_4px_0_#E06A00] hover:bg-[#f27300] active:translate-y-0.5 disabled:opacity-40 disabled:shadow-none transition-all cursor-pointer"
            >
              {canStart ? 'スタート' : '対象の単語がありません'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
