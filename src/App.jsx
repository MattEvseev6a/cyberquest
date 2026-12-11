import { useState, useEffect, useCallback } from 'react';
import { getLessons } from './data/lessons';
import { TRANSLATIONS, getRankName } from './data/i18n';
import { supabase } from './lib/supabase';
import TopBar from './components/TopBar';
import SkillTree from './components/SkillTree';
import LessonRunner from './components/LessonRunner';
import Mascot from './components/Mascot';
import AuthModal from './components/AuthModal';
import Leaderboard from './components/Leaderboard';

const STORAGE_KEY = 'cyberquest_progress_v1';
const LANG_KEY = 'cyberquest_lang_v1';

const NAME_EDIT_TEXT = {
  ru: { label: 'Сменить никнейм', save: 'Сохранить', saved: 'Никнейм обновлён!' },
  en: { label: 'Change Nickname', save: 'Save', saved: 'Nickname updated!' },
  es: { label: 'Cambiar apodo', save: 'Guardar', saved: '¡Apodo actualizado!' },
};

function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function getDefaultProgress() {
  return {
    xp: 0,
    streak: 0,
    hearts: 5,
    maxHearts: 5,
    completedLessons: [],
    lessonScores: {},
    lastHeartResetDate: getTodayStr(),
    lastStreakDate: null,
  };
}

function loadInitialProgress() {
  const today = getTodayStr();
  const defaults = getDefaultProgress();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    if (parsed.lastHeartResetDate !== today) {
      parsed.hearts = parsed.maxHearts;
      parsed.lastHeartResetDate = today;
    }
    return parsed;
  } catch {
    return defaults;
  }
}

