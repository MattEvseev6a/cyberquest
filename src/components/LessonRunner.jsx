import { useState } from 'react';
import { X, Heart, CheckCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import Mascot from './Mascot';

export default function LessonRunner({
  lesson,
  hearts,
  onLoseHeart,
  onCompleteLesson,
  onExit,
  t,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [isChecked, setIsChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const questions = lesson.questions;
  const currentQuestion = questions[currentIndex];
  const progressPercent = ((currentIndex + (isFinished ? 1 : 0)) / questions.length) * 100;
  const isCorrect = selectedId === currentQuestion?.correctId;

  const handleCheck = () => {
    if (!selectedId || isChecked) return;
    setIsChecked(true);
    if (selectedId === currentQuestion.correctId) {
      setCorrectCount((prev) => prev + 1);
    } else {
      onLoseHeart();
    }
  };

  const handleNext = () => {
    if (hearts <= 0) {
      onExit();
      return;
    }

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedId(null);
      setIsChecked(false);
    } else {
      const finalAccuracy = Math.round((correctCount / questions.length) * 100);
      setIsFinished(true);
      onCompleteLesson(lesson.id, lesson.xpReward, finalAccuracy);
    }
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setSelectedId(null);
    setIsChecked(false);
    setCorrectCount(0);
    setIsFinished(false);
  };

  if (hearts <= 0 && !isFinished) {
    return (
      <div className="lesson-runner" style={{ textAlign: 'center' }}>
        <Mascot mood="alert" label={t.mascotName} message={t.outOfHeartsMsg} />
        <button className="btn-cyber btn-primary" onClick={onExit}>
          {t.backToMap}
        </button>
      </div>
    );
  }

  if (isFinished) {
    const accuracy = Math.round((correctCount / questions.length) * 100);
    const passed = accuracy >= 75;

    return (
      <div className="lesson-runner" style={{ textAlign: 'center' }}>
        <Mascot
          mood={passed ? 'happy' : 'alert'}
          label={t.mascotName}
          message={
            passed
              ? t.lessonCompleteMsg(lesson.title, accuracy)
              : t.lessonFailedMsg(lesson.title, accuracy)
          }
        />
        <div className="stats-grid" style={{ marginBottom: '24px' }}>
          <div className="stat-box">
            <div>{t.earned}</div>
            <div className="stat-box-val">+{passed ? lesson.xpReward : 0} XP</div>
          </div>
          <div className="stat-box">
            <div>{t.accuracy}</div>
            <div
              className="stat-box-val"
              style={{ color: passed ? 'var(--neon-green)' : 'var(--neon-pink)' }}
            >
              {accuracy}%
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          {!passed && (
            <button className="btn-cyber btn-primary" onClick={handleRetry} disabled={hearts === 0}>
              {t.retryLesson}
            </button>
          )}
          <button className={`btn-cyber ${passed ? 'btn-success' : 'btn-ghost'}`} onClick={onExit}>
            {passed ? t.continueLearning : t.backToMap}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="lesson-runner">
      <div className="runner-header">
        <button className="btn-cyber btn-ghost" style={{ padding: '8px 12px' }} onClick={onExit}>
          <X size={18} />
        </button>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="stat-pill stat-hearts">
          <Heart size={16} fill="currentColor" />
          <span>{hearts}</span>
        </div>
      </div>

      <h2 className="question-prompt">{currentQuestion.prompt}</h2>

      {currentQuestion.type === 'phishing-check' && currentQuestion.simulation && (
        <div className="phishing-sim">
          <div className="phishing-sim-header">
            <div>{t.channel}: <strong>{currentQuestion.simulation.channel}</strong></div>
            <div>{t.from}: <strong>{currentQuestion.simulation.sender}</strong></div>
            <div>{t.subject}: <strong>{currentQuestion.simulation.subject}</strong></div>
          </div>
          <div>{currentQuestion.simulation.body}</div>
          {currentQuestion.simulation.link && (
            <div className="phishing-sim-link">{currentQuestion.simulation.link}</div>
          )}
        </div>
      )}

      <div className="options-grid">
        {currentQuestion.options.map((opt) => {
          let cls = 'option-card';
          if (selectedId === opt.id) cls += ' selected';
          if (isChecked && opt.id === currentQuestion.correctId) cls += ' correct';
          if (isChecked && selectedId === opt.id && opt.id !== currentQuestion.correctId) {
            cls += ' wrong';
          }

          return (
            <button
              key={opt.id}
              className={cls}
              disabled={isChecked}
              onClick={() => setSelectedId(opt.id)}
            >
              {opt.text}
            </button>
          );
        })}
      </div>

      {!isChecked ? (
        <button
          className="btn-cyber btn-primary"
          style={{ width: '100%' }}
          disabled={!selectedId}
          onClick={handleCheck}
        >
          {t.checkAnswer}
        </button>
      ) : (
        <div className={`feedback-box ${isCorrect ? 'correct' : 'wrong'}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
            {isCorrect ? (
              <>
                <CheckCircle size={20} color="#00ff9d" />
                <span>{t.correctTitle}</span>
              </>
            ) : (
              <>
                <AlertTriangle size={20} color="#ff2a6d" />
                <span>{t.wrongTitle}</span>
              </>
            )}
          </div>
          <p style={{ fontSize: '0.92rem' }}>{currentQuestion.explanation}</p>
          <button
            className={`btn-cyber ${isCorrect ? 'btn-success' : 'btn-danger'}`}
            onClick={handleNext}
          >
            {t.next}
            <ArrowRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}