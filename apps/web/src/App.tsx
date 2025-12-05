import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Toaster } from './components/ui/toaster';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { SearchPage } from './pages/SearchPage';
import { RadarrQueuePage } from './pages/RadarrQueuePage';
import { RadarrMoviesPage } from './pages/RadarrMoviesPage';
import { SonarrQueuePage } from './pages/SonarrQueuePage';
import { SonarrSeriesPage } from './pages/SonarrSeriesPage';
import { SettingsPage } from './pages/SettingsPage';

/** Protected route wrapper */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="radarr/queue" element={<RadarrQueuePage />} />
        <Route path="radarr/movies" element={<RadarrMoviesPage />} />
        <Route path="sonarr/queue" element={<SonarrQueuePage />} />
        <Route path="sonarr/series" element={<SonarrSeriesPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <Toaster />
    </AuthProvider>
  );
}

