import React from 'react';
import {
  Activity,
  ArrowRight,
  Bot,
  Clock,
  Eye,
  HeartHandshake,
  MapPin,
  Moon,
  Shield,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PWAInstallButton } from '../components/PWAControls';

export const LandingPage: React.FC = () => {
  const { setRoute, theme, toggleTheme, firebaseUser } = useApp();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060D1F] dark:text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 zones only */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#060D1F]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setRoute('landing')}
            className="flex items-center gap-3 whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/Guard_0726f3a5.jpeg"
              alt="OptiGuard AI"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl object-cover border border-cyan-500/40"
            />
            <span className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white">
              OptiGuard AI
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#capabilities" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0">
              Blink AI
            </a>
            <a href="#therapy" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0">
              Vision Therapy
            </a>
            <a href="#privacy" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0">
              Privacy
            </a>
            <button
              type="button"
              onClick={() => setRoute('optometrist')}
              className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0"
            >
              Find Care
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRoute(firebaseUser ? 'dashboard' : 'auth')}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {firebaseUser ? 'Open Dashboard' : 'Launch OptiGuard'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="text-xs font-medium tracking-wide text-cyan-700 dark:text-cyan-400">
              Preventive Ocular Wellness · On-Device MediaPipe · Zero-Plugin PWA
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] tracking-tight text-slate-900 dark:text-white max-w-2xl">
              Protect your vision during every hour on screen
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              OptiGuard AI combines low-CPU MediaPipe blink and gaze tracking, smart 20-20-20 background reminders, interactive eyesight acuity charts, and voice-guided vision therapy in one privacy-first platform.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => setRoute('blink-monitor')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition-colors whitespace-nowrap"
              >
                Start Live Blink Monitor
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRoute('dashboard')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium text-sm transition-colors whitespace-nowrap"
              >
                Explore Workspace
              </button>
              <PWAInstallButton />
            </div>

            <div className="pt-4 grid grid-cols-3 gap-6 border-t border-slate-200 dark:border-slate-800/80 max-w-xl">
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                  15–20
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Healthy resting blinks/min
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-cyan-600 dark:text-cyan-400">
                  100%
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Local camera processing
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-purple-600 dark:text-purple-400">
                  4–15 FPS
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Battery-saver eye scan
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  OptiGuard AI Vision Shield
                </p>
                <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-white">
                  Your Vision, Our Priority
                </h2>
              </div>
              <span className="font-mono text-xs tabular-nums text-cyan-600 dark:text-cyan-400">
                Glasses-Ready
              </span>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#060D1F] aspect-square max-h-[340px] mx-auto w-full flex items-center justify-center">
              <img
                src="/assets/aistudio/Guard_0726f3a5.jpeg"
                alt="OptiGuard AI Brand Shield"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F]/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">Acuity & Therapy</div>
                <div className="font-medium text-slate-900 dark:text-white mt-0.5">
                  Snellen & Tumbling-E Charts
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F]/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">AI Clinical Guide</div>
                <div className="font-medium text-slate-900 dark:text-white mt-0.5">
                  Chat, TTS & Live Voice
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="capabilities" className="border-t border-slate-200 dark:border-slate-800/80 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
              01. Intelligent Digital Eye Protection
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
              Built for sustained focus without tear-film fatigue
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <button
              type="button"
              onClick={() => setRoute('blink-monitor')}
              className="md:col-span-2 text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 hover:border-cyan-500/40 transition-colors space-y-3"
            >
              <Eye className="w-6 h-6 text-cyan-500" />
              <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                Glasses-Adaptive MediaPipe Blink & Gaze Engine
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                Detects subtle eyelid closure and iris gaze direction even through prescription or anti-glare glasses. Throttled frame sampling (4–15 FPS) prevents thermal throttling and keeps background data usage near zero.
              </p>
              <div className="text-xs font-medium text-cyan-600 dark:text-cyan-400 pt-1">
                Open Live Blink Monitor →
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRoute('break-reminder')}
              className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 hover:border-blue-500/40 transition-colors space-y-3"
            >
              <Clock className="w-6 h-6 text-blue-500" />
              <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                Background 20-20-20 Alerts
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Web Worker countdown and native browser notifications keep working when tabs are minimized, paired with calm voice cues.
              </p>
              <div className="text-xs font-medium text-blue-600 dark:text-blue-400 pt-1">
                Configure Break Timer →
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRoute('self-assessment')}
              className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 hover:border-purple-500/40 transition-colors space-y-3"
            >
              <Sparkles className="w-6 h-6 text-purple-500" />
              <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                Eyesight Level Test Generator
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Dynamically generates calibrated Snellen, Tumbling-E, Astigmatism Fan, and Contrast Sensitivity chart images to estimate acuity level.
              </p>
              <div className="text-xs font-medium text-purple-600 dark:text-purple-400 pt-1">
                Run Acuity Check →
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRoute('ai-assistant')}
              className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 hover:border-cyan-500/40 transition-colors space-y-3"
            >
              <Bot className="w-6 h-6 text-cyan-500" />
              <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                AI Eye-Care & Live Voice Coach
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Multi-turn AI eye-care assistant with spoken TTS answers and hands-free Live voice consultations so you can rest your eyes while listening.
              </p>
              <div className="text-xs font-medium text-cyan-600 dark:text-cyan-400 pt-1">
                Consult OptiGuard AI →
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRoute('reports')}
              className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 hover:border-blue-500/40 transition-colors space-y-3"
            >
              <Activity className="w-6 h-6 text-blue-500" />
              <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                Weekly Visual Fatigue Analytics
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Track 7-day blink cadence, strain risk scores, and break adherence with AI-synthesized weekly ocular insights.
              </p>
              <div className="text-xs font-medium text-blue-600 dark:text-blue-400 pt-1">
                View Health Reports →
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Therapy & Privacy */}
      <section id="therapy" className="border-t border-slate-200 dark:border-slate-800/80 py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-8 space-y-4">
            <HeartHandshake className="w-6 h-6 text-purple-500" />
            <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              Personalized Vision Therapy Routines
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Follow interactive eye-relaxation animations—Palming warmth recovery, Figure-8 extraocular muscle tracking, Near-Far ciliary focus shifting, and saccadic drills—paired with spoken Gemini TTS coaching.
            </p>
            <button
              type="button"
              onClick={() => setRoute('guided-relaxation')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-purple-600 dark:text-purple-400 hover:underline"
            >
              Launch Guided Relaxation
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div id="privacy" className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-8 space-y-4">
            <Shield className="w-6 h-6 text-emerald-500" />
            <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              Zero-Upload Camera Privacy Architecture
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              All webcam frames stay strictly inside your browser memory using client-side MediaPipe landmark inference. Only numerical summaries (blinks per minute, strain score) are persisted to your private profile when signed in.
            </p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setRoute('settings')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Inspect Privacy Center
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRoute('optometrist')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:underline"
              >
                <MapPin className="w-4 h-4" />
                Find Optometrist
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800/80 py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-200">OptiGuard AI</span>
            <span>·</span>
            <span>Preventive Digital Eye Strain Awareness & Wellness Platform</span>
          </div>
          <div>Informational wellness guidance only; not a substitute for clinical diagnosis.</div>
        </div>
      </footer>
    </div>
  );
};
