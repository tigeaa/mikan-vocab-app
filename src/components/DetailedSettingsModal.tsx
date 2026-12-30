import { ArrowLeft, Minus, Plus } from 'lucide-react';
import type { StudySettings } from '../types';
import { LIMITS } from '../types';
import { clampNumber } from '../utils/studyLogic';

interface DetailedSettingsModalProps {
  settings: StudySettings;
  onChange: (next: StudySettings) => void;
  onClose: () => void;
}

interface StepperRowProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
}

function StepperRow({ label, value, unit, min, max, step = 1, onChange }: StepperRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5 px-4">
      <span className="text-[15px] font-medium text-slate-800">{label}</span>
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onChange(clampNumber(value - step, min, max))}
          disabled={value <= min}
          aria-label={`${label}を減らす`}
          className="w-9 h-9 rounded-full border-2 border-[#FF7A00] text-[#FF7A00] flex items-center justify-center hover:bg-orange-50 disabled:border-slate-200 disabled:text-slate-300 cursor-pointer"
        >
          <Minus className="w-4 h-4" strokeWidth={2.8} />
        </button>
        <div className="min-w-[64px] text-center tabular-nums">
          <span className="text-[22px] font-extrabold text-slate-800">{value}</span>
          <span className="text-xs font-bold text-slate-600 ml-0.5">{unit}</span>
        </div>
        <button
          type="button"
          onClick={() => onChange(clampNumber(value + step, min, max))}
          disabled={value >= max}
          aria-label={`${label}を増やす`}
          className="w-9 h-9 rounded-full border-2 border-[#FF7A00] text-[#FF7A00] flex items-center justify-center hover:bg-orange-50 disabled:border-slate-200 disabled:text-slate-300 cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2.8} />
        </button>
      </div>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
}

function ToggleRow({ label, checked, onToggle }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 px-4">
      <span className="text-[15px] font-medium text-slate-800">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onToggle(!checked)}
        className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
          checked ? 'bg-[#FF7A00]' : 'bg-slate-200'
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function DetailedSettingsModal({
  settings,
  onChange,
  onClose,
}: DetailedSettingsModalProps) {
  const update = (patch: Partial<StudySettings>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detailed-settings-title"
    >
      <div
        className="absolute inset-0 bg-black/45 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 bg-[#FAFAFA] w-full max-w-xl rounded-t-3xl max-h-[90vh] overflow-y-auto animate-sheet-up shadow-2xl">
        {/* Handle + Header */}
        <div className="sticky top-0 bg-white border-b border-slate-100 rounded-t-3xl z-10">
          <div className="pt-2.5 flex justify-center">
            <div className="w-10 h-1 rounded-full bg-slate-200" />
          </div>
          <div className="h-12 px-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="戻る"
              className="w-10 h-10 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 id="detailed-settings-title" className="text-lg font-extrabold text-slate-800">
              詳細設定
            </h2>
          </div>
        </div>

        <div className="p-4 pb-8 space-y-5">
          {/* 4択 */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-500 px-1">4択</h3>
            <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100">
              <StepperRow
                label="制限時間"
                value={settings.fourChoiceTimeSec}
                unit="秒"
                min={LIMITS.TIMER_MIN}
                max={LIMITS.TIMER_MAX}
                onChange={(v) => update({ fourChoiceTimeSec: v })}
              />
              <ToggleRow
                label="暗記シート機能"
                checked={settings.ankiSheetEnabled}
                onToggle={(v) => update({ ankiSheetEnabled: v })}
              />
            </div>
          </section>

          {/* カードめくり */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-500 px-1">カードめくり</h3>
            <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100">
              <StepperRow
                label="制限時間"
                value={settings.cardTimeSec}
                unit="秒"
                min={LIMITS.TIMER_MIN}
                max={LIMITS.TIMER_MAX}
                onChange={(v) => update({ cardTimeSec: v })}
              />
              <ToggleRow
                label="タップせずに日本語を表示する"
                checked={settings.cardAutoShowMeaning}
                onToggle={(v) => update({ cardAutoShowMeaning: v })}
              />
            </div>
          </section>

          {/* タイピング */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-500 px-1">タイピング</h3>
            <div className="bg-white rounded-2xl border border-slate-100">
              <StepperRow
                label="問題数/回"
                value={settings.typingQuestionsPerSet}
                unit="問"
                min={LIMITS.TYPING_COUNT_MIN}
                max={LIMITS.TYPING_COUNT_MAX}
                onChange={(v) => update({ typingQuestionsPerSet: v })}
              />
            </div>
          </section>

          {/* 共通設定 (NO サウンド row!) */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-500 px-1">共通設定</h3>
            <div className="bg-white rounded-2xl border border-slate-100">
              <StepperRow
                label="一回に学習する単語数"
                value={settings.wordsPerSession}
                unit="単語"
                min={LIMITS.WORDS_PER_SESSION_MIN}
                max={LIMITS.WORDS_PER_SESSION_MAX}
                onChange={(v) => update({ wordsPerSession: v })}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
