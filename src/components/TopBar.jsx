import { Shield, Flame, Zap, Heart, User, Trophy, Map, LogIn, LogOut } from 'lucide-react';

export default function TopBar({
  activeTab,
  onSelectTab,
  progress,
  lang,
  setLang,
  user,
  onOpenAuth,
  onSignOut,
  t,
}) {
  const level = Math.floor(progress.xp / 100) + 1;

  return (
    <header className="topbar">
      <div className="brand">
        <Shield size={26} />
        <span>CYBERQUEST</span>
      </div>

      <nav className="nav-tabs">
        <button
          type="button"
          className={`nav-tab ${activeTab === 'learn' ? 'active' : ''}`}
          onClick={() => onSelectTab('learn')}
        >
          {t.navLearn}
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => onSelectTab('profile')}
        >
          <User size={18} />
          {t.navProfile}
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'leaderboard' ? 'active' : ''}`}
          onClick={() => onSelectTab('leaderboard')}
        >
          <Trophy size={18} />
          {t.navLeaderboard}
        </button>
      </nav>

      <div className="hud-stats">
        <div className="lang-switch" aria-label="Language switcher">
          {['ru', 'en', 'es'].map((code) => (
            <button
              type="button"
              key={code}
              className={`lang-btn ${lang === code ? 'active' : ''}`}
              onClick={() => setLang(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="stat-pill stat-streak">
          <Flame size={18} />
          <span>{progress.streak}</span>
        </div>
        <div className="stat-pill stat-xp">
          <Zap size={18} />
          <span>{progress.xp} XP · {t.levelShort}{level}</span>
        </div>
        <div className="stat-pill stat-hearts">
          <Heart size={18} fill="currentColor" />
          <span>{progress.hearts}/{progress.maxHearts}</span>
        </div>

        {user ? (
          <button type="button" className="btn-cyber btn-ghost" style={{ padding: '7px 12px' }} onClick={onSignOut}>
            <LogOut size={16} />
            <span>{t.signOut}</span>
          </button>
        ) : (
          <button type="button" className="btn-cyber btn-primary" style={{ padding: '7px 14px' }} onClick={onOpenAuth}>
            <LogIn size={16} />
            <span>{t.signIn}</span>
          </button>
        )}
      </div>
    </header>
  );
}