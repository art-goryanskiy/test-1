import { useState, useEffect } from 'react';
import { listRequests, takeRequest, doneRequest } from '../api/client';
import { useNotification } from '../context/NotificationContext';
import { getErrorMessage } from '../utils/errorMessages';

const STATUS_LABELS = {
  new: 'Новая',
  assigned: 'Назначена',
  in_progress: 'В работе',
  done: 'Выполнена',
  canceled: 'Отменена',
};

export default function MasterPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const { show } = useNotification();

  const load = async () => {
    setLoading(true);
    try {
      const data = await listRequests();
      setRequests(data);
    } catch (err) {
      show(getErrorMessage(err.status, err.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleTake = async (id) => {
    setActionId(id);
    try {
      await takeRequest(id);
      show('Заявка взята в работу');
      load();
    } catch (err) {
      if (err.status === 409) {
        show('Заявка уже взята другим мастером или изменилась', 'error');
      } else {
        show(getErrorMessage(err.status, err.message), 'error');
      }
      load();
    } finally {
      setActionId(null);
    }
  };

  const handleDone = async (id) => {
    setActionId(id);
    try {
      await doneRequest(id);
      show('Заявка завершена');
      load();
    } catch (err) {
      show(getErrorMessage(err.status, err.message), 'error');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div>
      <h1 style={{ margin: '0 0 1rem' }}>Панель мастера</h1>
      <button type="button" onClick={load} style={{ marginBottom: '1rem', padding: '0.4rem 0.75rem', borderRadius: 6, border: '1px solid #cbd5e1' }}>
        Обновить
      </button>
      {loading ? (
        <p>Загрузка…</p>
      ) : (
        <div style={{ overflowX: 'auto', background: '#fff', borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>ID</th>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Клиент</th>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Телефон</th>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Адрес</th>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Проблема</th>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Статус</th>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Действия</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.75rem' }}>{r.id}</td>
                  <td style={{ padding: '0.75rem' }}>{r.clientName}</td>
                  <td style={{ padding: '0.75rem' }}>{r.phone}</td>
                  <td style={{ padding: '0.75rem' }}>{r.address}</td>
                  <td style={{ padding: '0.75rem', maxWidth: 200 }}>{r.problemText}</td>
                  <td style={{ padding: '0.75rem' }}>{STATUS_LABELS[r.status] || r.status}</td>
                  <td style={{ padding: '0.75rem' }}>
                    {r.status === 'assigned' && (
                      <button
                        type="button"
                        disabled={actionId === r.id}
                        onClick={() => handleTake(r.id)}
                        style={{ padding: '0.3rem 0.6rem', fontSize: '0.85rem', borderRadius: 4, border: '1px solid #86efac', background: '#dcfce7', color: '#166534' }}
                      >
                        Взять в работу
                      </button>
                    )}
                    {r.status === 'in_progress' && (
                      <button
                        type="button"
                        disabled={actionId === r.id}
                        onClick={() => handleDone(r.id)}
                        style={{ padding: '0.3rem 0.6rem', fontSize: '0.85rem', borderRadius: 4, border: '1px solid #93c5fd', background: '#dbeafe', color: '#1e40af' }}
                      >
                        Завершить
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!requests.length && <p style={{ padding: '1.5rem', color: '#64748b' }}>Нет назначенных заявок</p>}
        </div>
      )}
    </div>
  );
}
