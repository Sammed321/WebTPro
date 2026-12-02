import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppShell } from './components/layout/AppShell';
import { PageLoader } from './components/ui/Primitives';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { RolesExplorerPage } from './pages/RolesExplorerPage';
import { SkillAssessmentPage } from './pages/SkillAssessmentPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { InternshipCenterPage } from './pages/InternshipCenterPage';
import { ProfilePage } from './pages/ProfilePage';

function ProtectedAppRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <PageLoader label="Verifying your student session..." />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="bottom-right" richColors theme="system" />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />

            {/* Publicly browsable inside AppShell */}
            <Route
              path="/roles"
              element={
                <AppShell>
                  <RolesExplorerPage />
                </AppShell>
              }
            />
            <Route
              path="/resources"
              element={
                <AppShell>
                  <ResourcesPage />
                </AppShell>
              }
            />

            {/* Protected Workspace Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedAppRoute>
                  <DashboardPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/assessment"
              element={
                <ProtectedAppRoute>
                  <SkillAssessmentPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/roadmap"
              element={
                <ProtectedAppRoute>
                  <RoadmapPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/projects"
              element={
                <ProtectedAppRoute>
                  <ProjectsPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/internship"
              element={
                <ProtectedAppRoute>
                  <InternshipCenterPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedAppRoute>
                  <ProfilePage />
                </ProtectedAppRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
