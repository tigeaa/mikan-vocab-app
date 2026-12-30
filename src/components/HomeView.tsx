import { useMemo, useState } from 'react';
import { Bookmark, ChevronRight, Plus, Search, Star, X } from 'lucide-react';
import type { VocabBook, VocabLesson, VocabWord } from '../types';
import { LIMITS } from '../types';
import { computeProgressPercent } from '../utils/studyLogic';
import { BookCover } from './BookCover';

interface HomeViewProps {
  books: VocabBook[];
  lessons: VocabLesson[];
  words: VocabWord[];
  onOpenBook: (bookId: string) => void;
  onToggleFavorite: (bookId: string) => void;
  onCreateGroup: (groupName: string) => Promise<void> | void;
  onOpenBookmarks: () => void;
}

export function HomeView({
  books,
  lessons,
  words,
  onOpenBook,
  onToggleFavorite,
  onCreateGroup,
  onOpenBookmarks,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllFavorites, setShowAllFavorites] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [createError, setCreateError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const wordsByBook = useMemo(() => {
    const map = new Map<string, VocabWord[]>();
    for (const w of words) {
      const list = map.get(w.bookId) ?? [];
      list.push(w);
      map.set(w.bookId, list);
    }
    return map;
  }, [words]);

  const lessonsCountByBook = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of lessons) {
      map.set(l.bookId, (map.get(l.bookId) ?? 0) + 1);
    }
    return map;
  }, [lessons]);

  const bookmarkedCount = useMemo(
    () => words.filter((w) => w.isBookmarked).length,
    [words]
  );

  const favoriteBooks = useMemo(() => books.filter((b) => b.isFavorite), [books]);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!trimmedQuery) return null;
    const matchedBooks = books.filter((b) => b.title.toLowerCase().includes(trimmedQuery));
    const matchedWords = words.filter(
      (w) =>
        w.english.toLowerCase().includes(trimmedQuery) ||
        w.japanese.toLowerCase().includes(trimmedQuery)
    );
    return { matchedBooks, matchedWords };
  }, [books, words, trimmedQuery]);

  const handleSubmitGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = groupName.trim();
    if (!cleaned) {
      setCreateError('グループ名を入力してください。');
      return;
    }
    if (cleaned.length > LIMITS.BOOK_TITLE_MAX) {
      setCreateError(`グループ名は${LIMITS.BOOK_TITLE_MAX}文字以内で入力してください。`);
      return;
    }
    setSubmitting(true);
    setCreateError('');
    try {
      await onCreateGroup(cleaned);
      setGroupName('');
      setIsCreateOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 pt-4 pb-24 space-y-7">
      {/* Top search bar + Create group "+" button */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="教材を探す"
            aria-label="教材を探す"
            className="w-full h-11 pl-10 pr-9 rounded-xl bg-slate-100 text-[15px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="検索をクリア"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setGroupName('');
            setCreateError('');
            setIsCreateOpen(true);
          }}
          aria-label="新しい単語帳グループを作成"
          className="h-11 w-11 shrink-0 rounded-full bg-[#FF7A00] text-white flex items-center justify-center shadow-sm hover:bg-[#ea6c00] active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="w-6 h-6" strokeWidth={2.5} />
        </button>
      </div>

      {/* Live Search Results */}
      {searchResults ? (
        <div className="space-y-6 animate-fade-in">
          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-800">
              教材の検索結果（{searchResults.matchedBooks.length}件）
            </h2>
            {searchResults.matchedBooks.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">一致する教材が見つかりませんでした。</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {searchResults.matchedBooks.map((book) => {
                  const bookWords = wordsByBook.get(book.id) ?? [];
                  const pct = computeProgressPercent(bookWords);
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => onOpenBook(book.id)}
                      className="flex items-center gap-3.5 p-3 rounded-2xl border border-slate-100 bg-white hover:border-orange-200 text-left transition-colors cursor-pointer"
                    >
                      <BookCover title={book.title} theme={book.coverTheme} progressPercent={pct} size="sm" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="font-bold text-slate-800 truncate">{book.title}</div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          {lessonsCountByBook.get(book.id) ?? 0} レッスン · {bookWords.length} 問
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-800">
              単語の検索結果（{searchResults.matchedWords.length}件）
            </h2>
            {searchResults.matchedWords.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">一致する単語が見つかりませんでした。</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl bg-white overflow-hidden">
                {searchResults.matchedWords.slice(0, 20).map((word) => {
                  const parentBook = books.find((b) => b.id === word.bookId);
                  return (
                    <button
                      key={word.id}
                      type="button"
                      onClick={() => onOpenBook(word.bookId)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-orange-50/40 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate">{word.english}</div>
                        <div className="text-sm text-slate-500 truncate">{word.japanese}</div>
                      </div>
                      <span className="text-xs text-slate-400 shrink-0 max-w-[120px] truncate">
                        {parentBook?.title ?? ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        <>
          {/* お気に入り Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[21px] font-extrabold text-slate-800 tracking-tight">
                お気に入り
              </h2>
              <button
                type="button"
                onClick={() => setShowAllFavorites((prev) => !prev)}
                className="flex items-center gap-0.5 text-sm font-bold text-[#FF7A00] hover:text-[#ea6c00] whitespace-nowrap cursor-pointer min-h-[44px]"
              >
                <span>{showAllFavorites ? '閉じる' : 'すべて見る'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {favoriteBooks.length === 0 ? (
              <div className="rounded-2xl bg-orange-50/60 px-5 py-6 text-sm text-slate-500">
                お気に入りの教材はまだありません。教材を開いてスターを押すとここに追加されます。
              </div>
            ) : showAllFavorites ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {favoriteBooks.map((book) => (
                  <div
                    key={book.id}
                    className="relative rounded-2xl bg-[#FFF5EC] p-3 flex flex-col items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenBook(book.id)}
                      className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00] rounded-xl"
                      aria-label={`${book.title} を開く`}
                    >
                      <BookCover
                        title={book.title}
                        theme={book.coverTheme}
                        progressPercent={computeProgressPercent(wordsByBook.get(book.id) ?? [])}
                        size="md"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(book.id)}
                      aria-label={`${book.title} のお気に入りを解除`}
                      className="absolute right-2 bottom-2 w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-[#FF7A00] hover:scale-105 transition-transform cursor-pointer"
                    >
                      <Star className="w-5 h-5 fill-[#FF7A00]" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0">
                {favoriteBooks.map((book) => (
                  <div
                    key={book.id}
                    className="relative shrink-0 rounded-2xl bg-[#FFF5EC] p-3.5 hover:bg-[#FFEEE0] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenBook(book.id)}
                      className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00] rounded-xl block"
                      aria-label={`${book.title} を開く`}
                    >
                      <BookCover
                        title={book.title}
                        theme={book.coverTheme}
                        size="md"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(book.id)}
                      aria-label={`${book.title} のお気に入りを解除`}
                      className="absolute right-2 bottom-2 w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-[#FF7A00] hover:scale-105 transition-transform cursor-pointer"
                    >
                      <Star className="w-5 h-5 fill-[#FF7A00]" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ブックマーク Section */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[21px] font-extrabold text-slate-800 tracking-tight">
                ブックマーク
              </h2>
              <button
                type="button"
                onClick={onOpenBookmarks}
                className="flex items-center gap-0.5 text-sm font-bold text-[#FF7A00] hover:text-[#ea6c00] whitespace-nowrap cursor-pointer min-h-[44px]"
              >
                <span>すべて見る</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-400 -mt-1">
              保存した単語・フレーズから復習しよう！
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenBookmarks}
                className="flex items-center gap-4 p-4 rounded-2xl border border-slate-100 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:border-orange-200 transition-colors text-left cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                  <Bookmark className="w-5 h-5 text-[#FF7A00] fill-[#FF7A00]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-slate-800 text-[15px]">
                    すべてのブックマーク
                  </div>
                  <div className="text-sm text-slate-400 tabular-nums mt-0.5">
                    {bookmarkedCount} 問
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
              </button>
            </div>
          </section>

          {/* すべての単語帳一覧 */}
          <section className="space-y-3">
            <h2 className="text-[21px] font-extrabold text-slate-800 tracking-tight">
              単語帳
            </h2>
            {books.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-3">
                <p className="text-sm text-slate-500">まだ単語帳グループがありません。</p>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(true)}
                  className="px-5 py-2.5 rounded-full bg-[#FF7A00] text-white text-sm font-bold hover:bg-[#ea6c00] cursor-pointer"
                >
                  ＋ 単語帳を作成
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {books.map((book) => {
                  const bookWords = wordsByBook.get(book.id) ?? [];
                  const pct = computeProgressPercent(bookWords);
                  const lessonCount = lessonsCountByBook.get(book.id) ?? 0;
                  return (
                    <div
                      key={book.id}
                      className="flex items-center gap-3.5 p-3 rounded-2xl border border-slate-100 bg-white hover:border-orange-200 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenBook(book.id)}
                        className="flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <BookCover
                          title={book.title}
                          theme={book.coverTheme}
                          progressPercent={pct}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-bold text-slate-800 truncate">{book.title}</div>
                          <div className="text-xs text-slate-400 tabular-nums">
                            {lessonCount} レッスン · {bookWords.length} 問
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mt-1.5">
                            <div
                              className="h-full bg-[#FF7A00] rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(book.id)}
                        aria-label={
                          book.isFavorite
                            ? `${book.title} のお気に入りを解除`
                            : `${book.title} をお気に入りに追加`
                        }
                        className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center hover:bg-orange-50 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            book.isFavorite
                              ? 'text-[#FF7A00] fill-[#FF7A00]'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Create Group Modal (Input: グループ名 ONLY) */}
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-group-title"
        >
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-xl space-y-5">
            <h2 id="create-group-title" className="text-lg font-extrabold text-slate-800">
              新しい単語帳グループを作成
            </h2>
            <form onSubmit={handleSubmitGroup} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="group-name-input"
                  className="block text-sm font-bold text-slate-600"
                >
                  グループ名
                </label>
                <input
                  id="group-name-input"
                  type="text"
                  autoFocus
                  value={groupName}
                  onChange={(e) => {
                    setGroupName(e.target.value);
                    if (createError) setCreateError('');
                  }}
                  placeholder="例：TOEIC 600点対策"
                  maxLength={LIMITS.BOOK_TITLE_MAX}
                  className="w-full h-12 px-4 rounded-xl border border-slate-200 text-[15px] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
                />
                {createError && (
                  <p className="text-xs font-medium text-red-500">{createError}</p>
                )}
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-5 py-2.5 rounded-full text-sm font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-full bg-[#FF7A00] text-white text-sm font-bold hover:bg-[#ea6c00] disabled:opacity-50 cursor-pointer"
                >
                  作成する
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
