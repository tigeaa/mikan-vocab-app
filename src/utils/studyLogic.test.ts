import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLast7DaysChart,
  computeMasteryCounts,
  computeNextMastery,
  computeProgressPercent,
  computeStreakDays,
  formatStudyDuration,
  generateFourChoices,
  getTypingButtonMode,
  matchesTypingAnswer,
  parseCsvWords,
  selectSessionWords,
} from './studyLogic';
import type { DailyLog, VocabWord } from '../types';

function makeWord(overrides: Partial<VocabWord> & { id: string }): VocabWord {
  const now = '2026-12-29T00:00:00.000Z';
  return {
    ownerId: 'u1',
    bookId: 'b1',
    lessonId: 'l1',
    english: `word_${overrides.id}`,
    japanese: `意味_${overrides.id}`,
    mastery: 'unlearned',
    isBookmarked: false,
    correctCount: 0,
    incorrectCount: 0,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

test('おまかせ priority order: unlearned -> weak -> vague -> almost -> mastered', () => {
  const words: VocabWord[] = [
    makeWord({ id: '5', mastery: 'mastered' }),
    makeWord({ id: '3', mastery: 'vague' }),
    makeWord({ id: '1', mastery: 'unlearned' }),
    makeWord({ id: '4', mastery: 'almost' }),
    makeWord({ id: '2', mastery: 'weak' }),
  ];
  const selected = selectSessionWords(words, 'auto', 5);
  assert.deepEqual(
    selected.map((w) => w.mastery),
    ['unlearned', 'weak', 'vague', 'almost', 'mastered']
  );
});

test('selectSessionWords filters saved/bookmarked words and respects limit', () => {
  const words: VocabWord[] = [
    makeWord({ id: 'a', isBookmarked: true, mastery: 'weak' }),
    makeWord({ id: 'b', isBookmarked: false, mastery: 'unlearned' }),
    makeWord({ id: 'c', isBookmarked: true, mastery: 'unlearned' }),
  ];
  assert.deepEqual(
    selectSessionWords(words, 'saved', 10).map((w) => w.id),
    ['c', 'a']
  );
  assert.equal(selectSessionWords(words, 'saved', 1).length, 1);
});

test('computeNextMastery leaves word unchanged on skip and marks weak on timeout/incorrect', () => {
  assert.equal(computeNextMastery('unlearned', 'skip'), 'unlearned');
  assert.equal(computeNextMastery('vague', 'skip'), 'vague');
  assert.equal(computeNextMastery('mastered', 'timeout'), 'weak');
  assert.equal(computeNextMastery('almost', 'incorrect'), 'weak');
  assert.equal(computeNextMastery('unlearned', 'correct'), 'mastered');
  assert.equal(computeNextMastery('weak', 'correct'), 'vague');
  assert.equal(computeNextMastery('vague', 'correct'), 'almost');
  assert.equal(computeNextMastery('almost', 'correct'), 'mastered');
});

test('generateFourChoices always includes exact target once and 4 unique labels', () => {
  const words = [
    makeWord({ id: '1', english: 'experience', japanese: '経験' }),
    makeWord({ id: '2', english: 'search', japanese: '探索' }),
    makeWord({ id: '3', english: 'nurse', japanese: '看護師' }),
    makeWord({ id: '4', english: 'refuse', japanese: '拒否' }),
    makeWord({ id: '5', english: 'activity', japanese: '活動' }),
  ];
  const choices = generateFourChoices(words[0], words, [], 'en_ja', () => 0.35);
  assert.equal(choices.length, 4);
  assert.equal(choices.filter((c) => c.isCorrect).length, 1);
  assert.equal(new Set(choices.map((c) => c.label)).size, 4);
});

test('parseCsvWords handles BOM, header row, quotes, and empty lines', () => {
  const csv = `\uFEFFenglish,japanese\n"experience","経験, 体験"\n\nactivity,活動\n`;
  const parsed = parseCsvWords(csv);
  assert.deepEqual(parsed, [
    { english: 'experience', japanese: '経験, 体験' },
    { english: 'activity', japanese: '活動' },
  ]);
});

test('typing helpers match case-insensitively and toggle button label', () => {
  assert.equal(getTypingButtonMode('', false), 'hint');
  assert.equal(getTypingButtonMode('', true), 'answer');
  assert.equal(getTypingButtonMode('a', false), 'answer');
  assert.equal(matchesTypingAnswer(' Activity ', 'activity'), true);
  assert.equal(matchesTypingAnswer('act', 'activity'), false);
});

test('mastery counts and progress percent compute accurately', () => {
  const words = [
    makeWord({ id: '1', mastery: 'mastered', isBookmarked: true }),
    makeWord({ id: '2', mastery: 'unlearned' }),
  ];
  const counts = computeMasteryCounts(words);
  assert.equal(counts.total, 2);
  assert.equal(counts.mastered, 1);
  assert.equal(counts.unlearned, 1);
  assert.equal(counts.saved, 1);
  assert.equal(computeProgressPercent(words), 50);
});

test('streak and 7-day chart calculate consecutive days properly', () => {
  const today = new Date(2026, 11, 29);
  const logs: DailyLog[] = [
    { dateKey: '2026-12-27', wordsStudied: 20, correctCount: 15, studySeconds: 180, updatedAt: '' },
    { dateKey: '2026-12-28', wordsStudied: 35, correctCount: 30, studySeconds: 240, updatedAt: '' },
    { dateKey: '2026-12-29', wordsStudied: 12, correctCount: 10, studySeconds: 120, updatedAt: '' },
  ];
  assert.equal(computeStreakDays(logs, today), 3);
  const chart = buildLast7DaysChart(logs, today);
  assert.equal(chart.length, 7);
  assert.equal(chart[6].isToday, true);
  assert.equal(chart[6].count, 12);
  assert.deepEqual(formatStudyDuration(3665), { hours: 1, minutes: 1, seconds: 5 });
});
