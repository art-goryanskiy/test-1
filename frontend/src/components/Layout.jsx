import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        padding: '0.75rem 1.5rem',
        background: '#1e293b',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <nav style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Link to="/" style={{ color: '#94a3b8' }}>Новая заявка</Link>
          {user?.role === 'dispatcher' && (
            <Link to="/dispatcher" style={{ color: '#94a3b8' }}>Панель диспетчера</Link>
          )}
          {user?.role === 'master' && (
            <Link to="/master" style={{ color: '#94a3b8' }}>Панель мастера</Link>
          )}
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.9rem', color: '#94a3b8' }}>
            {user?.login} ({user?.role === 'dispatcher' ? 'Диспетчер' : 'Мастер'})
          </span>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: '0.35rem 0.75rem',
              background: 'transparent',
              border: '1px solid #64748b',
              color: '#e2e8f0',
              borderRadius: 6,
            }}
          >
            Выйти
          </button>
        </div>
      </header>
      <main style={{ flex: 1, padding: '1.5rem' }}>
        {children}
      </main>
    </div>
  );
}
