import { useState } from 'react';
import type { QuestionFormat, StudyMode } from '../types';
import { FORMAT_LABELS, MODE_LABELS } from '../types';
import { Mascot } from './Mascot';

interface OnboardingViewProps {
  initialGoal: number;
  initialMode: StudyMode;
  initialFormat: QuestionFormat;
  onComplete: (prefs: {
    dailyGoal: number;
    defaultMode: StudyMode;
    defaultFormat: QuestionFormat;
  }) => void;
}

const GOALS = [10, 20, 30, 50, 100];

export function OnboardingView({
  initialGoal,
  initialMode,
  initialFormat,
  onComplete,
}: OnboardingViewProps) {
  const [dailyGoal, setDailyGoal] = useState(initialGoal || 30);
  const [defaultMode, setDefaultMode] = useState<StudyMode>(initialMode || 'four_choice');
  const [defaultFormat, setDefaultFormat] = useState<QuestionFormat>(initialFormat || 'en_ja');

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Mascot variant="cheer" className="w-20 h-20" />
          <h1 className="text-2xl font-black text-slate-800">
            学習の目標を設定しよう
          </h1>
          <p className="text-sm text-slate-500">
            あとからマイページや詳細設定でいつでも変更できます。
          </p>
        </div>

        {/* Daily Goal */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-700">1日の目標問題数</h2>
          <div className="grid grid-cols-5 gap-2">
            {GOALS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setDailyGoal(g)}
                className={`h-12 rounded-2xl font-extrabold text-sm tabular-nums border-2 transition-colors cursor-pointer ${
                  dailyGoal === g
                    ? 'border-[#FF7A00] bg-orange-50 text-[#FF7A00]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {g}問
              </button>
            ))}
          </div>
        </section>

        {/* Default Mode */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-700">よく使う学習モード</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {(['four_choice', 'card', 'typing'] as StudyMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDefaultMode(m)}
                className={`h-12 rounded-2xl font-bold text-sm border-2 transition-colors cursor-pointer ${
                  defaultMode === m
                    ? 'border-[#FF7A00] bg-orange-50 text-[#FF7A00]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
        </section>

        {/* Default Format */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-700">初期の出題形式</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {(['en_ja', 'ja_en', 'listening'] as QuestionFormat[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setDefaultFormat(f)}
                className={`h-12 rounded-2xl font-bold text-sm border-2 transition-colors cursor-pointer ${
                  defaultFormat === f
                    ? 'border-[#FF7A00] bg-orange-50 text-[#FF7A00]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {FORMAT_LABELS[f]}
              </button>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={() => onComplete({ dailyGoal, defaultMode, defaultFormat })}
          className="w-full py-4 rounded-2xl bg-[#FF7A00] text-white text-[17px] font-extrabold shadow-[0_4px_0_#E06A00] hover:bg-[#f27300] active:translate-y-0.5 transition-all cursor-pointer"
        >
          学習をはじめる
        </button>
      </div>
    </div>
  );
}
