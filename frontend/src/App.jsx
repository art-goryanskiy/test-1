import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Layout from './components/Layout';
import CreateRequestPage from './pages/CreateRequestPage';
import DispatcherPage from './pages/DispatcherPage';
import MasterPage from './pages/MasterPage';
import LoginPage from './pages/LoginPage';

function PrivateRoute({ children, allowedRoles }) {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<CreateRequestPage />} />
      <Route
        path="/dispatcher"
        element={
          <PrivateRoute allowedRoles={['dispatcher']}>
            <Layout><DispatcherPage /></Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/master"
        element={
          <PrivateRoute allowedRoles={['master']}>
            <Layout><MasterPage /></Layout>
          </PrivateRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </NotificationProvider>
  );
}