export default function App() {
  const [progress, setProgress] = useState(loadInitialProgress);
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) || 'ru');
  const [activeTab, setActiveTab] = useState('learn');
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState('Agent');
  const [editingName, setEditingName] = useState('Agent');
  const [nameSavedMsg, setNameSavedMsg] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const t = TRANSLATIONS[lang] || TRANSLATIONS.ru;
  const nt = NAME_EDIT_TEXT[lang] || NAME_EDIT_TEXT.ru;
  const lessons = getLessons(lang);
  const activeLesson = lessons.find((l) => l.id === activeLessonId) || null;

  useEffect(() => {
    setEditingName(username);
  }, [username]);

  const syncToCloud = useCallback(
    async (userId, nextProgress, nameOverride) => {
      if (!supabase || !userId) return;
      const { error } = await supabase.from('profiles').upsert(
        {
          id: userId,
          username: nameOverride || username,
          xp: nextProgress.xp,
          streak: nextProgress.streak,
          hearts: nextProgress.hearts,
          max_hearts: nextProgress.maxHearts,
          completed_lessons: nextProgress.completedLessons,
          lesson_scores: nextProgress.lessonScores,
          last_heart_reset_date: nextProgress.lastHeartResetDate,
          last_streak_date: nextProgress.lastStreakDate,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      if (error) console.error('Supabase sync error:', error.message);
    },
    [username]
  );

  const loadCloudProfile = useCallback(
    async (authUser) => {
      if (!supabase || !authUser) return;
      const fallbackName =
        authUser.user_metadata?.username || authUser.email?.split('@')[0] || 'Agent';
      setUsername(fallbackName);

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (error) {
        console.error('Supabase load error:', error.message);
        return;
      }

      if (!data) {
        await syncToCloud(authUser.id, progress, fallbackName);
        return;
      }

      const resolvedName = data.username || fallbackName;
      setUsername(resolvedName);
      const today = getTodayStr();
      const cloudEmpty = data.xp === 0 && (data.completed_lessons?.length || 0) === 0;
      const localHasData = progress.xp > 0 || progress.completedLessons.length > 0;

      if (cloudEmpty && localHasData) {
        await syncToCloud(authUser.id, progress, resolvedName);
        return;
      }

      const needsHeartReset = data.last_heart_reset_date !== today;
      const merged = {
        xp: data.xp ?? 0,
        streak: data.streak ?? 0,
        hearts: needsHeartReset ? (data.max_hearts ?? 5) : (data.hearts ?? 5),
        maxHearts: data.max_hearts ?? 5,
        completedLessons: Array.isArray(data.completed_lessons) ? data.completed_lessons : [],
        lessonScores: data.lesson_scores && typeof data.lesson_scores === 'object' ? data.lesson_scores : {},
        lastHeartResetDate: today,
        lastStreakDate: data.last_streak_date || null,
      };
      setProgress(merged);
      if (needsHeartReset) {
        await syncToCloud(authUser.id, merged, resolvedName);
      }
    },
    [progress, syncToCloud]
  );

  useEffect(() => {
    if (window.location.hash.includes('type=recovery')) {
      setAuthMode('newPassword');
      setShowAuth(true);
    }

    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user || null;
      setUser(sessionUser);
      if (sessionUser) loadCloudProfile(sessionUser);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      const sessionUser = session?.user || null;
      setUser(sessionUser);
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('newPassword');
        setShowAuth(true);
      }
      if (sessionUser) {
        loadCloudProfile(sessionUser);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  const updateProgress = (updater) => {
    setProgress((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (user) syncToCloud(user.id, next);
      return next;
    });
  };

  const handleSelectTab = (tab) => {
    setActiveLessonId(null);
    setActiveTab(tab);
  };

  const handleLoseHeart = () => {
    updateProgress((prev) => ({
      ...prev,
      hearts: Math.max(0, prev.hearts - 1),
    }));
  };

  const handleRestoreHearts = () => {
    updateProgress((prev) => ({
      ...prev,
      hearts: prev.maxHearts,
      lastHeartResetDate: getTodayStr(),
    }));
  };

  const handleCompleteLesson = (lessonId, xpReward, accuracy) => {
    const today = getTodayStr();
    const yesterday = getYesterdayStr();
    const passed = accuracy >= 75;

    updateProgress((prev) => {
      const alreadyCompleted = prev.completedLessons.includes(lessonId);
      const prevBest = prev.lessonScores?.[lessonId] || 0;
      const nextBest = Math.max(prevBest, accuracy);

      let nextStreak = prev.streak;
      if (passed && prev.lastStreakDate !== today) {
        nextStreak = prev.lastStreakDate === yesterday ? prev.streak + 1 : 1;
      }

      return {
        ...prev,
        xp: passed
          ? prev.xp + (alreadyCompleted ? Math.round(xpReward / 2) : xpReward)
          : prev.xp,
        streak: nextStreak,
        lastStreakDate: passed ? today : prev.lastStreakDate,
        lessonScores: {
          ...(prev.lessonScores || {}),
          [lessonId]: nextBest,
        },
        completedLessons:
          passed && !alreadyCompleted
            ? [...prev.completedLessons, lessonId]
            : prev.completedLessons,
      };
    });
  };

  const handleUpdateUsername = async (e) => {
    e.preventDefault();
    const clean = editingName.trim();
    if (!clean || clean.length < 2 || !user || !supabase) return;

    const { error } = await supabase
      .from('profiles')
      .update({ username: clean, updated_at: new Date().toISOString() })
      .eq('id', user.id);

    if (!error) {
      await supabase.auth.updateUser({ data: { username: clean } });
      setUsername(clean);
      setNameSavedMsg(nt.saved);
      setTimeout(() => setNameSavedMsg(''), 2500);
    } else {
      console.error('Username update error:', error.message);
    }
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setUsername('Agent');
    setActiveLessonId(null);
    setActiveTab('learn');
    setProgress(getDefaultProgress());
  };

  const level = Math.floor(progress.xp / 100) + 1;
  const rank = getRankName(level, lang);

  const unlockedMap = {
    first_lesson: progress.completedLessons.length >= 1,
    xp_100: progress.xp >= 100,
    all_unit1: progress.completedLessons.length >= lessons.length,
    streak_3: progress.streak >= 3,
  };

  return (
    <div className="app-shell">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        progress={progress}
        lang={lang}
        setLang={setLang}
        user={user}
        onOpenAuth={() => {
          setAuthMode('login');
          setShowAuth(true);
        }}
        onSignOut={handleSignOut}
        t={t}
      />

      {showAuth && (
        <AuthModal
          onClose={() => {
            setShowAuth(false);
            if (window.location.hash.includes('type=recovery')) {
              window.history.replaceState(null, '', window.location.pathname);
            }
          }}
          t={t}
          lang={lang}
          initialMode={authMode}
        />
      )}

      {activeLesson ? (
        <LessonRunner
          key={activeLesson.id}
          lesson={activeLesson}
          hearts={progress.hearts}
          onLoseHeart={handleLoseHeart}
          onCompleteLesson={handleCompleteLesson}
          onExit={() => setActiveLessonId(null)}
          t={t}
        />
      ) : activeTab === 'learn' ? (
        <SkillTree
          lessons={lessons}
          completedLessons={progress.completedLessons}
          lessonScores={progress.lessonScores}
          hearts={progress.hearts}
          username={user ? username : null}
          onStartLesson={(lesson) => setActiveLessonId(lesson.id)}
          onRestoreHearts={handleRestoreHearts}
          t={t}
        />
      ) : activeTab === 'profile' ? (
        <div className="card-panel">
          <Mascot
            mood="happy"
            label={t.mascotName}
            message={user ? `${username}, ${t.mascotProfile}` : t.mascotProfile}
          />
          <h2>{t.profileTitle}</h2>
          <p style={{ color: user ? 'var(--neon-green)' : 'var(--text-muted)', marginTop: '6px', fontSize: '0.9rem' }}>
            {user ? `${t.cloudSynced}: ${username}` : t.guestMode}
          </p>
          <div className="rank-banner">
            {t.rankLabel}: {rank}
          </div>

          {user && (
            <form onSubmit={handleUpdateUsername} style={{ marginTop: '18px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="text"
                className="cyber-input"
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                minLength={2}
                required
                aria-label={nt.label}
                style={{ maxWidth: '240px' }}
              />
              <button type="submit" className="btn-cyber btn-primary" style={{ padding: '10px 18px' }}>
                {nt.save}
              </button>
              {nameSavedMsg && (
                <span style={{ color: 'var(--neon-green)', fontWeight: 700, fontSize: '0.9rem' }}>
                  {nameSavedMsg}
                </span>
              )}
            </form>
          )}

          <div className="stats-grid">
            <div className="stat-box">
              <div>{t.statLevel}</div>
              <div className="stat-box-val">{level}</div>
            </div>
            <div className="stat-box">
              <div>{t.statXp}</div>
              <div className="stat-box-val">{progress.xp}</div>
            </div>
            <div className="stat-box">
              <div>{t.statMissions}</div>
              <div className="stat-box-val">
                {progress.completedLessons.length} / {lessons.length}
              </div>
            </div>
            <div className="stat-box">
              <div>{t.statStreak}</div>
              <div className="stat-box-val">{progress.streak}</div>
            </div>
          </div>

          <h3 style={{ marginTop: '28px' }}>{t.achievementsTitle}</h3>
          <div className="achievements-grid">
            {t.achievements.map((ach) => (
              <div
                key={ach.id}
                className={`achievement-card ${unlockedMap[ach.id] ? 'unlocked' : ''}`}
              >
                <div className="achievement-title">{ach.title}</div>
                <div className="achievement-desc">{ach.desc}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <Leaderboard currentUserId={user?.id} lang={lang} t={t} />
      )}
    </div>
  );
}