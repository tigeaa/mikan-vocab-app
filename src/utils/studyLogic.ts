import type {
  DailyLog,
  MasteryCounts,
  MasteryLevel,
  QuestionFormat,
  TargetFilter,
  VocabWord,
} from '../types';

/**
 * Priority order for 「おまかせ」 mode:
 * 未学習 -> 苦手 -> うろ覚え -> ほぼ覚えた -> 完璧
 */
export const MASTERY_PRIORITY: Record<MasteryLevel, number> = {
  unlearned: 0,
  weak: 1,
  vague: 2,
  almost: 3,
  mastered: 4,
};

export const MASTERY_LADDER: MasteryLevel[] = [
  'unlearned',
  'weak',
  'vague',
  'almost',
  'mastered',
];

export function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function getDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function computeMasteryCounts(words: VocabWord[]): MasteryCounts {
  const counts: MasteryCounts = {
    unlearned: 0,
    weak: 0,
    vague: 0,
    almost: 0,
    mastered: 0,
    saved: 0,
    total: words.length,
  };
  for (const w of words) {
    counts[w.mastery] += 1;
    if (w.isBookmarked) {
      counts.saved += 1;
    }
  }
  return counts;
}

export function computeProgressPercent(words: VocabWord[]): number {
  if (words.length === 0) return 0;
  let score = 0;
  for (const w of words) {
    if (w.mastery === 'mastered') score += 1;
    else if (w.mastery === 'almost') score += 0.75;
    else if (w.mastery === 'vague') score += 0.4;
    else if (w.mastery === 'weak') score += 0.1;
  }
  return Math.round((score / words.length) * 100);
}

/**
 * Computes mastered-only progress percent for Lesson/Result rings where exact
 * mastery ratio is displayed.
 */
export function computeMasteredPercent(words: VocabWord[]): number {
  if (words.length === 0) return 0;
  const mastered = words.filter((w) => w.mastery === 'mastered').length;
  return Math.round((mastered / words.length) * 100);
}

export function filterWordsByTarget(words: VocabWord[], filter: TargetFilter): VocabWord[] {
  if (filter === 'auto') {
    return [...words];
  }
  if (filter === 'saved') {
    return words.filter((w) => w.isBookmarked);
  }
  return words.filter((w) => w.mastery === filter);
}

/**
 * Selects words for a study session obeying the 「おまかせ」 priority order:
 * 未学習 -> 苦手 -> うろ覚え -> ほぼ覚えた -> 完璧
 * Within the same mastery bucket, older lastStudiedAt comes first.
 */
export function selectSessionWords(
  words: VocabWord[],
  filter: TargetFilter,
  count: number
): VocabWord[] {
  const pool = filterWordsByTarget(words, filter);
  const sorted = [...pool].sort((a, b) => {
    const prioDiff = MASTERY_PRIORITY[a.mastery] - MASTERY_PRIORITY[b.mastery];
    if (prioDiff !== 0) return prioDiff;
    const timeA = a.lastStudiedAt ? Date.parse(a.lastStudiedAt) : 0;
    const timeB = b.lastStudiedAt ? Date.parse(b.lastStudiedAt) : 0;
    if (timeA !== timeB) return timeA - timeB;
    return a.createdAt.localeCompare(b.createdAt);
  });
  return sorted.slice(0, Math.max(0, count));
}

