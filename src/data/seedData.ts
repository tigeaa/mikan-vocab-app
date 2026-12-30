import type { DailyLog, VocabBook, VocabLesson, VocabWord } from '../types';
import { getDateKey } from '../utils/studyLogic';

interface SeedWordPair {
  en: string;
  ja: string;
}

const BOOK1_LESSON1: SeedWordPair[] = [
  { en: 'experience', ja: '経験' },
  { en: 'activity', ja: '活動' },
  { en: 'search', ja: '探索' },
  { en: 'nurse', ja: '看護師' },
  { en: 'refuse', ja: '拒否' },
  { en: 'effort', ja: '努力' },
  { en: 'environment', ja: '環境' },
  { en: 'purpose', ja: '目的' },
  { en: 'opportunity', ja: '機会' },
  { en: 'result', ja: '結果' },
  { en: 'century', ja: '世紀' },
  { en: 'society', ja: '社会' },
];

const BOOK1_LESSON2: SeedWordPair[] = [
  { en: 'improve', ja: '改善する' },
  { en: 'discover', ja: '発見する' },
  { en: 'protect', ja: '保護する' },
  { en: 'provide', ja: '提供する' },
  { en: 'suggest', ja: '提案する' },
  { en: 'explain', ja: '説明する' },
  { en: 'consider', ja: '考慮する' },
  { en: 'include', ja: '含む' },
  { en: 'support', ja: '支える' },
  { en: 'create', ja: '創造する' },
];

const BOOK1_LESSON3: SeedWordPair[] = [
  { en: 'important', ja: '重要な' },
  { en: 'necessary', ja: '必要な' },
  { en: 'available', ja: '利用可能な' },
  { en: 'common', ja: '共通の' },
  { en: 'modern', ja: '現代の' },
  { en: 'possible', ja: '可能な' },
  { en: 'popular', ja: '人気のある' },
  { en: 'similar', ja: '似ている' },
  { en: 'useful', ja: '役に立つ' },
  { en: 'special', ja: '特別な' },
];

const BOOK2_LESSON1: SeedWordPair[] = [
  { en: 'economy', ja: '経済' },
  { en: 'government', ja: '政府' },
  { en: 'policy', ja: '政策' },
  { en: 'population', ja: '人口' },
  { en: 'technology', ja: '技術' },
  { en: 'resource', ja: '資源' },
  { en: 'research', ja: '研究' },
  { en: 'evidence', ja: '証拠' },
  { en: 'condition', ja: '条件・状態' },
  { en: 'benefit', ja: '利益・恩恵' },
];

const BOOK2_LESSON2: SeedWordPair[] = [
  { en: 'increase', ja: '増加する' },
  { en: 'reduce', ja: '減らす' },
  { en: 'require', ja: '必要とする' },
  { en: 'develop', ja: '発展させる' },
  { en: 'affect', ja: '影響を与える' },
  { en: 'compare', ja: '比較する' },
  { en: 'achieve', ja: '達成する' },
  { en: 'prevent', ja: '防ぐ' },
  { en: 'avoid', ja: '避ける' },
  { en: 'encourage', ja: '励ます' },
];

const BOOK3_LESSON1: SeedWordPair[] = [
  { en: 'schedule', ja: '予定' },
  { en: 'appointment', ja: '予約・約束' },
  { en: 'direction', ja: '方向・道案内' },
  { en: 'luggage', ja: '手荷物' },
  { en: 'receipt', ja: '領収書' },
  { en: 'available', ja: '空いている' },
  { en: 'recommend', ja: 'おすすめする' },
  { en: 'confirm', ja: '確認する' },
  { en: 'convenient', ja: '便利な' },
  { en: 'comfortable', ja: '快適な' },
];

export function createSeedDataset(ownerId: string): {
  books: VocabBook[];
  lessons: VocabLesson[];
  words: VocabWord[];
  dailyLogs: DailyLog[];
} {
  const now = new Date().toISOString();

  const books: VocabBook[] = [
    {
      id: 'book_basic_500',
      ownerId,
      title: '高校基礎英語 500',
      coverTheme: 'blue',
      isFavorite: true,
      order: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'book_common_test',
      ownerId,
      title: '大学入学 共通テスト',
      coverTheme: 'indigo',
      isFavorite: true,
      order: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'book_daily_conv',
      ownerId,
      title: '日常英会話フレーズ',
      coverTheme: 'rose',
      isFavorite: false,
      order: 2,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const lessons: VocabLesson[] = [
    {
      id: 'les_basic_1',
      ownerId,
      bookId: 'book_basic_500',
      lessonNumber: 1,
      title: '高校基礎英語 名詞①',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'les_basic_2',
      ownerId,
      bookId: 'book_basic_500',
      lessonNumber: 2,
      title: '高校基礎英語 動詞①',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'les_basic_3',
      ownerId,
      bookId: 'book_basic_500',
      lessonNumber: 3,
      title: '高校基礎英語 形容詞',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'les_common_1',
      ownerId,
      bookId: 'book_common_test',
      lessonNumber: 1,
      title: '共通テスト 社会・科学',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'les_common_2',
      ownerId,
      bookId: 'book_common_test',
      lessonNumber: 2,
      title: '共通テスト 重要動詞',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'les_daily_1',
      ownerId,
      bookId: 'book_daily_conv',
      lessonNumber: 1,
      title: '旅行・日常の表現',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const words: VocabWord[] = [];
  const pushPairs = (bookId: string, lessonId: string, prefix: string, pairs: SeedWordPair[]) => {
    pairs.forEach((pair, idx) => {
      words.push({
        id: `${prefix}_${idx + 1}`,
        ownerId,
        bookId,
        lessonId,
        english: pair.en,
        japanese: pair.ja,
        mastery: 'unlearned',
        isBookmarked: false,
        correctCount: 0,
        incorrectCount: 0,
        createdAt: now,
        updatedAt: now,
      });
    });
  };

  pushPairs('book_basic_500', 'les_basic_1', 'wb1_1', BOOK1_LESSON1);
  pushPairs('book_basic_500', 'les_basic_2', 'wb1_2', BOOK1_LESSON2);
  pushPairs('book_basic_500', 'les_basic_3', 'wb1_3', BOOK1_LESSON3);
  pushPairs('book_common_test', 'les_common_1', 'wb2_1', BOOK2_LESSON1);
  pushPairs('book_common_test', 'les_common_2', 'wb2_2', BOOK2_LESSON2);
  pushPairs('book_daily_conv', 'les_daily_1', 'wb3_1', BOOK3_LESSON1);

  // Give the user a tiny bit of starting history in demo/new local view?
  // Keep clean 0% mastery per spec ("表紙画像＋進捗率バッジ（例：0%）")!
  // Create empty dailyLogs array so charts render real user activity accurately.
  const today = new Date();
  const dailyLogs: DailyLog[] = [
    {
      dateKey: getDateKey(today),
      wordsStudied: 0,
      correctCount: 0,
      studySeconds: 0,
      updatedAt: now,
    },
  ];

  return { books, lessons, words, dailyLogs };
}
