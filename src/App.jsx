import { useState, useEffect } from 'react';
import { getLessons } from './data/lessons';
import { TRANSLATIONS, getRankName } from './data/i18n';
import TopBar from './components/TopBar';
import SkillTree from './components/SkillTree';
import LessonRunner from './components/LessonRunner';
import Mascot from './components/Mascot';

const STORAGE_KEY = 'cyberquest_progress_v1';
const LANG_KEY = 'cyberquest_lang_v1';

function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_PROGRESS = {
  xp: 0,
  streak: 0,
  hearts: 5,
  maxHearts: 5,
  completedLessons: [],
  lessonScores: {},
  lastHeartResetDate: getTodayStr(),
  lastStreakDate: null,
};

function loadInitialProgress() {
  const today = getTodayStr();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? { ...DEFAULT_PROGRESS, ...JSON.parse(saved) } : DEFAULT_PROGRESS;
    if (parsed.lastHeartResetDate !== today) {
      parsed.hearts = parsed.maxHearts;
      parsed.lastHeartResetDate = today;
    }
    return parsed;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [progress, setProgress] = useState(loadInitialProgress);
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) || 'ru');
  const [activeTab, setActiveTab] = useState('learn');
  const [activeLessonId, setActiveLessonId] = useState(null);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.ru;
  const lessons = getLessons(lang);
  const activeLesson = lessons.find((l) => l.id === activeLessonId) || null;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  const handleSelectTab = (tab) => {
    setActiveLessonId(null);
    setActiveTab(tab);
  };

  const handleLoseHeart = () => {
    setProgress((prev) => ({
      ...prev,
      hearts: Math.max(0, prev.hearts - 1),
    }));
  };

  const handleRestoreHearts = () => {
    setProgress((prev) => ({
      ...prev,
      hearts: prev.maxHearts,
      lastHeartResetDate: getTodayStr(),
    }));
  };

  const handleCompleteLesson = (lessonId, xpReward, accuracy) => {
    const today = getTodayStr();
    const yesterday = getYesterdayStr();
    const passed = accuracy >= 75;

    setProgress((prev) => {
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
        t={t}
      />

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
          onStartLesson={(lesson) => setActiveLessonId(lesson.id)}
          onRestoreHearts={handleRestoreHearts}
          t={t}
        />
      ) : activeTab === 'profile' ? (
        <div className="card-panel">
          <Mascot mood="happy" label={t.mascotName} message={t.mascotProfile} />
          <h2>{t.profileTitle}</h2>
          <div className="rank-banner">
            {t.rankLabel}: {rank}
          </div>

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
        <div className="card-panel">
          <Mascot mood="idle" label={t.mascotName} message={t.mascotLeaderboard} />
          <h2>{t.leaderboardTitle}</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>{t.leaderboardNote}</p>
        </div>
      )}
    </div>
  );
}