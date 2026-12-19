import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';

import { Header } from './components/Header.jsx';
import { Footer } from './components/Footer.jsx';
const Landing = lazy(() => import('./pages/Landing.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
import { AnalysisProvider } from './store/AnalysisContext.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import { useAuth } from './auth/useAuth.js';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));

function RouteLoading() {
  return <div className="min-h-screen bg-[#0A0B0B] flex items-center justify-center text-sm text-brand-muted">Loading…</div>;
}

function AppContent() {
  const location = useLocation();
  const isDashboard = location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/');

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  if (isDashboard) {
    return (
      <Suspense fallback={<RouteLoading />}><Routes>
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes></Suspense>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0B] text-brand-text font-sans selection:bg-brand-purple selection:text-white antialiased">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<RouteLoading />}><Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/upload" element={<ProtectedRoute><Navigate to="/dashboard?tab=analyzer" replace /></ProtectedRoute>} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes></Suspense>
      </main>
      {location.pathname !== '/login' && location.pathname !== '/signup' && <Footer />}
    </div>
  );
}

function AuthenticatedApp() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="min-h-screen bg-[#0A0B0B] flex items-center justify-center text-sm text-brand-muted">Loading your workspace…</div>;
  }
  return (
    <AnalysisProvider key={user?.id || 'guest'} user={user}>
      <AppContent />
    </AnalysisProvider>
  );
}

export default function App() {
  return <AuthProvider><AuthenticatedApp /></AuthProvider>;
}