export function computeNextMastery(
  current: MasteryLevel,
  outcome: 'correct' | 'incorrect' | 'timeout' | 'skip'
): MasteryLevel {
  if (outcome === 'skip') {
    return current;
  }
  if (outcome === 'incorrect' || outcome === 'timeout') {
    return 'weak';
  }
  // Correct answer promotes upward along the ladder
  switch (current) {
    case 'unlearned':
      return 'mastered';
    case 'weak':
      return 'vague';
    case 'vague':
      return 'almost';
    case 'almost':
      return 'mastered';
    case 'mastered':
      return 'mastered';
  }
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface FourChoiceOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

/**
 * Generates up to 4 unique answer options for a given target word.
 * Uses poolWords first, then fallbackPoolWords if needed to reach 4 choices.
 */
export function generateFourChoices(
  target: VocabWord,
  poolWords: VocabWord[],
  fallbackPoolWords: VocabWord[],
  format: QuestionFormat,
  rng: () => number = Math.random
): FourChoiceOption[] {
  const getAnswerText = (w: VocabWord) => (format === 'ja_en' ? w.english : w.japanese);
  const correctLabel = getAnswerText(target);
  const usedLabels = new Set<string>([correctLabel.toLowerCase()]);

  const candidates: VocabWord[] = [];
  for (const w of shuffleArray(poolWords, rng)) {
    if (w.id === target.id) continue;
    const text = getAnswerText(w).toLowerCase();
    if (!usedLabels.has(text)) {
      usedLabels.add(text);
      candidates.push(w);
    }
    if (candidates.length >= 3) break;
  }

  if (candidates.length < 3) {
    for (const w of shuffleArray(fallbackPoolWords, rng)) {
      if (w.id === target.id) continue;
      const text = getAnswerText(w).toLowerCase();
      if (!usedLabels.has(text)) {
        usedLabels.add(text);
        candidates.push(w);
      }
      if (candidates.length >= 3) break;
    }
  }

  const options: FourChoiceOption[] = [
    { id: target.id, label: correctLabel, isCorrect: true },
    ...candidates.map((w) => ({
      id: w.id,
      label: getAnswerText(w),
      isCorrect: false,
    })),
  ];

  return shuffleArray(options, rng);
}

/**
 * Parses CSV text (handles optional UTF-8 BOM, quoted values, and optional header row).
 */
export function parseCsvWords(raw: string): { english: string; japanese: string }[] {
  const cleaned = raw.replace(/^\uFEFF/, '');
  const lines = cleaned.split(/\r?\n/);
  const rows: { english: string; japanese: string }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cols = parseCsvLine(line);
    if (cols.length < 2) continue;
    const eng = cols[0].trim().slice(0, 200);
    const jpn = cols[1].trim().slice(0, 200);
    if (!eng || !jpn) continue;

    // Skip typical header row on line 0
    if (
      i === 0 &&
      /^(english|word|term|英語|単語)$/i.test(eng) &&
      /^(japanese|meaning|translation|日本語|意味|和訳)$/i.test(jpn)
    ) {
      continue;
    }

    rows.push({ english: eng, japanese: jpn });
  }

  return rows;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',' || ch === '\t') {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current);
  return result;
}

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function matchesTypingAnswer(input: string, target: string): boolean {
  const normalizedTarget = normalizeAnswer(target);
  if (!normalizedTarget) return false;
  return normalizeAnswer(input) === normalizedTarget;
}

export function getTypingButtonMode(
  inputValue: string,
  hintShown = false
): 'hint' | 'answer' {
  return inputValue.length > 0 || hintShown ? 'answer' : 'hint';
}

export function computeStreakDays(logs: DailyLog[], today: Date = new Date()): number {
  const studiedSet = new Set(
    logs.filter((l) => l.wordsStudied > 0).map((l) => l.dateKey)
  );
  if (studiedSet.size === 0) return 0;

  let streak = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  // Allow streak to start from today OR yesterday if today hasn't been studied yet
  if (!studiedSet.has(getDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!studiedSet.has(getDateKey(cursor))) return 0;
  }

  while (studiedSet.has(getDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function buildLast7DaysChart(
  logs: DailyLog[],
  today: Date = new Date()
): { dateKey: string; labelDate: string; labelDay: string; isToday: boolean; count: number }[] {
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  const map = new Map<string, number>();
  for (const log of logs) {
    map.set(log.dateKey, log.wordsStudied);
  }

  const out: {
    dateKey: string;
    labelDate: string;
    labelDay: string;
    isToday: boolean;
    count: number;
  }[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = getDateKey(d);
    const isToday = offset === 0;
    out.push({
      dateKey: key,
      labelDate: isToday ? '今日' : `${d.getMonth() + 1}/${d.getDate()}`,
      labelDay: weekdays[d.getDay()],
      isToday,
      count: map.get(key) ?? 0,
    });
  }

  return out;
}

export function formatStudyDuration(totalSeconds: number): {
  hours: number;
  minutes: number;
  seconds: number;
} {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return { hours, minutes, seconds };
}

export function isValidFirebaseId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
