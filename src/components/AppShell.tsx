import React, { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Clock,
  Eye,
  Focus,
  HeartHandshake,
  LayoutDashboard,
  MapPin,
  Menu,
  Monitor,
  Moon,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  UserCircle,
  X,
  LogOut,
  LogIn,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageRoute } from '../types/optiguard';
import { PWAInstallButton } from './PWAControls';

interface NavGroup {
  label: string;
  items: Array<{
    route: PageRoute;
    title: string;
    icon: React.FC<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Core Workspace',
    items: [
      { route: 'dashboard', title: 'User Dashboard', icon: LayoutDashboard },
      { route: 'blink-monitor', title: 'Blink Monitoring', icon: Eye },
      { route: 'break-reminder', title: 'Smart Break Timer', icon: Clock },
      { route: 'focus-mode', title: 'Business / Focus Mode', icon: Focus },
    ],
  },
  {
    label: 'AI & Assessments',
    items: [
      { route: 'risk-assessment', title: 'AI Strain Risk', icon: Activity },
      { route: 'self-assessment', title: 'Eyesight & Self-Test', icon: Sparkles },
      { route: 'ai-assistant', title: 'AI Eye-Care Assistant', icon: Bot },
      { route: 'reports', title: 'Weekly Health Reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Therapy & Care',
    items: [
      { route: 'guided-relaxation', title: 'Guided Eye Relaxation', icon: HeartHandshake },
      { route: 'screen-setup', title: 'Healthy Screen Setup', icon: Monitor },
      { route: 'causes-remedies', title: 'Causes & Remedies', icon: BookOpen },
      { route: 'challenges', title: 'Eye-Care Challenges', icon: Award },
      { route: 'optometrist', title: 'Find an Optometrist', icon: MapPin },
    ],
  },
  {
    label: 'Account & Privacy',
    items: [
      { route: 'profile', title: 'User Profile', icon: UserCircle },
      { route: 'settings', title: 'Settings & Privacy', icon: Sliders },
    ],
  },
];

const ROUTE_TITLES: Record<PageRoute, string> = {
  landing: 'OptiGuard AI',
  auth: 'Sign In',
  dashboard: 'User Dashboard',
  'blink-monitor': 'Intelligent Blink Monitoring',
  'break-reminder': 'Smart Break Reminder',
  'risk-assessment': 'AI Eye-Strain Risk Assessment',
  'self-assessment': 'Eye-Strain Self-Assessment & Acuity',
  'ai-assistant': 'AI Eye-Care Assistant',
  'causes-remedies': 'Causes & Remedies',
  'guided-relaxation': 'Guided Eye Relaxation',
  'screen-setup': 'Healthy Screen Setup',
  reports: 'Weekly Eye Health Reports',
  challenges: 'Eye-Care Challenges',
  optometrist: 'Find an Optometrist',
  'focus-mode': 'Business & Focus Mode',
  settings: 'Settings & Privacy Center',
  profile: 'User Profile',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    setRoute,
    theme,
    toggleTheme,
    firebaseUser,
    profile,
    signOut,
    breakTimerRunning,
    secondsUntilBreak,
    liveMonitorActive,
    liveBpm,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const mins = Math.floor(secondsUntilBreak / 60);
  const secs = secondsUntilBreak % 60;
  const formattedTimer = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setRoute('landing');
            setMobileOpen(false);
          }}
          className="flex items-center gap-3 text-left group"
        >
          <img
            src="/assets/aistudio/Guard_0726f3a5.jpeg"
            alt="OptiGuard AI Logo"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-xl object-cover border border-cyan-500/40 shrink-0"
          />
          <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            OptiGuard AI
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => {
                      setRoute(item.route);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-cyan-500/12 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300 border border-cyan-500/25'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-400'}`} />
                    <span className="truncate">{item.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <UserCircle className="w-5 h-5 text-slate-500" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
              {profile.displayName}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {firebaseUser ? 'Synced to Cloud' : 'Guest Workspace'}
            </p>
          </div>
        </div>

        {firebaseUser ? (
          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setRoute('auth')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-medium text-white transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In to Save Data
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-[#060D1F] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#091229]">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-[#091229] border-r border-slate-200 dark:border-slate-800 z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#060D1F]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">OptiGuard AI</span>
              <span className="text-slate-400 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {ROUTE_TITLES[route]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {liveMonitorActive && (
              <button
                type="button"
                onClick={() => setRoute('blink-monitor')}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-xs font-mono tabular-nums text-cyan-700 dark:text-cyan-300 whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                {liveBpm.toFixed(0)} BPM Live
              </button>
            )}

            <button
              type="button"
              onClick={() => setRoute('break-reminder')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              {breakTimerRunning ? `Break ${formattedTimer}` : 'Break Paused'}
            </button>

            <PWAInstallButton compact />

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setRoute('settings')}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              On-Device Privacy
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
