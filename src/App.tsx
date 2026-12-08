/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { OfflineIndicator } from './components/PWAControls';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { BlinkMonitorPage } from './pages/BlinkMonitorPage';
import { BreakReminderPage } from './pages/BreakReminderPage';
import { RiskAssessmentPage } from './pages/RiskAssessmentPage';
import { SelfAssessmentPage } from './pages/SelfAssessmentPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import {
  CausesRemediesPage,
  GuidedRelaxationPage,
  ScreenSetupPage,
} from './pages/WellnessPages';
import {
  ChallengesPage,
  OptometristPage,
  ReportsPage,
} from './pages/ReportsAndCarePages';
import {
  FocusModePage,
  ProfilePage,
  SettingsPrivacyPage,
} from './pages/AccountAndFocusPages';

const RouteView: React.FC = () => {
  const { route } = useApp();

  if (route === 'landing') return <LandingPage />;
  if (route === 'auth') return <AuthPage />;

  return (
    <AppShell>
      {route === 'dashboard' && <DashboardPage />}
      {route === 'blink-monitor' && <BlinkMonitorPage />}
      {route === 'break-reminder' && <BreakReminderPage />}
      {route === 'risk-assessment' && <RiskAssessmentPage />}
      {route === 'self-assessment' && <SelfAssessmentPage />}
      {route === 'ai-assistant' && <AIAssistantPage />}
      {route === 'causes-remedies' && <CausesRemediesPage />}
      {route === 'guided-relaxation' && <GuidedRelaxationPage />}
      {route === 'screen-setup' && <ScreenSetupPage />}
      {route === 'reports' && <ReportsPage />}
      {route === 'challenges' && <ChallengesPage />}
      {route === 'optometrist' && <OptometristPage />}
      {route === 'focus-mode' && <FocusModePage />}
      {route === 'settings' && <SettingsPrivacyPage />}
      {route === 'profile' && <ProfilePage />}
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RouteView />
        <OfflineIndicator />
      </AppProvider>
    </ErrorBoundary>
  );
}
