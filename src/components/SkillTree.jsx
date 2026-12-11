import { MailWarning, PhoneOff, LockKeyhole, CheckCircle2, Play, Lock } from 'lucide-react';
import Mascot from './Mascot';

const ICON_MAP = {
  mail: MailWarning,
  phone: PhoneOff,
  lock: LockKeyhole,
};

export default function SkillTree({
  lessons,
  completedLessons,
  lessonScores = {},
  hearts,
  username,
  onStartLesson,
  onRestoreHearts,
  t,
}) {
  const idleMessage = username ? `${username}! ${t.mascotIdle}` : t.mascotIdle;
  const noHeartsMessage = username ? `${username}, ${t.mascotNoHearts}` : t.mascotNoHearts;

  return (
    <div>
      <Mascot
        mood={hearts === 0 ? 'alert' : 'idle'}
        label={t.mascotName}
        message={hearts === 0 ? noHeartsMessage : idleMessage}
      />

      {hearts === 0 && (
        <div style={{ marginBottom: '24px', textAlign: 'center' }}>
          <button className="btn-cyber btn-success" onClick={onRestoreHearts}>
            {t.restoreHearts}
          </button>
        </div>
      )}

      <div className="unit-header">
        <div className="unit-tag">{t.unitTag}</div>
        <h2 className="unit-title">{t.unitTitle}</h2>
      </div>

      <div className="lesson-path">
        {lessons.map((lesson, index) => {
          const isCompleted = completedLessons.includes(lesson.id);
          const prevCompleted = index === 0 || completedLessons.includes(lessons[index - 1].id);
          const isUnlocked = isCompleted || prevCompleted;
          const IconComponent = ICON_MAP[lesson.icon] || MailWarning;
          const score = lessonScores[lesson.id];

          const statusClass = isCompleted ? 'completed' : isUnlocked ? 'available' : 'locked';

          return (
            <div key={lesson.id} className={`lesson-node-card ${statusClass}`}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                <div className="lesson-icon-circle">
                  {isCompleted ? <CheckCircle2 size={28} /> : <IconComponent size={28} />}
                </div>
                {score !== undefined && (
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: score >= 75 ? 'var(--neon-green)' : 'var(--neon-pink)',
                    }}
                  >
                    {score}%
                  </span>
                )}
              </div>

              <div className="lesson-meta">
                <h3>{lesson.title}</h3>
                <p>{lesson.description}</p>
                <span className="lesson-xp-badge">+{lesson.xpReward} XP</span>
              </div>

              {isUnlocked ? (
                <button
                  className={`btn-cyber ${isCompleted ? 'btn-ghost' : 'btn-primary'}`}
                  disabled={hearts === 0}
                  onClick={() => onStartLesson(lesson)}
                >
                  <Play size={16} />
                  {isCompleted ? t.repeat : t.start}
                </button>
              ) : (
                <button className="btn-cyber btn-ghost" disabled>
                  <Lock size={16} />
                  {t.locked}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}