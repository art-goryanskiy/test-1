import { useState } from 'react';
import { createRequest } from '../api/client';
import { useNotification } from '../context/NotificationContext';
import { getErrorMessage } from '../utils/errorMessages';

export default function CreateRequestPage() {
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [problemText, setProblemText] = useState('');
  const [loading, setLoading] = useState(false);
  const { show } = useNotification();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!clientName.trim() || !phone.trim() || !address.trim() || !problemText.trim()) {
      show('Заполните все поля', 'error');
      return;
    }
    setLoading(true);
    try {
      await createRequest({
        clientName: clientName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        problemText: problemText.trim(),
      });
      show('Заявка создана');
      setClientName('');
      setPhone('');
      setAddress('');
      setProblemText('');
    } catch (err) {
      show(getErrorMessage(err.status, err.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <div style={{
        padding: '1.5rem',
        background: '#fff',
        borderRadius: 12,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
      }}>
        <h1 style={{ margin: '0 0 1.25rem', fontSize: '1.35rem' }}>
          Новая заявка в ремонтную службу
        </h1>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 500 }}>
              ФИО клиента *
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
              placeholder="Иван Иванов"
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
              }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 500 }}>
              Телефон *
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              placeholder="+7 999 123-45-67"
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
              }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 500 }}>
              Адрес *
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              placeholder="ул. Примерная, 1"
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
              }}
            />
          </div>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 500 }}>
              Описание проблемы *
            </label>
            <textarea
              value={problemText}
              onChange={(e) => setProblemText(e.target.value)}
              required
              rows={4}
              placeholder="Опишите неисправность..."
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                resize: 'vertical',
              }}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '0.65rem 1.25rem',
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              fontWeight: 600,
            }}
          >
            {loading ? 'Отправка…' : 'Отправить'}
          </button>
        </form>
      </div>
      <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#64748b' }}>
        Для работы с заявками войдите как <a href="/login">диспетчер</a> или <a href="/login">мастер</a>.
      </p>
    </div>
  );
}
