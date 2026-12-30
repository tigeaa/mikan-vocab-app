import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AuthView } from './components/AuthView';
import { BookDetailView } from './components/BookDetailView';
import { BookmarksView } from './components/BookmarksView';
import { BottomNav } from './components/BottomNav';
import { DetailedSettingsModal } from './components/DetailedSettingsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { LessonDetailView } from './components/LessonDetailView';
import { LessonStartModal } from './components/LessonStartModal';
import { MyPageView } from './components/MyPageView';
import { OnboardingView } from './components/OnboardingView';
import { ResultView } from './components/ResultView';
import { StatsView } from './components/StatsView';
import { StudyView } from './components/StudyView';
import { WavySplash } from './components/WavySplash';
import { auth, testConnection } from './lib/firebase';
import {
  cloudCommitSessionResults,
  cloudCreateBookWithLesson,
  cloudCreateLesson,
  cloudCreateWords,
  cloudDeleteBookCascade,
  cloudDeleteWord,
  cloudResetLearningHistory,
  cloudUpdateBook,
  cloudUpdateProfile,
  cloudUpdateWord,
  createInitialLocalState,
  loadLocalState,
  loadUserCloudData,
  saveLocalState,
  type AppSnapshotData,
} from './lib/firestoreStore';
import type {
  BottomTab,
  CoverTheme,
  DailyLog,
  QuestionFormat,
  SessionAnswerRecord,
  SessionConfig,
  SessionResult,
  StudyMode,
  StudySettings,
  TargetFilter,
  VocabBook,
  VocabLesson,
  VocabWord,
} from './types';
import {
  computeMasteryCounts,
  generateSafeId,
  getDateKey,
  selectSessionWords,
} from './utils/studyLogic';

const COVER_THEMES: CoverTheme[] = ['blue', 'indigo', 'rose', 'emerald', 'amber', 'slate'];

type ScreenMode =
  | { type: 'home' }
  | { type: 'book'; bookId: string }
  | { type: 'lesson_detail'; bookId: string; lessonId: string }
  | { type: 'bookmarks' }
  | { type: 'study'; config: SessionConfig; words: VocabWord[] }
  | { type: 'result'; result: SessionResult };

