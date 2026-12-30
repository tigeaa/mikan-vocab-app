export type MasteryLevel = 'unlearned' | 'weak' | 'vague' | 'almost' | 'mastered';

export type StudyMode = 'four_choice' | 'card' | 'typing';

export type QuestionFormat = 'en_ja' | 'ja_en' | 'listening';

export type TargetFilter =
  | 'auto'
  | 'saved'
  | 'unlearned'
  | 'weak'
  | 'vague'
  | 'almost'
  | 'mastered';

export type CoverTheme = 'blue' | 'indigo' | 'rose' | 'emerald' | 'amber' | 'slate';

export type BottomTab = 'books' | 'stats' | 'mypage';

export const LIMITS = {
  DISPLAY_NAME_MAX: 80,
  BOOK_TITLE_MAX: 100,
  LESSON_TITLE_MAX: 100,
  WORD_TEXT_MAX: 200,
  DAILY_GOAL_MIN: 1,
  DAILY_GOAL_MAX: 1000,
  TIMER_MIN: 3,
  TIMER_MAX: 120,
  TYPING_COUNT_MIN: 1,
  TYPING_COUNT_MAX: 50,
  WORDS_PER_SESSION_MIN: 1,
  WORDS_PER_SESSION_MAX: 100,
} as const;

export interface StudySettings {
  fourChoiceTimeSec: number;
  ankiSheetEnabled: boolean;
  cardTimeSec: number;
  cardAutoShowMeaning: boolean;
  typingQuestionsPerSet: number;
  wordsPerSession: number;
}

export interface UserProfile extends StudySettings {
  ownerId: string;
  displayName: string;
  email?: string;
  dailyGoal: number;
  defaultMode: StudyMode;
  defaultFormat: QuestionFormat;
  onboardingCompleted: boolean;
  totalStudySeconds: number;
  createdAt: string;
  updatedAt: string;
}

export interface VocabBook {
  id: string;
  ownerId: string;
  title: string;
  coverTheme: CoverTheme;
  isFavorite: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface VocabLesson {
  id: string;
  ownerId: string;
  bookId: string;
  lessonNumber: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface VocabWord {
  id: string;
  ownerId: string;
  bookId: string;
  lessonId: string;
  english: string;
  japanese: string;
  mastery: MasteryLevel;
  isBookmarked: boolean;
  correctCount: number;
  incorrectCount: number;
  lastStudiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyLog {
  dateKey: string; // YYYY-MM-DD
  wordsStudied: number;
  correctCount: number;
  studySeconds: number;
  updatedAt: string;
}

export interface MasteryCounts {
  unlearned: number;
  weak: number;
  vague: number;
  almost: number;
  mastered: number;
  saved: number;
  total: number;
}

export interface SessionConfig {
  bookId: string;
  lessonId: string | 'all_bookmarks';
  filter: TargetFilter;
  mode: StudyMode;
  format: QuestionFormat;
}

export interface SessionAnswerRecord {
  wordId: string;
  previousMastery: MasteryLevel;
  nextMastery: MasteryLevel;
  outcome: 'correct' | 'incorrect' | 'timeout' | 'skip';
}

export interface SessionResult {
  bookId: string;
  lessonId: string | 'all_bookmarks';
  lessonTitle: string;
  mode: StudyMode;
  format: QuestionFormat;
  filter: TargetFilter;
  records: SessionAnswerRecord[];
  beforeCounts: MasteryCounts;
  afterCounts: MasteryCounts;
  elapsedSeconds: number;
  todayStudiedAfter: number;
  dailyGoal: number;
}

export const DEFAULT_SETTINGS: StudySettings = {
  fourChoiceTimeSec: 10,
  ankiSheetEnabled: false,
  cardTimeSec: 10,
  cardAutoShowMeaning: false,
  typingQuestionsPerSet: 5,
  wordsPerSession: 10,
};

export const MASTERY_LABELS: Record<MasteryLevel, string> = {
  unlearned: '未学習',
  weak: '苦手',
  vague: 'うろ覚え',
  almost: 'ほぼ覚えた',
  mastered: '完璧',
};

export const MASTERY_COLORS: Record<MasteryLevel, string> = {
  unlearned: '#E5E7EB',
  weak: '#60A5FA',
  vague: '#A3E635',
  almost: '#6EE7A8',
  mastered: '#00A843',
};

export const FILTER_OPTIONS: { id: TargetFilter; label: string; dotColor: string }[] = [
  { id: 'auto', label: 'おまかせ', dotColor: '#FF7A00' },
  { id: 'saved', label: '保存済み', dotColor: '#F59E0B' },
  { id: 'unlearned', label: '未学習', dotColor: '#E5E7EB' },
  { id: 'weak', label: '苦手', dotColor: '#60A5FA' },
  { id: 'vague', label: 'うろ覚え', dotColor: '#A3E635' },
  { id: 'almost', label: 'ほぼ覚えた', dotColor: '#6EE7A8' },
  { id: 'mastered', label: '完璧', dotColor: '#00A843' },
];

export const MODE_LABELS: Record<StudyMode, string> = {
  four_choice: '4択',
  card: 'カード',
  typing: 'タイピング',
};

export const FORMAT_LABELS: Record<QuestionFormat, string> = {
  en_ja: '英日',
  ja_en: '日英',
  listening: 'リスニング',
};
