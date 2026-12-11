import { useEffect, useState } from 'react';
import { RefreshCw, Flame, Zap } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Mascot from './Mascot';

export default function Leaderboard({ currentUserId, t }) {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, xp, streak')
      .order('xp', { ascending: false })
      .limit(20);

    if (!error && data) {
      setPlayers(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  return (
    <div className="card-panel">
      <Mascot mood="idle" label={t.mascotName} message={t.mascotLeaderboard} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <h2>{t.leaderboardTitle}</h2>
        <button type="button" className="btn-cyber btn-ghost" onClick={fetchLeaderboard} disabled={loading}>
          <RefreshCw size={16} />
          {t.refresh}
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)', marginTop: '16px' }}>{t.loading}</p>
      ) : players.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', marginTop: '16px' }}>{t.leaderboardEmpty}</p>
      ) : (
        <div className="leaderboard-list">
          {players.map((p, index) => {
            const level = Math.floor(p.xp / 100) + 1;
            const rankClass = index === 0 ? 'top-1' : index === 1 ? 'top-2' : index === 2 ? 'top-3' : '';
            const isMe = p.id === currentUserId;

            return (
              <div key={p.id} className={`leaderboard-row ${isMe ? 'is-me' : ''}`}>
                <div className="lb-left">
                  <span className={`lb-rank ${rankClass}`}>#{index + 1}</span>
                  <div>
                    <div style={{ fontWeight: 800 }}>{p.username}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {t.levelShort}{level}
                    </div>
                  </div>
                </div>
                <div className="lb-right">
                  <span style={{ color: '#ff9f1c', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Flame size={16} /> {p.streak}
                  </span>
                  <span style={{ color: 'var(--neon-gold)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Zap size={16} /> {p.xp} XP
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}