function AppInner() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [splashDone, setSplashDone] = useState(autostart);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [dataReady, setDataReady] = useState(false);
  const [useGuestMode, setUseGuestMode] = useState(autostart);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [state, setState] = useState<AppSnapshotData | null>(null);
  const [activeTab, setActiveTab] = useState<BottomTab>('books');
  const [screen, setScreen] = useState<ScreenMode>({ type: 'home' });

  // Lesson start modal state
  const [lessonModalTarget, setLessonModalTarget] = useState<{
    bookId: string;
    lessonId: string | 'all_bookmarks';
  } | null>(null);
  const [startFilter, setStartFilter] = useState<TargetFilter>('auto');
  const [startMode, setStartMode] = useState<StudyMode>('four_choice');
  const [startFormat, setStartFormat] = useState<QuestionFormat>('en_ja');
  const [showDetailedSettings, setShowDetailedSettings] = useState(false);
  const [lastLessonByBook, setLastLessonByBook] = useState<Record<string, string>>({});

  const isCloudWritable = Boolean(firebaseUser && firebaseUser.emailVerified);

  // Brief wavy splash screen (skipped on ?autostart=1)
  useEffect(() => {
    if (splashDone) return;
    const t = window.setTimeout(() => setSplashDone(true), 1050);
    return () => window.clearTimeout(t);
  }, [splashDone]);

  // Test Firestore connection on mount
  useEffect(() => {
    testConnection();
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load either Firestore cloud state (for signed-in user) or localStorage state (for guest)
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    const load = async () => {
      if (firebaseUser) {
        setDataReady(false);
        const cloud = await loadUserCloudData(
          firebaseUser.uid,
          firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'ユーザー',
          firebaseUser.email || undefined,
          firebaseUser.emailVerified
        );
        if (!cancelled) {
          setState(cloud);
          setStartMode(cloud.profile.defaultMode);
          setStartFormat(cloud.profile.defaultFormat);
          setUseGuestMode(false);
          setDataReady(true);
        }
      } else if (useGuestMode) {
        const local = loadLocalState() ?? createInitialLocalState(autostart);
        saveLocalState(local);
        if (!cancelled) {
          setState(local);
          setStartMode(local.profile.defaultMode);
          setStartFormat(local.profile.defaultFormat);
          setDataReady(true);
        }
      } else {
        // Show Auth screen
        if (!cancelled) {
          setDataReady(true);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, useGuestMode, autostart]);

  // Helper to update local state & persist to localStorage when offline/guest
  const commitLocal = useCallback(
    (updater: (prev: AppSnapshotData) => AppSnapshotData) => {
      setState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (!firebaseUser || !firebaseUser.emailVerified) {
          saveLocalState(next);
        }
        return next;
      });
    },
    [firebaseUser]
  );

  // Onboarding complete
  const handleCompleteOnboarding = useCallback(
    async (prefs: {
      dailyGoal: number;
      defaultMode: StudyMode;
      defaultFormat: QuestionFormat;
    }) => {
      const now = new Date().toISOString();
      commitLocal((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...prefs,
          onboardingCompleted: true,
          updatedAt: now,
        },
      }));
      setStartMode(prefs.defaultMode);
      setStartFormat(prefs.defaultFormat);
      if (firebaseUser && isCloudWritable) {
        await cloudUpdateProfile(firebaseUser.uid, {
          ...prefs,
          onboardingCompleted: true,
        });
      }
    },
    [commitLocal, firebaseUser, isCloudWritable]
  );

  // Update detailed settings
  const handleUpdateSettings = useCallback(
    async (nextSettings: StudySettings) => {
      const now = new Date().toISOString();
      commitLocal((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...nextSettings, updatedAt: now },
      }));
      if (firebaseUser && isCloudWritable) {
        await cloudUpdateProfile(firebaseUser.uid, nextSettings);
      }
    },
    [commitLocal, firebaseUser, isCloudWritable]
  );

  // Update daily goal
  const handleUpdateGoal = useCallback(
    async (dailyGoal: number) => {
      const now = new Date().toISOString();
      commitLocal((prev) => ({
        ...prev,
        profile: { ...prev.profile, dailyGoal, updatedAt: now },
      }));
      if (firebaseUser && isCloudWritable) {
        await cloudUpdateProfile(firebaseUser.uid, { dailyGoal });
      }
    },
    [commitLocal, firebaseUser, isCloudWritable]
  );

  // Create group (only input: グループ名)
  const handleCreateGroup = useCallback(
    async (groupName: string) => {
      if (!state) return;
      const now = new Date().toISOString();
      const ownerId = firebaseUser?.uid ?? state.profile.ownerId;
      const bookId = generateSafeId('book');
      const lessonId = generateSafeId('les');
      const theme = COVER_THEMES[state.books.length % COVER_THEMES.length];

      const newBook: VocabBook = {
        id: bookId,
        ownerId,
        title: groupName,
        coverTheme: theme,
        isFavorite: false,
        order: state.books.length,
        createdAt: now,
        updatedAt: now,
      };
      const newLesson: VocabLesson = {
        id: lessonId,
        ownerId,
        bookId,
        lessonNumber: 1,
        title: `${groupName} ①`,
        createdAt: now,
        updatedAt: now,
      };

      commitLocal((prev) => ({
        ...prev,
        books: [...prev.books, newBook],
        lessons: [...prev.lessons, newLesson],
      }));
      if (firebaseUser && isCloudWritable) {
        await cloudCreateBookWithLesson(firebaseUser.uid, newBook, newLesson);
      }
    },
    [state, firebaseUser, isCloudWritable, commitLocal]
  );

  const handleToggleFavorite = useCallback(
    async (bookId: string) => {
      if (!state) return;
      const book = state.books.find((b) => b.id === bookId);
      if (!book) return;
      const nextFav = !book.isFavorite;
      const now = new Date().toISOString();
      commitLocal((prev) => ({
        ...prev,
        books: prev.books.map((b) =>
          b.id === bookId ? { ...b, isFavorite: nextFav, updatedAt: now } : b
        ),
      }));
      if (firebaseUser && isCloudWritable) {
        await cloudUpdateBook(firebaseUser.uid, bookId, { isFavorite: nextFav });
      }
    },
    [state, firebaseUser, isCloudWritable, commitLocal]
  );

  const handleDeleteBook = useCallback(
    async (bookId: string) => {
      if (!state) return;
      const lessonIds = state.lessons.filter((l) => l.bookId === bookId).map((l) => l.id);
      const wordIds = state.words.filter((w) => w.bookId === bookId).map((w) => w.id);
      commitLocal((prev) => ({
        ...prev,
        books: prev.books.filter((b) => b.id !== bookId),
        lessons: prev.lessons.filter((l) => l.bookId !== bookId),
        words: prev.words.filter((w) => w.bookId !== bookId),
      }));
      setScreen({ type: 'home' });
      if (firebaseUser && isCloudWritable) {
        await cloudDeleteBookCascade(firebaseUser.uid, bookId, lessonIds, wordIds);
      }
    },
    [state, firebaseUser, isCloudWritable, commitLocal]
  );

  const handleAddLesson = useCallback(
    async (bookId: string, title: string) => {
      if (!state) return;
      const now = new Date().toISOString();
      const ownerId = firebaseUser?.uid ?? state.profile.ownerId;
      const existing = state.lessons.filter((l) => l.bookId === bookId);
      const lessonNumber = existing.length + 1;
      const newLesson: VocabLesson = {
        id: generateSafeId('les'),
        ownerId,
        bookId,
        lessonNumber,
        title,
        createdAt: now,
        updatedAt: now,
      };
      commitLocal((prev) => ({
        ...prev,
        lessons: [...prev.lessons, newLesson],
      }));
      if (firebaseUser && isCloudWritable) {
        await cloudCreateLesson(firebaseUser.uid, newLesson);
      }
    },
    [state, firebaseUser, isCloudWritable, commitLocal]
  );

  const handleAddWord = useCallback(
    async (bookId: string, lessonId: string, english: string, japanese: string) => {
      if (!state) return;
      const now = new Date().toISOString();
      const ownerId = firebaseUser?.uid ?? state.profile.ownerId;
      const newWord: VocabWord = {
        id: generateSafeId('word'),
        ownerId,
        bookId,
        lessonId,
        english,
        japanese,
        mastery: 'unlearned',
        isBookmarked: false,
        correctCount: 0,
        incorrectCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      commitLocal((prev) => ({
        ...prev,
        words: [...prev.words, newWord],
      }));
      if (firebaseUser && isCloudWritable) {
        await cloudCreateWords(firebaseUser.uid, [newWord]);
      }
    },
    [state, firebaseUser, isCloudWritable, commitLocal]
  );

  const handleImportWords = useCallback(
    async (bookId: string, lessonId: string, pairs: { english: string; japanese: string }[]) => {
      if (!state || pairs.length === 0) return;
      const now = new Date().toISOString();
      const ownerId = firebaseUser?.uid ?? state.profile.ownerId;
      const created: VocabWord[] = pairs.map((p) => ({
        id: generateSafeId('word'),
        ownerId,
        bookId,
        lessonId,
        english: p.english,
        japanese: p.japanese,
        mastery: 'unlearned',
        isBookmarked: false,
        correctCount: 0,
        incorrectCount: 0,
        createdAt: now,
        updatedAt: now,
      }));
      commitLocal((prev) => ({
        ...prev,
        words: [...prev.words, ...created],
      }));
      if (firebaseUser && isCloudWritable) {
        await cloudCreateWords(firebaseUser.uid, created);
      }
    },
    [state, firebaseUser, isCloudWritable, commitLocal]
  );

  const handleUpdateWord = useCallback(
    async (wordId: string, english: string, japanese: string) => {
      const now = new Date().toISOString();
      commitLocal((prev) => ({
        ...prev,
        words: prev.words.map((w) =>
          w.id === wordId ? { ...w, english, japanese, updatedAt: now } : w
        ),
      }));
      if (firebaseUser && isCloudWritable) {
        await cloudUpdateWord(firebaseUser.uid, wordId, { english, japanese });
      }
    },
    [commitLocal, firebaseUser, isCloudWritable]
  );

  const handleDeleteWord = useCallback(
    async (wordId: string) => {
      commitLocal((prev) => ({
        ...prev,
        words: prev.words.filter((w) => w.id !== wordId),
      }));
      if (firebaseUser && isCloudWritable) {
        await cloudDeleteWord(firebaseUser.uid, wordId);
      }
    },
    [commitLocal, firebaseUser, isCloudWritable]
  );

  const handleToggleBookmark = useCallback(
    async (wordId: string) => {
      if (!state) return;
      const target = state.words.find((w) => w.id === wordId);
      if (!target) return;
      const nextFlag = !target.isBookmarked;
      const now = new Date().toISOString();

      commitLocal((prev) => ({
        ...prev,
        words: prev.words.map((w) =>
          w.id === wordId ? { ...w, isBookmarked: nextFlag, updatedAt: now } : w
        ),
      }));
      // Keep active study session card bookmark state immediately reflected too
      setScreen((prev) => {
        if (prev.type !== 'study') return prev;
        return {
          ...prev,
          words: prev.words.map((w) =>
            w.id === wordId ? { ...w, isBookmarked: nextFlag, updatedAt: now } : w
          ),
        };
      });

      if (firebaseUser && isCloudWritable) {
        await cloudUpdateWord(firebaseUser.uid, wordId, { isBookmarked: nextFlag });
      }
    },
    [state, commitLocal, firebaseUser, isCloudWritable]
  );

  // Start study session
  const launchSession = useCallback(
    (config: SessionConfig) => {
      if (!state) return;
      const pool =
        config.lessonId === 'all_bookmarks'
          ? state.words.filter((w) => w.isBookmarked)
          : state.words.filter((w) => w.lessonId === config.lessonId);

      const countLimit =
        config.mode === 'typing'
          ? state.profile.typingQuestionsPerSet
          : state.profile.wordsPerSession;

      const selected = selectSessionWords(pool, config.filter, countLimit);
      if (selected.length === 0) return;

      if (config.lessonId !== 'all_bookmarks') {
        setLastLessonByBook((prev) => ({
          ...prev,
          [config.bookId]: config.lessonId,
        }));
      }

      setLessonModalTarget(null);
      setScreen({ type: 'study', config, words: selected });
    },
    [state]
  );

  // Complete session & commit mastery updates + daily logs
  const handleCompleteSession = useCallback(
    async (records: SessionAnswerRecord[], elapsedSeconds: number) => {
      if (!state || screen.type !== 'study') return;
      const { config } = screen;
      const now = new Date().toISOString();
      const dateKey = getDateKey();

      const poolBefore =
        config.lessonId === 'all_bookmarks'
          ? state.words.filter((w) => w.isBookmarked)
          : state.words.filter((w) => w.lessonId === config.lessonId);
      const beforeCounts = computeMasteryCounts(poolBefore);

      const recordMap = new Map<string, SessionAnswerRecord>();
      let studiedCount = 0;
      let correctCount = 0;
      for (const r of records) {
        recordMap.set(r.wordId, r);
        if (r.outcome !== 'skip') {
          studiedCount += 1;
        }
        if (r.outcome === 'correct') {
          correctCount += 1;
        }
      }

      const updatedWordsForCloud: VocabWord[] = [];
      const nextWords = state.words.map((w) => {
        const rec = recordMap.get(w.id);
        if (!rec || rec.outcome === 'skip') return w;
        const updated: VocabWord = {
          ...w,
          mastery: rec.nextMastery,
          correctCount: w.correctCount + (rec.outcome === 'correct' ? 1 : 0),
          incorrectCount:
            w.incorrectCount + (rec.outcome === 'incorrect' || rec.outcome === 'timeout' ? 1 : 0),
          lastStudiedAt: now,
          updatedAt: now,
        };
        updatedWordsForCloud.push(updated);
        return updated;
      });

      const poolAfter =
        config.lessonId === 'all_bookmarks'
          ? nextWords.filter((w) => w.isBookmarked)
          : nextWords.filter((w) => w.lessonId === config.lessonId);
      const afterCounts = computeMasteryCounts(poolAfter);

      const existingLog = state.dailyLogs.find((l) => l.dateKey === dateKey);
      const nextDailyLog: DailyLog = {
        dateKey,
        wordsStudied: (existingLog?.wordsStudied ?? 0) + studiedCount,
        correctCount: (existingLog?.correctCount ?? 0) + correctCount,
        studySeconds: (existingLog?.studySeconds ?? 0) + elapsedSeconds,
        updatedAt: now,
      };

      const nextLogs = existingLog
        ? state.dailyLogs.map((l) => (l.dateKey === dateKey ? nextDailyLog : l))
        : [...state.dailyLogs, nextDailyLog];

      const nextTotalSeconds = (state.profile.totalStudySeconds ?? 0) + elapsedSeconds;

      commitLocal((prev) => ({
        ...prev,
        words: nextWords,
        dailyLogs: nextLogs,
        profile: {
          ...prev.profile,
          totalStudySeconds: nextTotalSeconds,
          updatedAt: now,
        },
      }));

      const lessonTitle =
        config.lessonId === 'all_bookmarks'
          ? 'すべてのブックマーク'
          : state.lessons.find((l) => l.id === config.lessonId)?.title ?? 'レッスン';

      const result: SessionResult = {
        bookId: config.bookId,
        lessonId: config.lessonId,
        lessonTitle,
        mode: config.mode,
        format: config.format,
        filter: config.filter,
        records,
        beforeCounts,
        afterCounts,
        elapsedSeconds,
        todayStudiedAfter: nextDailyLog.wordsStudied,
        dailyGoal: state.profile.dailyGoal,
      };

      setScreen({ type: 'result', result });

      if (firebaseUser && isCloudWritable) {
        await cloudCommitSessionResults(
          firebaseUser.uid,
          updatedWordsForCloud,
          nextDailyLog,
          nextTotalSeconds
        );
      }
    },
    [state, screen, commitLocal, firebaseUser, isCloudWritable]
  );

  // Reset learning history (keeps books/lessons/words)
  const handleResetHistory = useCallback(async () => {
    if (!state) return;
    const now = new Date().toISOString();
    const wordIds = state.words.map((w) => w.id);
    const logKeys = state.dailyLogs.map((l) => l.dateKey);

    commitLocal((prev) => ({
      ...prev,
      words: prev.words.map((w) => ({
        ...w,
        mastery: 'unlearned',
        correctCount: 0,
        incorrectCount: 0,
        lastStudiedAt: undefined,
        updatedAt: now,
      })),
      dailyLogs: [],
      profile: {
        ...prev.profile,
        totalStudySeconds: 0,
        updatedAt: now,
      },
    }));

    if (firebaseUser && isCloudWritable) {
      await cloudResetLearningHistory(firebaseUser.uid, wordIds, logKeys);
    }
  }, [state, commitLocal, firebaseUser, isCloudWritable]);

  const handleLogout = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setUseGuestMode(false);
    setState(null);
    setScreen({ type: 'home' });
    setActiveTab('books');
  }, [firebaseUser]);

  // Derived data for modal
  const activeBook = useMemo(() => {
    if (!state || screen.type !== 'book') return null;
    return state.books.find((b) => b.id === screen.bookId) ?? null;
  }, [state, screen]);

  const lessonModalData = useMemo(() => {
    if (!state || !lessonModalTarget) return null;
    if (lessonModalTarget.lessonId === 'all_bookmarks') {
      return {
        lesson: {
          id: 'all_bookmarks',
          ownerId: state.profile.ownerId,
          bookId: '',
          lessonNumber: 1,
          title: 'すべてのブックマーク',
          createdAt: '',
          updatedAt: '',
        },
        words: state.words.filter((w) => w.isBookmarked),
      };
    }
    const lesson = state.lessons.find((l) => l.id === lessonModalTarget.lessonId);
    if (!lesson) return null;
    return {
      lesson,
      words: state.words.filter((w) => w.lessonId === lesson.id),
    };
  }, [state, lessonModalTarget]);

  // Gate 1: Wavy Linear Progress launch screen
  if (!splashDone || !authReady || !dataReady) {
    return <WavySplash />;
  }

  // Gate 2: Login / Signup screen when unauthenticated and not in guest mode
  if ((!firebaseUser && !useGuestMode) || !state || showAuthModal) {
    return (
      <AuthView
        onContinueGuest={() => {
          setUseGuestMode(true);
          setShowAuthModal(false);
        }}
        canClose={showAuthModal && Boolean(state)}
        onClose={() => setShowAuthModal(false)}
      />
    );
  }

  // Gate 3: Onboarding goal & initial preferences
  if (!state.profile.onboardingCompleted) {
    return (
      <OnboardingView
        initialGoal={state.profile.dailyGoal}
        initialMode={state.profile.defaultMode}
        initialFormat={state.profile.defaultFormat}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  // Active full-screen Study mode
  if (screen.type === 'study') {
    return (
      <StudyView
        sessionWords={screen.words}
        allWordsPool={state.words}
        mode={screen.config.mode}
        format={screen.config.format}
        settings={{
          fourChoiceTimeSec: state.profile.fourChoiceTimeSec,
          ankiSheetEnabled: state.profile.ankiSheetEnabled,
          cardTimeSec: state.profile.cardTimeSec,
          cardAutoShowMeaning: state.profile.cardAutoShowMeaning,
          typingQuestionsPerSet: state.profile.typingQuestionsPerSet,
          wordsPerSession: state.profile.wordsPerSession,
        }}
        onToggleBookmark={handleToggleBookmark}
        onComplete={handleCompleteSession}
        onQuit={() => {
          if (screen.config.lessonId === 'all_bookmarks') {
            setScreen({ type: 'bookmarks' });
          } else {
            setScreen({ type: 'book', bookId: screen.config.bookId });
          }
        }}
      />
    );
  }

  // Result screen
  if (screen.type === 'result') {
    const { result } = screen;
    return (
      <ResultView
        result={result}
        onNextSet={() =>
          launchSession({
            bookId: result.bookId,
            lessonId: result.lessonId,
            filter: result.filter,
            mode: result.mode,
            format: result.format,
          })
        }
        onClose={() => {
          if (result.lessonId === 'all_bookmarks') {
            setScreen({ type: 'bookmarks' });
          } else {
            setScreen({ type: 'book', bookId: result.bookId });
          }
        }}
      />
    );
  }

  // Main tabbed views + nested book/lesson detail views
  const renderMainContent = () => {
    if (activeTab === 'stats') {
      return (
        <StatsView
          words={state.words}
          dailyLogs={state.dailyLogs}
          dailyGoal={state.profile.dailyGoal}
        />
      );
    }

    if (activeTab === 'mypage') {
      return (
        <MyPageView
          profile={state.profile}
          isCloudUser={Boolean(firebaseUser)}
          emailVerified={Boolean(firebaseUser?.emailVerified)}
          onUpdateGoal={handleUpdateGoal}
          onResetHistory={handleResetHistory}
          onLogout={handleLogout}
          onOpenAuth={() => setShowAuthModal(true)}
        />
      );
    }

    // Books tab sub-screens
    if (screen.type === 'bookmarks') {
      return (
        <BookmarksView
          books={state.books}
          words={state.words}
          onBack={() => setScreen({ type: 'home' })}
          onToggleBookmark={handleToggleBookmark}
          onStudyBookmarks={() => {
            setStartFilter('saved');
            setLessonModalTarget({ bookId: '', lessonId: 'all_bookmarks' });
          }}
        />
      );
    }

    if (screen.type === 'lesson_detail') {
      const lesson = state.lessons.find((l) => l.id === screen.lessonId);
      if (!lesson) {
        return null;
      }
      return (
        <LessonDetailView
          lesson={lesson}
          words={state.words.filter((w) => w.lessonId === lesson.id)}
          onBack={() => setScreen({ type: 'book', bookId: screen.bookId })}
          onStartLesson={() => {
            setStartFilter('auto');
            setLessonModalTarget({ bookId: screen.bookId, lessonId: lesson.id });
          }}
          onAddWord={(en, ja) => handleAddWord(screen.bookId, lesson.id, en, ja)}
          onUpdateWord={handleUpdateWord}
          onDeleteWord={handleDeleteWord}
          onToggleBookmark={handleToggleBookmark}
          onImportWords={(pairs) => handleImportWords(screen.bookId, lesson.id, pairs)}
        />
      );
    }

    if (screen.type === 'book' && activeBook) {
      return (
        <BookDetailView
          book={activeBook}
          lessons={state.lessons.filter((l) => l.bookId === activeBook.id)}
          words={state.words.filter((w) => w.bookId === activeBook.id)}
          lastLessonId={lastLessonByBook[activeBook.id]}
          onBack={() => setScreen({ type: 'home' })}
          onToggleFavorite={handleToggleFavorite}
          onDeleteBook={handleDeleteBook}
          onOpenLessonStart={(lessonId) => {
            setStartFilter('auto');
            setLessonModalTarget({ bookId: activeBook.id, lessonId });
          }}
          onOpenLessonDetail={(lessonId) =>
            setScreen({ type: 'lesson_detail', bookId: activeBook.id, lessonId })
          }
          onAddLesson={handleAddLesson}
        />
      );
    }

    return (
      <HomeView
        books={state.books}
        lessons={state.lessons}
        words={state.words}
        onOpenBook={(bookId) => setScreen({ type: 'book', bookId })}
        onToggleFavorite={handleToggleFavorite}
        onCreateGroup={handleCreateGroup}
        onOpenBookmarks={() => setScreen({ type: 'bookmarks' })}
      />
    );
  };

  return (
    <div className="min-h-screen bg-white">
      {renderMainContent()}

      {/* Fixed 3-Tab Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onSelect={(tab) => {
          setActiveTab(tab);
          if (tab === 'books') {
            setScreen({ type: 'home' });
          }
        }}
      />

      {/* Lesson Start Modal */}
      {lessonModalData && lessonModalTarget && !showDetailedSettings && (
        <LessonStartModal
          lesson={lessonModalData.lesson}
          words={lessonModalData.words}
          filter={startFilter}
          mode={startMode}
          format={startFormat}
          onChangeFilter={setStartFilter}
          onChangeMode={setStartMode}
          onChangeFormat={setStartFormat}
          onOpenSettings={() => setShowDetailedSettings(true)}
          onStart={() =>
            launchSession({
              bookId: lessonModalTarget.bookId,
              lessonId: lessonModalTarget.lessonId,
              filter: startFilter,
              mode: startMode,
              format: startFormat,
            })
          }
          onClose={() => setLessonModalTarget(null)}
        />
      )}

      {/* Detailed Settings Modal */}
      {showDetailedSettings && (
        <DetailedSettingsModal
          settings={{
            fourChoiceTimeSec: state.profile.fourChoiceTimeSec,
            ankiSheetEnabled: state.profile.ankiSheetEnabled,
            cardTimeSec: state.profile.cardTimeSec,
            cardAutoShowMeaning: state.profile.cardAutoShowMeaning,
            typingQuestionsPerSet: state.profile.typingQuestionsPerSet,
            wordsPerSession: state.profile.wordsPerSession,
          }}
          onChange={handleUpdateSettings}
          onClose={() => setShowDetailedSettings(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
