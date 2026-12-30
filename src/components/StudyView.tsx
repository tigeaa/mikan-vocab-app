import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  ThumbsUp,
  Volume2,
  X,
} from 'lucide-react';
import type {
  QuestionFormat,
  SessionAnswerRecord,
  StudyMode,
  StudySettings,
  VocabWord,
} from '../types';
import { speakEnglish, stopSpeech } from '../utils/speech';
import {
  computeNextMastery,
  generateFourChoices,
  getTypingButtonMode,
  matchesTypingAnswer,
} from '../utils/studyLogic';

interface StudyViewProps {
  sessionWords: VocabWord[];
  allWordsPool: VocabWord[];
  mode: StudyMode;
  format: QuestionFormat;
  settings: StudySettings;
  onToggleBookmark: (wordId: string) => void;
  onComplete: (records: SessionAnswerRecord[], elapsedSeconds: number) => void;
  onQuit: () => void;
}

const TYPING_AUTO_HINT_DELAY_MS = 4000;
const FEEDBACK_DELAY_MS = 750;

export function StudyView({
  sessionWords,
  allWordsPool,
  mode,
  format,
  settings,
  onToggleBookmark,
  onComplete,
  onQuit,
}: StudyViewProps) {
  const [index, setIndex] = useState(0);
  const [showQuitDialog, setShowQuitDialog] = useState(false);

  // Track answers for this session
  const recordsRef = useRef<SessionAnswerRecord[]>([]);
  const startTimeRef = useRef<number>(Date.now());
  const advanceTimerRef = useRef<number | null>(null);

  // 4-choice state
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answeredState, setAnsweredState] = useState<'none' | 'correct' | 'incorrect' | 'timeout'>('none');
  const [ankiSheetRevealed, setAnkiSheetRevealed] = useState(false);

  // Card flip state
  const [isMeaningVisible, setIsMeaningVisible] = useState(settings.cardAutoShowMeaning);

  // Typing state
  const [typingInput, setTypingInput] = useState('');
  const [hintShown, setHintShown] = useState(false);
  const [answerShown, setAnswerShown] = useState(false);
  const [hintProgress, setHintProgress] = useState(0);
  const typingInputRef = useRef<HTMLInputElement>(null);

  // Timer state (remaining ratio 1 -> 0)
  const timeLimitSec =
    mode === 'four_choice'
      ? settings.fourChoiceTimeSec
      : mode === 'card'
        ? settings.cardTimeSec
        : 0;
  const [remainingMs, setRemainingMs] = useState(timeLimitSec * 1000);
  const timerPaused = showQuitDialog || answeredState !== 'none' || mode === 'typing';

  const currentWord = sessionWords[index];
  const total = sessionWords.length;

  // Generate choices whenever question changes
  const options = useMemo(() => {
    if (!currentWord || mode !== 'four_choice') return [];
    return generateFourChoices(currentWord, sessionWords, allWordsPool, format);
  }, [currentWord, mode, sessionWords, allWordsPool, format]);

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAdvanceTimer();
      stopSpeech();
    };
  }, []);

  // Reset per-question UI state and auto-play listening audio
  useEffect(() => {
    if (!currentWord) return;
    setSelectedOptionId(null);
    setAnsweredState('none');
    setAnkiSheetRevealed(false);
    setIsMeaningVisible(settings.cardAutoShowMeaning);
    setTypingInput('');
    setHintShown(false);
    setAnswerShown(false);
    setHintProgress(0);
    setRemainingMs(timeLimitSec * 1000);

    if (format === 'listening') {
      speakEnglish(currentWord.english);
    }

    if (mode === 'typing') {
      window.setTimeout(() => {
        typingInputRef.current?.focus();
      }, 60);
    }
  }, [index, currentWord, format, mode, settings.cardAutoShowMeaning, timeLimitSec]);

  const recordAndAdvance = useCallback(
    (outcome: 'correct' | 'incorrect' | 'timeout' | 'skip', delayMs: number) => {
      if (!currentWord) return;
      const nextMastery = computeNextMastery(currentWord.mastery, outcome);
      recordsRef.current.push({
        wordId: currentWord.id,
        previousMastery: currentWord.mastery,
        nextMastery,
        outcome,
      });

      clearAdvanceTimer();
      advanceTimerRef.current = window.setTimeout(() => {
        if (index + 1 >= total) {
          const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
          onComplete([...recordsRef.current], elapsed);
        } else {
          setIndex((prev) => prev + 1);
        }
      }, delayMs);
    },
    [currentWord, index, total, onComplete]
  );

  // Countdown timer for 4-choice and card flip modes
  useEffect(() => {
    if (timerPaused || timeLimitSec <= 0 || !currentWord) return;
    let lastTick = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const delta = now - lastTick;
      lastTick = now;
      setRemainingMs((prev) => {
        const next = prev - delta;
        if (next <= 0) {
          window.clearInterval(interval);
          setAnsweredState('timeout');
          recordAndAdvance('timeout', FEEDBACK_DELAY_MS);
          return 0;
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [timerPaused, timeLimitSec, currentWord, recordAndAdvance]);

  // Typing auto-hint timer: ONLY runs while input is empty and hint not yet shown
  useEffect(() => {
    if (mode !== 'typing' || typingInput.length > 0 || hintShown || showQuitDialog || !currentWord) {
      return;
    }
    const start = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const ratio = Math.min(1, elapsed / TYPING_AUTO_HINT_DELAY_MS);
      setHintProgress(ratio);
      if (ratio >= 1) {
        window.clearInterval(interval);
        setHintShown(true);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [mode, typingInput.length, hintShown, showQuitDialog, currentWord, index]);

  // Handlers
  const handleSelectFourChoice = (optionId: string, isCorrect: boolean) => {
    if (answeredState !== 'none') return;

    // Anki sheet mode: clicking anywhere on the 4-choice area reveals ALL 4 choices at once
    if (settings.ankiSheetEnabled && !ankiSheetRevealed) {
      setAnkiSheetRevealed(true);
      return;
    }

    setSelectedOptionId(optionId);
    setAnsweredState(isCorrect ? 'correct' : 'incorrect');
    recordAndAdvance(isCorrect ? 'correct' : 'incorrect', FEEDBACK_DELAY_MS);
  };

  const handleSkip = () => {
    if (answeredState !== 'none') return;
    recordAndAdvance('skip', 100);
  };

  const handleCardJudge = (knewIt: boolean) => {
    if (answeredState !== 'none') return;
    setAnsweredState(knewIt ? 'correct' : 'incorrect');
    recordAndAdvance(knewIt ? 'correct' : 'incorrect', 120);
  };

  const handleTypingChange = (val: string) => {
    if (answeredState !== 'none' || !currentWord) return;
    setTypingInput(val);
    // Once typing begins, hide automatic hint progress so only explicit click shows answer
    if (val.length > 0) {
      setHintProgress(0);
    }
    if (matchesTypingAnswer(val, currentWord.english)) {
      setAnsweredState('correct');
      recordAndAdvance('correct', 380);
    }
  };

  const handleTypingSkip = () => {
    if (answeredState !== 'none') return;
    recordAndAdvance('incorrect', 150);
  };

  if (!currentWord) return null;

  const progressRatio = timeLimitSec > 0 ? Math.max(0, Math.min(1, remainingMs / (timeLimitSec * 1000))) : 0;

  const promptText =
    format === 'ja_en' ? currentWord.japanese : currentWord.english;
  const answerText =
    format === 'ja_en' ? currentWord.english : currentWord.japanese;

  const typingButtonMode = getTypingButtonMode(typingInput, hintShown);
  const ghostText = answerShown
    ? currentWord.english
    : hintShown
      ? currentWord.english.slice(0, 1)
      : '';

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      {/* Top Bar: left X, center orange timer progress bar (NO right "..." menu!) */}
      <header className="sticky top-0 z-20 bg-[#FAFAFA]/95 backdrop-blur-sm">
        <div className="max-w-lg mx-auto h-14 px-4 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setShowQuitDialog(true)}
            aria-label="テストを中断"
            className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200/70 cursor-pointer shrink-0"
          >
            <X className="w-7 h-7" strokeWidth={2.2} />
          </button>

          {mode === 'typing' ? (
            <div className="flex-1 text-center font-extrabold text-[17px] text-slate-800 tabular-nums pr-8">
              {index + 1}/{total}
            </div>
          ) : (
            <div className="flex-1 pr-6">
              <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FF7A00] transition-[width] duration-75 ease-linear"
                  style={{ width: `${progressRatio * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-lg mx-auto px-5 pt-2 pb-8 flex flex-col justify-between">
        {/* ================= 4択 MODE ================= */}
        {mode === 'four_choice' && (
          <div className="flex-1 flex flex-col justify-center gap-5">
            {/* Word Card */}
            <div
              onClick={() => speakEnglish(currentWord.english)}
              className="relative bg-white rounded-3xl border border-slate-200/80 min-h-[260px] flex flex-col items-center justify-center px-6 py-10 shadow-sm cursor-pointer select-none"
            >
              <div className="text-[17px] font-medium text-slate-500 tabular-nums mb-5">
                {index + 1} / {total}
              </div>

              {format === 'listening' ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-20 h-20 rounded-full bg-orange-50 text-[#FF7A00] flex items-center justify-center shadow-sm">
                    <Volume2 className="w-10 h-10" />
                  </div>
                  <span className="text-sm font-medium text-slate-400">
                    タップして音声を再生
                  </span>
                </div>
              ) : (
                <div className="text-[36px] sm:text-[40px] font-bold text-slate-800 text-center leading-tight break-words">
                  {promptText}
                </div>
              )}

              {/* Bookmark button bottom-right (NO P badge!) */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBookmark(currentWord.id);
                }}
                aria-label={currentWord.isBookmarked ? '保存済みから削除' : '保存済みへ登録'}
                className="absolute right-4 bottom-4 w-11 h-11 rounded-full flex items-center justify-center hover:bg-orange-50 transition-colors cursor-pointer"
              >
                <Bookmark
                  className={`w-6 h-6 ${
                    currentWord.isBookmarked
                      ? 'text-[#FF7A00] fill-[#FF7A00]'
                      : 'text-slate-400'
                  }`}
                />
              </button>
            </div>

            {/* Round SKIP button (NO L badge!) */}
            <div className="flex justify-end -my-1">
              <button
                type="button"
                onClick={handleSkip}
                disabled={answeredState !== 'none'}
                className="w-14 h-14 rounded-full bg-white border border-slate-200 shadow-sm text-[13px] font-extrabold text-slate-500 hover:text-slate-800 hover:border-slate-300 disabled:opacity-40 cursor-pointer flex items-center justify-center"
              >
                SKIP
              </button>
            </div>

            {/* 4 Numbered Pill Choices (with unified Anki sheet cover when ON) */}
            <div className="relative">
              <div className="space-y-3">
                {options.map((opt, idx) => {
                  const isRevealed = answeredState !== 'none';
                  const isSelected = selectedOptionId === opt.id;
                  const isMaskedByAnki =
                    settings.ankiSheetEnabled && !isRevealed && !ankiSheetRevealed;

                  let btnClass =
                    'bg-white border-slate-200/80 text-slate-800 hover:border-orange-200';
                  let showGreenCircle = false;

                  if (isRevealed) {
                    if (opt.isCorrect) {
                      btnClass =
                        'bg-[#EDF9DF] border-[#7ED321] text-[#008C3A] border-2';
                      showGreenCircle = true;
                    } else if (isSelected && !opt.isCorrect) {
                      btnClass = 'bg-red-50 border-red-300 text-red-400 opacity-85';
                    } else {
                      btnClass = 'bg-white border-slate-100 text-slate-300 opacity-60';
                    }
                  } else if (isMaskedByAnki) {
                    btnClass =
                      'bg-[#9CA3AF] border-[#9CA3AF] text-transparent select-none';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectFourChoice(opt.id, opt.isCorrect)}
                      disabled={isRevealed}
                      data-anki-masked={isMaskedByAnki ? 'true' : 'false'}
                      className={`w-full h-[58px] px-6 rounded-full border shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex items-center gap-4 text-left transition-all cursor-pointer ${btnClass}`}
                    >
                      {showGreenCircle ? (
                        <CheckCircle2
                          className="w-6 h-6 text-[#00A843] shrink-0"
                          strokeWidth={2.5}
                        />
                      ) : (
                        <span
                          className={`text-xl font-bold w-6 text-center shrink-0 tabular-nums ${
                            isMaskedByAnki ? 'text-transparent' : 'text-slate-200'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      )}
                      <span
                        className={`text-[18px] font-bold truncate ${
                          isMaskedByAnki ? 'invisible' : ''
                        }`}
                      >
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Unified tap area over all 4 choices so tapping anywhere reveals all 4 at once */}
              {settings.ankiSheetEnabled && answeredState === 'none' && !ankiSheetRevealed && (
                <button
                  type="button"
                  onClick={() => setAnkiSheetRevealed(true)}
                  aria-label="暗記シートを外して4択を表示"
                  className="absolute inset-0 z-10 rounded-3xl bg-[#9CA3AF] hover:bg-[#8E96A4] transition-colors cursor-pointer"
                />
              )}
            </div>
          </div>
        )}

        {/* ================= カードめくり MODE ================= */}
        {mode === 'card' && (
          <div className="flex-1 flex flex-col justify-between pt-1 pb-2 gap-6">
            <div className="text-center text-[17px] font-medium text-slate-500 tabular-nums">
              {index + 1} / {total}
            </div>

            {/* Stacked card deck */}
            <div className="relative w-full">
              {/* Deck shadow layers tightly tucked behind active card */}
              <div
                className="absolute inset-x-3 -bottom-2.5 top-4 bg-white border border-slate-200 rounded-3xl shadow-sm"
                aria-hidden="true"
              />
              <div
                className="absolute inset-x-1.5 -bottom-1.5 top-2 bg-white border border-slate-200 rounded-3xl shadow-sm"
                aria-hidden="true"
              />

              {/* Active card (NO part-of-speech tag!) */}
              <div
                onClick={() => {
                  if (format === 'listening') {
                    speakEnglish(currentWord.english);
                  }
                  setIsMeaningVisible((prev) => !prev);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsMeaningVisible((prev) => !prev);
                  }
                }}
                className="relative z-10 w-full min-h-[390px] bg-white rounded-3xl border border-slate-200 shadow-sm px-6 py-10 flex flex-col items-center justify-between cursor-pointer select-none"
              >
                <div className="h-4" />

                <div className="flex flex-col items-center gap-4 text-center">
                  {format === 'listening' ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-20 h-20 rounded-full bg-orange-50 text-[#FF7A00] flex items-center justify-center">
                        <Volume2 className="w-10 h-10" />
                      </div>
                      {isMeaningVisible && (
                        <div className="text-2xl font-bold text-slate-800 mt-1">
                          {currentWord.english}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-[38px] font-bold text-slate-800 leading-tight break-words">
                      {promptText}
                    </div>
                  )}

                  {isMeaningVisible && (
                    <div className="text-2xl font-bold text-[#FF7A00] mt-2 animate-fade-in">
                      {answerText}
                    </div>
                  )}
                </div>

                <div className="text-sm font-medium text-slate-400">
                  {isMeaningVisible ? 'タップして隠す' : '和訳を表示する'}
                </div>

                {/* Bookmark button bottom-right (NO P badge!) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleBookmark(currentWord.id);
                  }}
                  aria-label={currentWord.isBookmarked ? '保存済みから削除' : '保存済みへ登録'}
                  className="absolute right-5 bottom-5 w-12 h-12 rounded-full border border-slate-100 bg-white shadow-sm flex items-center justify-center hover:bg-orange-50 cursor-pointer"
                >
                  <Bookmark
                    className={`w-5 h-5 ${
                      currentWord.isBookmarked
                        ? 'text-[#FF7A00] fill-[#FF7A00]'
                        : 'text-slate-500'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Bottom two circular buttons: Blue ? 知らない / Lime green 👍 知ってる */}
            <div className="flex items-center justify-center gap-10 pt-4">
              <button
                type="button"
                onClick={() => handleCardJudge(false)}
                className="w-[108px] h-[108px] rounded-full bg-[#61A5FF] text-white shadow-md hover:bg-[#4F96F5] active:scale-95 transition-transform flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              >
                <HelpCircle className="w-10 h-10" strokeWidth={2.6} />
                <span className="text-sm font-extrabold">知らない</span>
              </button>
              <button
                type="button"
                onClick={() => handleCardJudge(true)}
                className="w-[108px] h-[108px] rounded-full bg-[#8AD927] text-white shadow-md hover:bg-[#7CC820] active:scale-95 transition-transform flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              >
                <ThumbsUp className="w-10 h-10 fill-white" strokeWidth={1.8} />
                <span className="text-sm font-extrabold">知ってる</span>
              </button>
            </div>
          </div>
        )}

        {/* ================= タイピング MODE ================= */}
        {mode === 'typing' && (
          <div className="flex-1 flex flex-col justify-start pt-4 gap-4">
            {/* Blue Speech Bubble Tooltip */}
            <div className="flex justify-center">
              <div className="relative bg-[#5C9DFF] text-white text-[15px] font-extrabold px-6 py-2.5 rounded-xl shadow-sm">
                入力して覚えよう！
                <span
                  className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[9px] border-l-transparent border-r-transparent border-t-[#5C9DFF]"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Prompt & Pill Input Card */}
            <div
              onClick={() => {
                if (format === 'listening') {
                  speakEnglish(currentWord.english);
                }
                typingInputRef.current?.focus();
              }}
              className="relative bg-white rounded-3xl border border-slate-200/80 min-h-[220px] flex flex-col items-center justify-center gap-5 px-6 py-10 shadow-sm cursor-text"
            >
              {format === 'listening' ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-16 h-16 rounded-full bg-orange-50 text-[#FF7A00] flex items-center justify-center">
                    <Volume2 className="w-8 h-8" />
                  </div>
                  <span className="text-xs text-slate-400">タップして再生</span>
                </div>
              ) : (
                <div className="text-[30px] font-extrabold text-slate-800 text-center break-words">
                  {currentWord.japanese}
                </div>
              )}

              {/* Pill-shaped Input with aligned ghost background hint/answer & orange cursor */}
              <div className="relative inline-flex items-center rounded-full bg-slate-100 px-6 h-12 max-w-full overflow-hidden">
                {/* Invisible sizer ensures pill smoothly fits typed text or ghost text */}
                <span
                  className="invisible whitespace-pre text-[22px] font-bold tracking-wide min-w-[4ch]"
                  aria-hidden="true"
                >
                  {typingInput.length >= ghostText.length ? typingInput || '    ' : ghostText}
                </span>
                {/* Background ghost text (first letter hint or full answer) */}
                {ghostText && (
                  <span
                    className="absolute inset-0 flex items-center px-6 text-[22px] font-bold text-slate-400/75 pointer-events-none select-none tracking-wide whitespace-pre"
                    aria-hidden="true"
                  >
                    {ghostText}
                  </span>
                )}
                <input
                  ref={typingInputRef}
                  type="text"
                  value={typingInput}
                  onChange={(e) => handleTypingChange(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="英単語を入力"
                  className="absolute inset-0 z-10 w-full h-full px-6 bg-transparent text-[22px] font-bold text-slate-800 caret-[#FF7A00] focus:outline-none tracking-wide"
                />
              </div>

              {/* Bookmark button bottom-right */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBookmark(currentWord.id);
                }}
                aria-label={currentWord.isBookmarked ? '保存済みから削除' : '保存済みへ登録'}
                className="absolute right-4 bottom-4 w-10 h-10 rounded-full flex items-center justify-center hover:bg-orange-50 cursor-pointer"
              >
                <Bookmark
                  className={`w-5 h-5 ${
                    currentWord.isBookmarked
                      ? 'text-[#FF7A00] fill-[#FF7A00]'
                      : 'text-slate-400'
                  }`}
                />
              </button>
            </div>

            {/* Right-aligned Hint / Answer Button + skip fallback */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handleTypingSkip}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 px-2 py-2 cursor-pointer"
              >
                わからない（次へ）
              </button>

              {typingButtonMode === 'hint' ? (
                <button
                  type="button"
                  onClick={() => {
                    setHintShown(true);
                    setHintProgress(1);
                    typingInputRef.current?.focus();
                  }}
                  className="relative overflow-hidden h-11 px-4 rounded-xl border border-slate-200 bg-white flex items-center gap-1.5 text-[15px] font-bold text-[#FF7A00] hover:bg-orange-50 cursor-pointer shadow-sm"
                >
                  {/* Subtle amber timer fill behind icon */}
                  <span
                    className="absolute inset-y-0 left-0 bg-orange-100/90 transition-[width] duration-75"
                    style={{ width: `${Math.max(24, hintProgress * 100)}%` }}
                    aria-hidden="true"
                  />
                  <Lightbulb className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">ヒントを表示</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAnswerShown(true);
                    typingInputRef.current?.focus();
                  }}
                  className="h-11 px-4 rounded-xl border border-slate-200 bg-white flex items-center gap-1.5 text-[15px] font-bold text-[#FF7A00] hover:bg-orange-50 cursor-pointer shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>正解を表示</span>
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Quit Confirmation Dialog */}
      {showQuitDialog && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-6 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quit-dialog-title"
        >
          <div className="bg-white rounded-3xl w-full max-w-xs p-6 shadow-2xl space-y-5">
            <div className="space-y-2">
              <h2 id="quit-dialog-title" className="text-[19px] font-extrabold text-slate-800">
                テストを中断しますか？
              </h2>
              <p className="text-sm text-slate-500">
                テスト結果は保存されません。
              </p>
            </div>
            <div className="flex items-center justify-end gap-5 pt-2">
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  onQuit();
                }}
                className="text-sm font-bold text-slate-500 hover:text-slate-700 py-2 cursor-pointer"
              >
                中断する
              </button>
              <button
                type="button"
                onClick={() => setShowQuitDialog(false)}
                className="text-sm font-extrabold text-[#FF7A00] hover:text-[#ea6c00] py-2 cursor-pointer"
              >
                テストを続ける
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
