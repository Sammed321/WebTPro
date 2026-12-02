import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppShell } from './components/layout/AppShell';
import { PageLoader } from './components/ui/Primitives';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { JourneyPage } from './pages/JourneyPage';
import { RolesExplorerPage } from './pages/RolesExplorerPage';
import { RoleDetailPage } from './pages/RoleDetailPage';
import { SkillLibraryPage } from './pages/SkillLibraryPage';
import { SkillDetailPage } from './pages/SkillDetailPage';
import { SkillAssessmentPage } from './pages/SkillAssessmentPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { WeeklyPlannerPage } from './pages/WeeklyPlannerPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { InternshipCenterPage } from './pages/InternshipCenterPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { HelpCenterPage } from './pages/HelpCenterPage';
import { MentorPage } from './pages/MentorPage';
import { GrowthPage } from './pages/GrowthPage';
import { ArenaPage } from './pages/ArenaPage';
import { CareerStudioPage } from './pages/CareerStudioPage';
import { PublicPassportPage } from './pages/PublicPassportPage';

function ProtectedAppRoute({
  children,
  requireOnboarding = false,
}: {
  children: React.ReactNode;
  requireOnboarding?: boolean;
}) {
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
  if (requireOnboarding && !user.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

function ProtectedStandalone({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <PageLoader label="Loading onboarding..." />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth?mode=signup" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
          <Toaster position="bottom-right" richColors theme="system" />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/passport/:slug" element={<PublicPassportPage />} />
            <Route
              path="/onboarding"
              element={
                <ProtectedStandalone>
                  <OnboardingPage />
                </ProtectedStandalone>
              }
            />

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
              path="/roles/:roleId"
              element={
                <AppShell>
                  <RoleDetailPage />
                </AppShell>
              }
            />
            <Route
              path="/skills"
              element={
                <AppShell>
                  <SkillLibraryPage />
                </AppShell>
              }
            />
            <Route
              path="/skills/:skillId"
              element={
                <AppShell>
                  <SkillDetailPage />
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
            <Route
              path="/help"
              element={
                <AppShell>
                  <HelpCenterPage />
                </AppShell>
              }
            />

            {/* Protected Workspace Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedAppRoute requireOnboarding>
                  <DashboardPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/journey"
              element={
                <ProtectedAppRoute>
                  <JourneyPage />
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
              path="/mentor"
              element={
                <ProtectedAppRoute>
                  <MentorPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/growth"
              element={
                <ProtectedAppRoute>
                  <GrowthPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/arena"
              element={
                <ProtectedAppRoute>
                  <ArenaPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/career-studio"
              element={
                <ProtectedAppRoute>
                  <CareerStudioPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/planner"
              element={
                <ProtectedAppRoute>
                  <WeeklyPlannerPage />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/weekly-planner"
              element={
                <ProtectedAppRoute>
                  <WeeklyPlannerPage />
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
                  <InternshipCenterPage focusMode="all" />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/interview-prep"
              element={
                <ProtectedAppRoute>
                  <InternshipCenterPage focusMode="interview" />
                </ProtectedAppRoute>
              }
            />
            <Route
              path="/resume-portfolio"
              element={
                <ProtectedAppRoute>
                  <InternshipCenterPage focusMode="resume" />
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
            <Route
              path="/settings"
              element={
                <ProtectedAppRoute>
                  <SettingsPage />
                </ProtectedAppRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
