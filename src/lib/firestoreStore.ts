import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createSeedDataset } from '../data/seedData';
import type {
  CoverTheme,
  DailyLog,
  MasteryLevel,
  StudySettings,
  UserProfile,
  VocabBook,
  VocabLesson,
  VocabWord,
} from '../types';
import { DEFAULT_SETTINGS, LIMITS } from '../types';
import { clampNumber } from '../utils/studyLogic';
import { db, handleFirestoreError, OperationType } from './firebase';

const LOCAL_STORAGE_KEY = 'mikan_vocab_local_state_v1';

export interface AppSnapshotData {
  profile: UserProfile;
  books: VocabBook[];
  lessons: VocabLesson[];
  words: VocabWord[];
  dailyLogs: DailyLog[];
}

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function createDefaultProfile(ownerId: string, displayName: string, email?: string): UserProfile {
  const now = new Date().toISOString();
  return {
    ownerId,
    displayName: displayName.slice(0, LIMITS.DISPLAY_NAME_MAX) || 'ゲストユーザー',
    email: email ? email.slice(0, 200) : undefined,
    dailyGoal: 30,
    defaultMode: 'four_choice',
    defaultFormat: 'en_ja',
    onboardingCompleted: false,
    ...DEFAULT_SETTINGS,
    totalStudySeconds: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export function loadLocalState(): AppSnapshotData | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppSnapshotData;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.books)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalState(data: AppSnapshotData): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function createInitialLocalState(skipOnboarding = false): AppSnapshotData {
  const ownerId = 'local_guest';
  const profile = createDefaultProfile(ownerId, '学習ユーザー');
  profile.onboardingCompleted = skipOnboarding;
  const seed = createSeedDataset(ownerId);
  return {
    profile,
    books: seed.books,
    lessons: seed.lessons,
    words: seed.words,
    dailyLogs: seed.dailyLogs,
  };
}

// ==========================================
// Firestore Cloud Sync Operations
// ==========================================

export async function loadUserCloudData(
  uid: string,
  displayName: string,
  email?: string,
  canWriteCloud = true
): Promise<AppSnapshotData> {
  const userPath = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    let profile: UserProfile;
    if (userSnap.exists()) {
      const d = userSnap.data();
      profile = {
        ownerId: uid,
        displayName: String(d.displayName || displayName || '学習ユーザー'),
        email: typeof d.email === 'string' ? d.email : email,
        dailyGoal: Number(d.dailyGoal ?? 30),
        defaultMode: d.defaultMode ?? 'four_choice',
        defaultFormat: d.defaultFormat ?? 'en_ja',
        onboardingCompleted: Boolean(d.onboardingCompleted),
        fourChoiceTimeSec: Number(d.fourChoiceTimeSec ?? DEFAULT_SETTINGS.fourChoiceTimeSec),
        ankiSheetEnabled: Boolean(d.ankiSheetEnabled),
        cardTimeSec: Number(d.cardTimeSec ?? DEFAULT_SETTINGS.cardTimeSec),
        cardAutoShowMeaning: Boolean(d.cardAutoShowMeaning),
        typingQuestionsPerSet: Number(d.typingQuestionsPerSet ?? DEFAULT_SETTINGS.typingQuestionsPerSet),
        wordsPerSession: Number(d.wordsPerSession ?? DEFAULT_SETTINGS.wordsPerSession),
        totalStudySeconds: Number(d.totalStudySeconds ?? 0),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    } else {
      profile = createDefaultProfile(uid, displayName || '学習ユーザー', email);
      if (canWriteCloud) {
        await setDoc(userRef, {
          ownerId: uid,
          displayName: profile.displayName,
          ...(email ? { email: email.slice(0, 200) } : {}),
          dailyGoal: profile.dailyGoal,
          defaultMode: profile.defaultMode,
          defaultFormat: profile.defaultFormat,
          onboardingCompleted: false,
          fourChoiceTimeSec: profile.fourChoiceTimeSec,
          ankiSheetEnabled: profile.ankiSheetEnabled,
          cardTimeSec: profile.cardTimeSec,
          cardAutoShowMeaning: profile.cardAutoShowMeaning,
          typingQuestionsPerSet: profile.typingQuestionsPerSet,
          wordsPerSession: profile.wordsPerSession,
          totalStudySeconds: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const booksCol = collection(db, 'users', uid, 'books');
    const lessonsCol = collection(db, 'users', uid, 'lessons');
    const wordsCol = collection(db, 'users', uid, 'words');
    const logsCol = collection(db, 'users', uid, 'dailyLogs');

    const [booksSnap, lessonsSnap, wordsSnap, logsSnap] = await Promise.all([
      getDocs(query(booksCol, where('ownerId', '==', uid), limit(100))),
      getDocs(query(lessonsCol, where('ownerId', '==', uid), limit(300))),
      getDocs(query(wordsCol, where('ownerId', '==', uid), limit(1500))),
      getDocs(query(logsCol, where('ownerId', '==', uid), limit(90))),
    ]);

    let books: VocabBook[] = booksSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(d.ownerId),
        title: String(d.title),
        coverTheme: (d.coverTheme as CoverTheme) || 'blue',
        isFavorite: Boolean(d.isFavorite),
        order: Number(d.order ?? 0),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });

    let lessons: VocabLesson[] = lessonsSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(d.ownerId),
        bookId: String(d.bookId),
        lessonNumber: Number(d.lessonNumber ?? 1),
        title: String(d.title),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });

    let words: VocabWord[] = wordsSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(d.ownerId),
        bookId: String(d.bookId),
        lessonId: String(d.lessonId),
        english: String(d.english),
        japanese: String(d.japanese),
        mastery: (d.mastery as MasteryLevel) || 'unlearned',
        isBookmarked: Boolean(d.isBookmarked),
        correctCount: Number(d.correctCount ?? 0),
        incorrectCount: Number(d.incorrectCount ?? 0),
        lastStudiedAt: typeof d.lastStudiedAt === 'string' ? d.lastStudiedAt : undefined,
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });

    const dailyLogs: DailyLog[] = logsSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        dateKey: String(d.dateKey || docSnap.id),
        wordsStudied: Number(d.wordsStudied ?? 0),
        correctCount: Number(d.correctCount ?? 0),
        studySeconds: Number(d.studySeconds ?? 0),
        updatedAt: tsToIso(d.updatedAt),
      };
    });

    // Seed starter books once if the user is brand new (no profile existed yet)
    if (!userSnap.exists() && books.length === 0 && canWriteCloud) {
      const seed = createSeedDataset(uid);
      // Sequential commits so Firestore exists() rules see parent books -> lessons -> words
      const bookBatch = writeBatch(db);
      for (const b of seed.books) {
        bookBatch.set(doc(db, 'users', uid, 'books', b.id), {
          ownerId: uid,
          title: b.title,
          coverTheme: b.coverTheme,
          isFavorite: b.isFavorite,
          order: b.order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await bookBatch.commit();

      const lessonBatch = writeBatch(db);
      for (const l of seed.lessons) {
        lessonBatch.set(doc(db, 'users', uid, 'lessons', l.id), {
          ownerId: uid,
          bookId: l.bookId,
          lessonNumber: l.lessonNumber,
          title: l.title,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await lessonBatch.commit();

      const wordBatch = writeBatch(db);
      for (const w of seed.words) {
        wordBatch.set(doc(db, 'users', uid, 'words', w.id), {
          ownerId: uid,
          bookId: w.bookId,
          lessonId: w.lessonId,
          english: w.english,
          japanese: w.japanese,
          mastery: w.mastery,
          isBookmarked: w.isBookmarked,
          correctCount: w.correctCount,
          incorrectCount: w.incorrectCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await wordBatch.commit();

      books = seed.books;
      lessons = seed.lessons;
      words = seed.words;
    }

    books.sort((a, b) => a.order - b.order);
    lessons.sort((a, b) => a.lessonNumber - b.lessonNumber);

    return { profile, books, lessons, words, dailyLogs };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function cloudUpdateProfile(
  uid: string,
  patch: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'dailyGoal'
      | 'defaultMode'
      | 'defaultFormat'
      | 'onboardingCompleted'
      | 'totalStudySeconds'
    > &
      StudySettings
  >
): Promise<void> {
  const path = `users/${uid}`;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.displayName !== undefined) cleanPatch.displayName = patch.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX);
  if (patch.dailyGoal !== undefined) cleanPatch.dailyGoal = clampNumber(patch.dailyGoal, LIMITS.DAILY_GOAL_MIN, LIMITS.DAILY_GOAL_MAX);
  if (patch.defaultMode !== undefined) cleanPatch.defaultMode = patch.defaultMode;
  if (patch.defaultFormat !== undefined) cleanPatch.defaultFormat = patch.defaultFormat;
  if (patch.onboardingCompleted !== undefined) cleanPatch.onboardingCompleted = patch.onboardingCompleted;
  if (patch.fourChoiceTimeSec !== undefined) cleanPatch.fourChoiceTimeSec = clampNumber(patch.fourChoiceTimeSec, LIMITS.TIMER_MIN, LIMITS.TIMER_MAX);
  if (patch.ankiSheetEnabled !== undefined) cleanPatch.ankiSheetEnabled = patch.ankiSheetEnabled;
  if (patch.cardTimeSec !== undefined) cleanPatch.cardTimeSec = clampNumber(patch.cardTimeSec, LIMITS.TIMER_MIN, LIMITS.TIMER_MAX);
  if (patch.cardAutoShowMeaning !== undefined) cleanPatch.cardAutoShowMeaning = patch.cardAutoShowMeaning;
  if (patch.typingQuestionsPerSet !== undefined) cleanPatch.typingQuestionsPerSet = clampNumber(patch.typingQuestionsPerSet, LIMITS.TYPING_COUNT_MIN, LIMITS.TYPING_COUNT_MAX);
  if (patch.wordsPerSession !== undefined) cleanPatch.wordsPerSession = clampNumber(patch.wordsPerSession, LIMITS.WORDS_PER_SESSION_MIN, LIMITS.WORDS_PER_SESSION_MAX);
  if (patch.totalStudySeconds !== undefined) cleanPatch.totalStudySeconds = Math.max(0, Math.round(patch.totalStudySeconds));

  try {
    await updateDoc(doc(db, 'users', uid), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudCreateBookWithLesson(
  uid: string,
  book: VocabBook,
  lesson: VocabLesson
): Promise<void> {
  const path = `users/${uid}/books/${book.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'books', book.id), {
      ownerId: uid,
      title: book.title.slice(0, LIMITS.BOOK_TITLE_MAX),
      coverTheme: book.coverTheme,
      isFavorite: book.isFavorite,
      order: Math.max(0, Math.round(book.order)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users', uid, 'lessons', lesson.id), {
      ownerId: uid,
      bookId: book.id,
      lessonNumber: lesson.lessonNumber,
      title: lesson.title.slice(0, LIMITS.LESSON_TITLE_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateBook(
  uid: string,
  bookId: string,
  patch: Partial<Pick<VocabBook, 'title' | 'isFavorite' | 'coverTheme' | 'order'>>
): Promise<void> {
  const path = `users/${uid}/books/${bookId}`;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) cleanPatch.title = patch.title.slice(0, LIMITS.BOOK_TITLE_MAX);
  if (patch.isFavorite !== undefined) cleanPatch.isFavorite = patch.isFavorite;
  if (patch.coverTheme !== undefined) cleanPatch.coverTheme = patch.coverTheme;
  if (patch.order !== undefined) cleanPatch.order = Math.max(0, Math.round(patch.order));

  try {
    await updateDoc(doc(db, 'users', uid, 'books', bookId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteBookCascade(
  uid: string,
  bookId: string,
  lessonIds: string[],
  wordIds: string[]
): Promise<void> {
  const path = `users/${uid}/books/${bookId}`;
  try {
    const chunkSize = 400;
    const refs = [
      ...wordIds.map((id) => doc(db, 'users', uid, 'words', id)),
      ...lessonIds.map((id) => doc(db, 'users', uid, 'lessons', id)),
      doc(db, 'users', uid, 'books', bookId),
    ];
    for (let i = 0; i < refs.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const r of refs.slice(i, i + chunkSize)) {
        batch.delete(r);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudCreateLesson(uid: string, lesson: VocabLesson): Promise<void> {
  const path = `users/${uid}/lessons/${lesson.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'lessons', lesson.id), {
      ownerId: uid,
      bookId: lesson.bookId,
      lessonNumber: lesson.lessonNumber,
      title: lesson.title.slice(0, LIMITS.LESSON_TITLE_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudCreateWords(uid: string, words: VocabWord[]): Promise<void> {
  if (words.length === 0) return;
  const path = `users/${uid}/words`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < words.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const w of words.slice(i, i + chunkSize)) {
        batch.set(doc(db, 'users', uid, 'words', w.id), {
          ownerId: uid,
          bookId: w.bookId,
          lessonId: w.lessonId,
          english: w.english.slice(0, LIMITS.WORD_TEXT_MAX),
          japanese: w.japanese.slice(0, LIMITS.WORD_TEXT_MAX),
          mastery: w.mastery,
          isBookmarked: w.isBookmarked,
          correctCount: w.correctCount,
          incorrectCount: w.incorrectCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateWord(
  uid: string,
  wordId: string,
  patch: Partial<
    Pick<
      VocabWord,
      | 'english'
      | 'japanese'
      | 'mastery'
      | 'isBookmarked'
      | 'correctCount'
      | 'incorrectCount'
      | 'lastStudiedAt'
    >
  >
): Promise<void> {
  const path = `users/${uid}/words/${wordId}`;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.english !== undefined) cleanPatch.english = patch.english.slice(0, LIMITS.WORD_TEXT_MAX);
  if (patch.japanese !== undefined) cleanPatch.japanese = patch.japanese.slice(0, LIMITS.WORD_TEXT_MAX);
  if (patch.mastery !== undefined) cleanPatch.mastery = patch.mastery;
  if (patch.isBookmarked !== undefined) cleanPatch.isBookmarked = patch.isBookmarked;
  if (patch.correctCount !== undefined) cleanPatch.correctCount = Math.max(0, Math.round(patch.correctCount));
  if (patch.incorrectCount !== undefined) cleanPatch.incorrectCount = Math.max(0, Math.round(patch.incorrectCount));
  if (patch.lastStudiedAt !== undefined) cleanPatch.lastStudiedAt = patch.lastStudiedAt.slice(0, 64);

  try {
    await updateDoc(doc(db, 'users', uid, 'words', wordId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteWord(uid: string, wordId: string): Promise<void> {
  const path = `users/${uid}/words/${wordId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'words', wordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudCommitSessionResults(
  uid: string,
  updatedWords: VocabWord[],
  dailyLog: DailyLog,
  totalStudySeconds: number
): Promise<void> {
  const path = `users/${uid}/dailyLogs/${dailyLog.dateKey}`;
  try {
    const batch = writeBatch(db);
    for (const w of updatedWords) {
      batch.update(doc(db, 'users', uid, 'words', w.id), {
        mastery: w.mastery,
        isBookmarked: w.isBookmarked,
        correctCount: w.correctCount,
        incorrectCount: w.incorrectCount,
        ...(w.lastStudiedAt ? { lastStudiedAt: w.lastStudiedAt.slice(0, 64) } : {}),
        updatedAt: serverTimestamp(),
      });
    }

    const logRef = doc(db, 'users', uid, 'dailyLogs', dailyLog.dateKey);
    const logSnap = await getDoc(logRef);
    if (logSnap.exists()) {
      batch.update(logRef, {
        wordsStudied: Math.max(0, Math.round(dailyLog.wordsStudied)),
        correctCount: Math.max(0, Math.round(dailyLog.correctCount)),
        studySeconds: Math.min(86400, Math.max(0, Math.round(dailyLog.studySeconds))),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(logRef, {
        ownerId: uid,
        dateKey: dailyLog.dateKey,
        wordsStudied: Math.max(0, Math.round(dailyLog.wordsStudied)),
        correctCount: Math.max(0, Math.round(dailyLog.correctCount)),
        studySeconds: Math.min(86400, Math.max(0, Math.round(dailyLog.studySeconds))),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'users', uid), {
      totalStudySeconds: Math.max(0, Math.round(totalStudySeconds)),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudResetLearningHistory(
  uid: string,
  wordIds: string[],
  logDateKeys: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ops: (() => Promise<void>)[] = [];
    const chunkSize = 350;

    for (let i = 0; i < wordIds.length; i += chunkSize) {
      const slice = wordIds.slice(i, i + chunkSize);
      ops.push(async () => {
        const batch = writeBatch(db);
        for (const id of slice) {
          batch.update(doc(db, 'users', uid, 'words', id), {
            mastery: 'unlearned',
            correctCount: 0,
            incorrectCount: 0,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      });
    }

    for (let i = 0; i < logDateKeys.length; i += chunkSize) {
      const slice = logDateKeys.slice(i, i + chunkSize);
      ops.push(async () => {
        const batch = writeBatch(db);
        for (const key of slice) {
          batch.delete(doc(db, 'users', uid, 'dailyLogs', key));
        }
        await batch.commit();
      });
    }

    for (const op of ops) {
      await op();
    }
    await updateDoc(doc(db, 'users', uid), {
      totalStudySeconds: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
