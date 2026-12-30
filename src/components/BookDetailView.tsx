import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search, Star, Trash2, X } from 'lucide-react';
import type { VocabBook, VocabLesson, VocabWord } from '../types';
import { computeMasteryCounts, computeProgressPercent } from '../utils/studyLogic';
import { BookCover, getBookHeaderGradient } from './BookCover';
import { DonutProgress } from './DonutProgress';

interface BookDetailViewProps {
  book: VocabBook;
  lessons: VocabLesson[];
  words: VocabWord[];
  lastLessonId?: string;
  onBack: () => void;
  onToggleFavorite: (bookId: string) => void;
  onDeleteBook: (bookId: string) => void;
  onOpenLessonStart: (lessonId: string) => void;
  onOpenLessonDetail: (lessonId: string) => void;
  onAddLesson: (bookId: string, title: string) => void;
}

export function BookDetailView({
  book,
  lessons,
  words,
  lastLessonId,
  onBack,
  onToggleFavorite,
  onDeleteBook,
  onOpenLessonStart,
  onOpenLessonDetail,
  onAddLesson,
}: BookDetailViewProps) {
  const [showWordSearch, setShowWordSearch] = useState(false);
  const [wordQuery, setWordQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showAddLesson, setShowAddLesson] = useState(false);
  const [newLessonTitle, setNewLessonTitle] = useState('');

  const sortedLessons = useMemo(
    () => [...lessons].sort((a, b) => a.lessonNumber - b.lessonNumber),
    [lessons]
  );

  const wordsByLesson = useMemo(() => {
    const map = new Map<string, VocabWord[]>();
    for (const w of words) {
      const list = map.get(w.lessonId) ?? [];
      list.push(w);
      map.set(w.lessonId, list);
    }
    return map;
  }, [words]);

  const progressPercent = useMemo(() => computeProgressPercent(words), [words]);

  const primaryLesson = useMemo(() => {
    if (lastLessonId) {
      const found = sortedLessons.find((l) => l.id === lastLessonId);
      if (found) return found;
    }
    return sortedLessons[0];
  }, [sortedLessons, lastLessonId]);

  const matchedWords = useMemo(() => {
    const q = wordQuery.trim().toLowerCase();
    if (!q) return [];
    return words.filter(
      (w) => w.english.toLowerCase().includes(q) || w.japanese.toLowerCase().includes(q)
    );
  }, [words, wordQuery]);

  const handleAddLessonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newLessonTitle.trim() || `Lesson ${sortedLessons.length + 1}`;
    onAddLesson(book.id, title);
    setNewLessonTitle('');
    setShowAddLesson(false);
  };

  return (
    <div className="min-h-screen bg-white pb-24">
      {/* Colored Gradient Header */}
      <div className={`bg-gradient-to-br ${getBookHeaderGradient(book.coverTheme)} text-white`}>
        <div className="max-w-4xl mx-auto px-4 md:px-6 pt-3 pb-7">
          {/* Top action bar */}
          <div className="flex items-center justify-between h-12">
            <button
              type="button"
              onClick={onBack}
              aria-label="教材一覧に戻る"
              className="w-11 h-11 -ml-2 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onToggleFavorite(book.id)}
                aria-label={book.isFavorite ? 'お気に入りを解除' : 'お気に入りに追加'}
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
              >
                <Star
                  className={`w-6 h-6 ${
                    book.isFavorite ? 'text-[#FF7A00] fill-[#FF7A00]' : 'text-white'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="この単語帳を削除"
                className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Cover + Title */}
          <div className="flex items-start gap-5 mt-3">
            <div className="rounded-xl ring-2 ring-white/80 overflow-hidden shrink-0 shadow-lg">
              <BookCover
                title={book.title}
                theme={book.coverTheme}
                progressPercent={progressPercent}
                size="lg"
              />
            </div>
            <div className="min-w-0 pt-2 space-y-2">
              <h1 className="text-2xl font-extrabold leading-snug tracking-tight">
                {book.title}
              </h1>
              <p className="text-sm text-white/80 tabular-nums">
                {sortedLessons.length} チャプター · 全 {words.length} 問
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Rounded white sheet body */}
      <div className="bg-white rounded-t-3xl -mt-4 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="max-w-4xl mx-auto px-4 md:px-6 pt-4">
          {/* チャプター Tab Heading + Magnifying Glass */}
          <div className="flex flex-col items-center border-b border-slate-100 pb-0 relative">
            <button
              type="button"
              onClick={() => {
                setShowWordSearch((prev) => !prev);
                if (showWordSearch) setWordQuery('');
              }}
              aria-label="単語を検索"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                showWordSearch ? 'bg-orange-50 text-[#FF7A00]' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Search className="w-5 h-5" strokeWidth={2.4} />
            </button>
            <div className="mt-1 pb-2.5 text-[15px] font-bold text-slate-800 border-b-[3px] border-[#FF7A00] px-3">
              チャプター
            </div>
          </div>

          {/* Inline word search */}
          {showWordSearch && (
            <div className="pt-4 space-y-3 animate-fade-in">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  autoFocus
                  value={wordQuery}
                  onChange={(e) => setWordQuery(e.target.value)}
                  placeholder="英単語・日本語の意味で検索"
                  aria-label="英単語・日本語の意味で検索"
                  className="w-full h-11 pl-10 pr-9 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/40"
                />
                {wordQuery && (
                  <button
                    type="button"
                    onClick={() => setWordQuery('')}
                    aria-label="単語検索をクリア"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {wordQuery.trim() && (
                <div className="border border-slate-100 rounded-2xl divide-y divide-slate-100 overflow-hidden">
                  {matchedWords.length === 0 ? (
                    <p className="p-4 text-sm text-slate-400 text-center">
                      一致する単語はありません。
                    </p>
                  ) : (
                    matchedWords.slice(0, 30).map((w) => {
                      const lesson = sortedLessons.find((l) => l.id === w.lessonId);
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => onOpenLessonDetail(w.lessonId)}
                          className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-orange-50/40 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800">{w.english}</div>
                            <div className="text-sm text-slate-500">{w.japanese}</div>
                          </div>
                          <span className="text-xs text-slate-400 shrink-0 ml-3">
                            Lesson {lesson?.lessonNumber ?? ''}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {/* Big orange CTA: はじめる Lesson X */}
          {primaryLesson && (
            <div className="pt-5">
              <button
                type="button"
                onClick={() => onOpenLessonStart(primaryLesson.id)}
                className="w-full py-4 px-5 rounded-2xl bg-[#FF7A00] text-white shadow-[0_4px_0_#E06A00] hover:bg-[#f27300] active:translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[17px] font-extrabold tracking-tight">
                  はじめる Lesson {primaryLesson.lessonNumber}
                </div>
                <div className="text-xs font-medium text-white/90 mt-0.5">
                  {primaryLesson.title}
                </div>
              </button>
            </div>
          )}

          {/* Unlocked Lesson List (NO lock icons!) */}
          <div className="mt-6 relative">
            {/* Vertical connector line */}
            {sortedLessons.length > 1 && (
              <div
                className="absolute left-[29px] top-10 bottom-10 w-[3px] bg-slate-100"
                aria-hidden="true"
              />
            )}
            <div className="space-y-3">
              {sortedLessons.map((lesson) => {
                const lessonWords = wordsByLesson.get(lesson.id) ?? [];
                const counts = computeMasteryCounts(lessonWords);
                return (
                  <div
                    key={lesson.id}
                    className="flex items-center gap-4 py-2 relative z-10"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenLessonStart(lesson.id)}
                      className="flex items-center gap-4 flex-1 min-w-0 text-left group cursor-pointer"
                    >
                      <DonutProgress
                        counts={counts}
                        centerLabel={lesson.lessonNumber}
                        size={60}
                        strokeWidth={6}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-[16px] text-slate-800 truncate group-hover:text-[#FF7A00] transition-colors">
                          {lesson.title}
                        </div>
                        <div className="text-sm text-slate-400 tabular-nums mt-0.5">
                          {lessonWords.length}問
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenLessonDetail(lesson.id)}
                      className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50 shrink-0 whitespace-nowrap cursor-pointer min-h-[40px]"
                    >
                      詳細
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add new lesson button */}
          <div className="pt-6 pb-4">
            <button
              type="button"
              onClick={() => {
                setNewLessonTitle('');
                setShowAddLesson(true);
              }}
              className="w-full py-3.5 rounded-2xl border border-dashed border-slate-300 text-sm font-bold text-slate-500 hover:border-[#FF7A00] hover:text-[#FF7A00] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>レッスンを追加</span>
            </button>
          </div>
        </div>
      </div>

      {/* Add Lesson Dialog */}
      {showAddLesson && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-extrabold text-slate-800">レッスンを追加</h2>
            <form onSubmit={handleAddLessonSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="lesson-title-input" className="text-sm font-bold text-slate-600 block">
                  レッスン名
                </label>
                <input
                  id="lesson-title-input"
                  type="text"
                  autoFocus
                  value={newLessonTitle}
                  onChange={(e) => setNewLessonTitle(e.target.value)}
                  placeholder={`Lesson ${sortedLessons.length + 1}`}
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddLesson(false)}
                  className="px-5 py-2.5 rounded-full text-sm font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#FF7A00] text-white text-sm font-bold hover:bg-[#ea6c00] cursor-pointer"
                >
                  追加
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Book Confirmation */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-extrabold text-slate-800">単語帳を削除しますか？</h2>
            <p className="text-sm text-slate-500">
              「{book.title}」内のすべてのレッスンと単語が削除されます。この操作は取り消せません。
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-5 py-2.5 rounded-full text-sm font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onDeleteBook(book.id);
                }}
                className="px-5 py-2.5 rounded-full bg-red-500 text-white text-sm font-bold hover:bg-red-600 cursor-pointer"
              >
                削除する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
