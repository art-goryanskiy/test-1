import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { login } from '../api/client';
import { getErrorMessage } from '../utils/errorMessages';

export default function LoginPage() {
  const [loginValue, setLoginValue] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuth();
  const { show } = useNotification();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!loginValue.trim() || !password) return;
    setLoading(true);
    try {
      const data = await login(loginValue.trim(), password);
      setAuth(data.token, data.user);
      if (data.user.role === 'dispatcher') navigate('/dispatcher');
      else navigate('/master');
      show('Вход выполнен');
    } catch (err) {
      show(getErrorMessage(err.status, err.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
    }}>
      <form onSubmit={handleSubmit} style={{
        width: '100%',
        maxWidth: 360,
        padding: '2rem',
        background: '#fff',
        borderRadius: 12,
        boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
      }}>
        <h1 style={{ margin: '0 0 1.5rem', fontSize: '1.5rem', textAlign: 'center' }}>
          Вход в систему
        </h1>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.9rem', color: '#64748b' }}>
            Логин
          </label>
          <input
            type="text"
            value={loginValue}
            onChange={(e) => setLoginValue(e.target.value)}
            autoComplete="username"
            required
            style={{
              width: '100%',
              padding: '0.6rem 0.75rem',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
            }}
          />
        </div>
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.9rem', color: '#64748b' }}>
            Пароль
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            style={{
              width: '100%',
              padding: '0.6rem 0.75rem',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
            }}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '0.65rem',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontWeight: 600,
          }}
        >
          {loading ? 'Вход…' : 'Войти'}
        </button>
        <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#64748b', textAlign: 'center' }}>
          Тестовые пользователи: dispatcher / dispatcher123, master1 / master123, master2 / master123
        </p>
      </form>
    </div>
  );
}
