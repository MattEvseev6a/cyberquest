import { useState } from 'react';
import { X, LogIn, UserPlus, KeyRound } from 'lucide-react';
import { supabase } from '../lib/supabase';

const RESET_TEXT = {
  ru: {
    forgotLink: 'Забыли пароль?',
    forgotTitle: 'Восстановление пароля',
    sendReset: 'Отправить ссылку на почту',
    resetSent: 'Ссылка для сброса пароля отправлена! Проверьте почту (и папку Спам).',
    newPassTitle: 'Задайте новый пароль',
    newPassLabel: 'Новый пароль (от 6 символов)',
    saveNewPass: 'Сохранить новый пароль',
    passUpdated: 'Пароль успешно обновлён!',
  },
  en: {
    forgotLink: 'Forgot password?',
    forgotTitle: 'Reset Password',
    sendReset: 'Send reset link',
    resetSent: 'Password reset link sent! Check your email (and Spam folder).',
    newPassTitle: 'Set New Password',
    newPassLabel: 'New password (6+ characters)',
    saveNewPass: 'Save new password',
    passUpdated: 'Password updated successfully!',
  },
  es: {
    forgotLink: '¿Olvidaste tu contraseña?',
    forgotTitle: 'Restablecer contraseña',
    sendReset: 'Enviar enlace de recuperación',
    resetSent: '¡Enlace enviado! Revisa tu correo (y la carpeta de Spam).',
    newPassTitle: 'Nueva contraseña',
    newPassLabel: 'Nueva contraseña (mín. 6 caracteres)',
    saveNewPass: 'Guardar nueva contraseña',
    passUpdated: '¡Contraseña actualizada!',
  },
};

export default function AuthModal({ onClose, t, lang = 'ru', initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const rt = RESET_TEXT[lang] || RESET_TEXT.ru;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setError('');
    setInfo('');
    setLoading(true);

    try {
      if (mode === 'register') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: username.trim() || email.split('@')[0] },
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) onClose();
        else setInfo(t.confirmEmailSent);
      } else if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        onClose();
      } else if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (resetError) throw resetError;
        setInfo(rt.resetSent);
      } else if (mode === 'newPassword') {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setInfo(rt.passUpdated);
        setTimeout(() => onClose(), 1200);
      }
    } catch (err) {
      setError(err.message || 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  const title =
    mode === 'register'
      ? t.signUp
      : mode === 'forgot'
      ? rt.forgotTitle
      : mode === 'newPassword'
      ? rt.newPassTitle
      : t.signIn;

  return (
    <div className="auth-overlay">
      <div className="auth-card">
        <div className="auth-header">
          <h2>{title}</h2>
          <button type="button" className="btn-cyber btn-ghost" style={{ padding: '8px 10px' }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {error && <div className="auth-error">{error}</div>}
        {info && <div className="auth-info">{info}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="form-group">
              <label>{t.usernameLabel}</label>
              <input
                type="text"
                className="cyber-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={2}
                placeholder="AgentNeo"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
            <div className="form-group">
              <label>{t.emailLabel}</label>
              <input
                type="email"
                className="cyber-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="agent@example.com"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'newPassword') && (
            <div className="form-group">
              <label>{mode === 'newPassword' ? rt.newPassLabel : t.passwordLabel}</label>
              <input
                type="password"
                className="cyber-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="••••••"
              />
            </div>
          )}

          <button type="submit" className="btn-cyber btn-primary" style={{ width: '100%', marginTop: '6px' }} disabled={loading}>
            {mode === 'register' ? <UserPlus size={18} /> : mode === 'forgot' || mode === 'newPassword' ? <KeyRound size={18} /> : <LogIn size={18} />}
            {mode === 'register' ? t.signUp : mode === 'forgot' ? rt.sendReset : mode === 'newPassword' ? rt.saveNewPass : t.signIn}
          </button>
        </form>

        {mode === 'login' && (
          <button
            type="button"
            className="nav-tab"
            style={{ width: '100%', justifyContent: 'center', marginTop: '10px', fontSize: '0.85rem' }}
            onClick={() => { setMode('forgot'); setError(''); setInfo(''); }}
          >
            {rt.forgotLink}
          </button>
        )}

        {mode !== 'newPassword' && (
          <button
            type="button"
            className="nav-tab"
            style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }}
            onClick={() => {
              setMode(mode === 'register' ? 'login' : mode === 'forgot' ? 'login' : 'register');
              setError('');
              setInfo('');
            }}
          >
            {mode === 'register' || mode === 'forgot' ? t.switchToLogin : t.switchToRegister}
          </button>
        )}
      </div>
    </div>
  );
}