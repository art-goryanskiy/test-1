import { useState, useEffect } from 'react';
import { listRequests, assignRequest, cancelRequest } from '../api/client';
import { useNotification } from '../context/NotificationContext';
import { getErrorMessage } from '../utils/errorMessages';

const STATUS_LABELS = {
  new: 'Новая',
  assigned: 'Назначена',
  in_progress: 'В работе',
  done: 'Выполнена',
  canceled: 'Отменена',
};

const MASTERS = [
  { id: 2, login: 'master1' },
  { id: 3, login: 'master2' },
];

export default function DispatcherPage() {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(null);
  const [canceling, setCanceling] = useState(null);
  const { show } = useNotification();

  const load = async () => {
    setLoading(true);
    try {
      const data = await listRequests(statusFilter ? { status: statusFilter } : {});
      setRequests(data);
    } catch (err) {
      show(getErrorMessage(err.status, err.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [statusFilter]);

  const handleAssign = async (id, masterId) => {
    setAssigning(id);
    try {
      await assignRequest(id, masterId);
      show('Мастер назначен');
      load();
    } catch (err) {
      show(getErrorMessage(err.status, err.message), 'error');
    } finally {
      setAssigning(null);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Отменить заявку?')) return;
    setCanceling(id);
    try {
      await cancelRequest(id);
      show('Заявка отменена');
      load();
    } catch (err) {
      show(getErrorMessage(err.status, err.message), 'error');
    } finally {
      setCanceling(null);
    }
  };

  return (
    <div>
      <h1 style={{ margin: '0 0 1rem' }}>Панель диспетчера</h1>
      <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <label style={{ fontWeight: 500 }}>Статус:</label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '0.4rem 0.6rem', borderRadius: 6, border: '1px solid #e2e8f0' }}
        >
          <option value="">Все</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <button type="button" onClick={load} style={{ padding: '0.4rem 0.75rem', borderRadius: 6, border: '1px solid #cbd5e1' }}>
          Обновить
        </button>
      </div>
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
                    {r.status === 'new' && (
                      <>
                        {MASTERS.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            disabled={assigning === r.id}
                            onClick={() => handleAssign(r.id, m.id)}
                            style={{ marginRight: 6, padding: '0.3rem 0.5rem', fontSize: '0.85rem', borderRadius: 4, border: '1px solid #cbd5e1' }}
                          >
                            Назначить {m.login}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={canceling === r.id}
                          onClick={() => handleCancel(r.id)}
                          style={{ padding: '0.3rem 0.5rem', fontSize: '0.85rem', borderRadius: 4, border: '1px solid #fecaca', color: '#b91c1c' }}
                        >
                          Отменить
                        </button>
                      </>
                    )}
                    {r.status === 'assigned' && (
                      <button
                        type="button"
                        disabled={canceling === r.id}
                        onClick={() => handleCancel(r.id)}
                        style={{ padding: '0.3rem 0.5rem', fontSize: '0.85rem', borderRadius: 4, border: '1px solid #fecaca', color: '#b91c1c' }}
                      >
                        Отменить
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!requests.length && <p style={{ padding: '1.5rem', color: '#64748b' }}>Нет заявок</p>}
        </div>
      )}
    </div>
  );
}
