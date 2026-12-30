import { useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, Play, Search, Volume2 } from 'lucide-react';
import type { VocabBook, VocabWord } from '../types';
import { MASTERY_COLORS, MASTERY_LABELS } from '../types';
import { speakEnglish } from '../utils/speech';

interface BookmarksViewProps {
  books: VocabBook[];
  words: VocabWord[];
  onBack: () => void;
  onToggleBookmark: (wordId: string) => void;
  onStudyBookmarks: () => void;
}

export function BookmarksView({
  books,
  words,
  onBack,
  onToggleBookmark,
  onStudyBookmarks,
}: BookmarksViewProps) {
  const [query, setQuery] = useState('');

  const bookmarked = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter(
      (w) =>
        w.isBookmarked &&
        (!q ||
          w.english.toLowerCase().includes(q) ||
          w.japanese.toLowerCase().includes(q))
    );
  }, [words, query]);

  return (
    <div className="min-h-screen bg-white pb-24">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label="戻る"
              className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-extrabold text-slate-800">すべてのブックマーク</h1>
          </div>
          <span className="text-xs font-bold text-slate-400 tabular-nums">
            {bookmarked.length} 問
          </span>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="保存した単語を検索"
            aria-label="保存した単語を検索"
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/40"
          />
        </div>

        {bookmarked.length > 0 && (
          <button
            type="button"
            onClick={onStudyBookmarks}
            className="w-full py-3.5 rounded-2xl bg-[#FF7A00] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_3px_0_#E06A00] hover:bg-[#f27300] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>ブックマークを復習する</span>
          </button>
        )}

        {bookmarked.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-14 text-center space-y-2">
            <p className="text-sm font-medium text-slate-500">保存済みの単語はありません</p>
            <p className="text-xs text-slate-400">
              学習画面の右下のブックマークアイコンから追加できます。
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl bg-white overflow-hidden">
            {bookmarked.map((w) => {
              const book = books.find((b) => b.id === w.bookId);
              return (
                <div key={w.id} className="flex items-center gap-3 px-4 py-3.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: MASTERY_COLORS[w.mastery] }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-800">{w.english}</span>
                      <button
                        type="button"
                        onClick={() => speakEnglish(w.english)}
                        aria-label={`${w.english} を発音`}
                        className="text-slate-400 hover:text-[#FF7A00] p-1 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-sm text-slate-500">{w.japanese}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {book?.title ?? ''} · {MASTERY_LABELS[w.mastery]}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(w.id)}
                    aria-label={`${w.english} のブックマークを解除`}
                    className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-orange-50 cursor-pointer shrink-0"
                  >
                    <Bookmark className="w-5 h-5 text-[#FF7A00] fill-[#FF7A00]" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
