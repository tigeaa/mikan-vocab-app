import { useState } from 'react';
import { Cloud, CloudOff, LogIn, LogOut, Minus, Plus, RotateCcw, Target, User } from 'lucide-react';
import type { UserProfile } from '../types';
import { LIMITS } from '../types';
import { clampNumber } from '../utils/studyLogic';

interface MyPageViewProps {
  profile: UserProfile;
  isCloudUser: boolean;
  emailVerified: boolean;
  onUpdateGoal: (dailyGoal: number) => void;
  onResetHistory: () => void;
  onLogout: () => void;
  onOpenAuth: () => void;
}

const GOAL_PRESETS = [10, 20, 30, 50, 100];

export function MyPageView({
  profile,
  isCloudUser,
  emailVerified,
  onUpdateGoal,
  onResetHistory,
  onLogout,
  onOpenAuth,
}: MyPageViewProps) {
  const [goalDraft, setGoalDraft] = useState(profile.dailyGoal);
  const [goalSaved, setGoalSaved] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleSaveGoal = () => {
    const next = clampNumber(goalDraft, LIMITS.DAILY_GOAL_MIN, LIMITS.DAILY_GOAL_MAX);
    setGoalDraft(next);
    onUpdateGoal(next);
    setGoalSaved(true);
    window.setTimeout(() => setGoalSaved(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-5 pb-24 space-y-6">
        <h1 className="text-xl font-extrabold text-slate-800">マイページ</h1>

        {/* Account Info Card */}
        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-orange-50 text-[#FF7A00] flex items-center justify-center shrink-0">
              <User className="w-7 h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-extrabold text-slate-800 text-lg truncate">
                {profile.displayName}
              </div>
              {profile.email && (
                <div className="text-sm text-slate-500 truncate">{profile.email}</div>
              )}
              <div className="flex items-center gap-1.5 text-xs font-bold mt-1">
                {isCloudUser ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-[#00A843]" />
                    <span className="text-[#00A843]">
                      {emailVerified ? 'クラウド同期中' : 'メール確認待ち（ローカル一時保存）'}
                    </span>
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-400">ローカル保存（未ログイン）</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {isCloudUser ? (
            <button
              type="button"
              onClick={onLogout}
              className="w-full h-11 rounded-full border border-slate-200 text-slate-600 text-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>ログアウト</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full h-11 rounded-full bg-[#FF7A00] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#ea6c00] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>ログイン / 新規登録して同期</span>
            </button>
          )}
        </section>

        {/* Daily Goal Settings */}
        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-[#FF7A00]" />
            <h2 className="text-base font-extrabold text-slate-800">1日の学習目標</h2>
          </div>

          <div className="flex items-center justify-center gap-4 py-1">
            <button
              type="button"
              onClick={() => setGoalDraft((v) => clampNumber(v - 5, LIMITS.DAILY_GOAL_MIN, LIMITS.DAILY_GOAL_MAX))}
              aria-label="目標を減らす"
              className="w-10 h-10 rounded-full border-2 border-[#FF7A00] text-[#FF7A00] flex items-center justify-center hover:bg-orange-50 cursor-pointer"
            >
              <Minus className="w-4 h-4" strokeWidth={2.8} />
            </button>
            <div className="min-w-[100px] text-center tabular-nums">
              <span className="text-4xl font-black text-slate-800">{goalDraft}</span>
              <span className="text-sm font-bold text-slate-500 ml-1">問 / 日</span>
            </div>
            <button
              type="button"
              onClick={() => setGoalDraft((v) => clampNumber(v + 5, LIMITS.DAILY_GOAL_MIN, LIMITS.DAILY_GOAL_MAX))}
              aria-label="目標を増やす"
              className="w-10 h-10 rounded-full border-2 border-[#FF7A00] text-[#FF7A00] flex items-center justify-center hover:bg-orange-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.8} />
            </button>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {GOAL_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setGoalDraft(preset)}
                className={`h-9 rounded-full text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                  goalDraft === preset
                    ? 'bg-[#FF7A00] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveGoal}
            className="w-full h-11 rounded-full bg-[#FF7A00] text-white text-sm font-bold hover:bg-[#ea6c00] cursor-pointer"
          >
            {goalSaved ? '保存しました' : '目標を保存'}
          </button>
        </section>

        {/* Danger Zone: Reset Learning History */}
        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-3">
          <h2 className="text-base font-extrabold text-slate-800">データ管理</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            すべての単語の習熟度（未学習に戻す）、連続学習日数、日別グラフをリセットします。登録した単語帳と単語は削除されません。
          </p>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="w-full h-11 rounded-full border border-red-200 text-red-500 text-sm font-bold flex items-center justify-center gap-2 hover:bg-red-50 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>学習履歴をリセット</span>
          </button>
        </section>
      </div>

      {/* Reset Confirmation Dialog */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-extrabold text-slate-800">
              学習履歴をリセットしますか？
            </h2>
            <p className="text-sm text-slate-500">
              これまでの習熟度と学習ログが初期化されます。単語帳と単語は残ります。
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-5 py-2.5 rounded-full text-sm font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResetConfirm(false);
                  onResetHistory();
                }}
                className="px-5 py-2.5 rounded-full bg-red-500 text-white text-sm font-bold hover:bg-red-600 cursor-pointer"
              >
                リセットする
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
