import { createContext, useContext, useState, useCallback } from 'react';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [message, setMessage] = useState(null);
  const [type, setType] = useState('success');

  const show = useCallback((msg, msgType = 'success') => {
    setMessage(msg);
    setType(msgType);
    setTimeout(() => setMessage(null), 4000);
  }, []);

  return (
    <NotificationContext.Provider value={{ show }}>
      {children}
      {message && (
        <div className={`notification ${type}`} role="alert">
          {message}
        </div>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const ctx = useContext(NotificationContext);
  if (!ctx) return { show: () => {} };
  return ctx;
}
