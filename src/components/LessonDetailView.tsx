import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type { VocabLesson, VocabWord } from '../types';
import { LIMITS, MASTERY_COLORS, MASTERY_LABELS } from '../types';
import { speakEnglish } from '../utils/speech';
import { parseCsvWords } from '../utils/studyLogic';

interface LessonDetailViewProps {
  lesson: VocabLesson;
  words: VocabWord[];
  onBack: () => void;
  onStartLesson: () => void;
  onAddWord: (english: string, japanese: string) => void;
  onUpdateWord: (wordId: string, english: string, japanese: string) => void;
  onDeleteWord: (wordId: string) => void;
  onToggleBookmark: (wordId: string) => void;
  onImportWords: (pairs: { english: string; japanese: string }[]) => void;
}

export function LessonDetailView({
  lesson,
  words,
  onBack,
  onStartLesson,
  onAddWord,
  onUpdateWord,
  onDeleteWord,
  onToggleBookmark,
  onImportWords,
}: LessonDetailViewProps) {
  const [editingWord, setEditingWord] = useState<VocabWord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [english, setEnglish] = useState('');
  const [japanese, setJapanese] = useState('');
  const [formError, setFormError] = useState('');

  const [csvText, setCsvText] = useState('');
  const [csvMessage, setCsvMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openAdd = () => {
    setEditingWord(null);
    setEnglish('');
    setJapanese('');
    setFormError('');
    setShowAddModal(true);
  };

  const openEdit = (word: VocabWord) => {
    setEditingWord(word);
    setEnglish(word.english);
    setJapanese(word.japanese);
    setFormError('');
    setShowAddModal(true);
  };

  const handleSaveWord = (e: React.FormEvent) => {
    e.preventDefault();
    const eng = english.trim();
    const jpn = japanese.trim();
    if (!eng || !jpn) {
      setFormError('英単語と日本語訳の両方を入力してください。');
      return;
    }
    if (editingWord) {
      onUpdateWord(editingWord.id, eng, jpn);
    } else {
      onAddWord(eng, jpn);
    }
    setShowAddModal(false);
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setCsvText(content);
      const parsed = parseCsvWords(content);
      setCsvMessage(
        parsed.length > 0
          ? `${parsed.length}件の単語を読み込みました。「インポート」を押すと追加されます。`
          : '有効な「英語,日本語」の行が見つかりませんでした。'
      );
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleConfirmCsv = () => {
    const parsed = parseCsvWords(csvText);
    if (parsed.length === 0) {
      setCsvMessage('有効な「英語,日本語」形式の行がありません。');
      return;
    }
    onImportWords(parsed);
    setCsvText('');
    setCsvMessage('');
    setShowCsvModal(false);
  };

  return (
    <div className="min-h-screen bg-white pb-28">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="戻る"
              className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold text-slate-800 truncate">
                {lesson.title}
              </h1>
            </div>
          </div>
          <span className="text-xs font-bold text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            {words.length} 問
          </span>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-4 space-y-4">
        {/* Action Bar: Add Word / CSV Import / Start */}
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={openAdd}
            className="flex-1 min-w-[130px] h-11 px-4 rounded-full bg-[#FF7A00] text-white text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-[#ea6c00] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span>単語を追加</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCsvMessage('');
              setShowCsvModal(true);
            }}
            className="flex-1 min-w-[130px] h-11 px-4 rounded-full border border-slate-200 bg-white text-slate-700 text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>CSVインポート</span>
          </button>
          {words.length > 0 && (
            <button
              type="button"
              onClick={onStartLesson}
              className="h-11 px-5 rounded-full bg-orange-50 text-[#FF7A00] text-sm font-bold hover:bg-orange-100 cursor-pointer whitespace-nowrap"
            >
              このレッスンを学習
            </button>
          )}
        </div>

        {/* Word List */}
        {words.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-14 px-6 text-center space-y-3">
            <p className="text-sm text-slate-500">まだ単語が登録されていません。</p>
            <p className="text-xs text-slate-400">
              「単語を追加」または「CSVインポート」から追加してください。
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl bg-white overflow-hidden">
            {words.map((word) => (
              <div
                key={word.id}
                className="flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50/70 transition-colors"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: MASTERY_COLORS[word.mastery] }}
                  title={MASTERY_LABELS[word.mastery]}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800 text-[15px] break-words">
                      {word.english}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakEnglish(word.english)}
                      aria-label={`${word.english} を発音`}
                      className="text-slate-400 hover:text-[#FF7A00] p-1 rounded-full cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-sm text-slate-500 mt-0.5 break-words">
                    {word.japanese}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {MASTERY_LABELS[word.mastery]}
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(word.id)}
                    aria-label={word.isBookmarked ? `${word.english} の保存を解除` : `${word.english} を保存`}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-orange-50 cursor-pointer"
                  >
                    <Bookmark
                      className={`w-4 h-4 ${
                        word.isBookmarked ? 'text-[#FF7A00] fill-[#FF7A00]' : 'text-slate-300'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(word)}
                    aria-label={`${word.english} を編集`}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteWord(word.id)}
                    aria-label={`${word.english} を削除`}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Word Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-extrabold text-slate-800">
              {editingWord ? '単語を編集' : '単語を追加'}
            </h2>
            <form onSubmit={handleSaveWord} className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="word-en" className="text-sm font-bold text-slate-600 block">
                  英語
                </label>
                <input
                  id="word-en"
                  type="text"
                  autoFocus
                  value={english}
                  onChange={(e) => {
                    setEnglish(e.target.value);
                    setFormError('');
                  }}
                  maxLength={LIMITS.WORD_TEXT_MAX}
                  placeholder="例：experience"
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="word-ja" className="text-sm font-bold text-slate-600 block">
                  日本語
                </label>
                <input
                  id="word-ja"
                  type="text"
                  value={japanese}
                  onChange={(e) => {
                    setJapanese(e.target.value);
                    setFormError('');
                  }}
                  maxLength={LIMITS.WORD_TEXT_MAX}
                  placeholder="例：経験"
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
                />
              </div>
              {formError && <p className="text-xs font-medium text-red-500">{formError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 rounded-full text-sm font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#FF7A00] text-white text-sm font-bold hover:bg-[#ea6c00] cursor-pointer"
                >
                  {editingWord ? '更新' : '追加'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {showCsvModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-extrabold text-slate-800">CSVインポート</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              1行に「英単語,日本語訳」の形式で記述されたCSVファイルを選択するか、下に直接貼り付けてください（ヘッダー行は自動でスキップされます）。
            </p>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv,text/plain"
                onChange={handleCsvFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-11 rounded-xl border border-dashed border-[#FF7A00] bg-orange-50/50 text-[#FF7A00] text-sm font-bold hover:bg-orange-50 cursor-pointer flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>CSVファイルを選択</span>
              </button>
            </div>
            <div className="space-y-1">
              <label htmlFor="csv-textarea" className="text-xs font-bold text-slate-600 block">
                またはテキストで貼り付け
              </label>
              <textarea
                id="csv-textarea"
                rows={5}
                value={csvText}
                onChange={(e) => {
                  setCsvText(e.target.value);
                  setCsvMessage('');
                }}
                placeholder={'apple,りんご\nchallenge,挑戦\nexperience,経験'}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
              />
            </div>
            {csvMessage && <p className="text-xs font-bold text-[#FF7A00]">{csvMessage}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                className="px-5 py-2.5 rounded-full text-sm font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleConfirmCsv}
                className="px-6 py-2.5 rounded-full bg-[#FF7A00] text-white text-sm font-bold hover:bg-[#ea6c00] cursor-pointer"
              >
                インポート
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
