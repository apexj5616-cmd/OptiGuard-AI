import React from 'react';
import { ArrowLeft, CheckCircle2, LogIn, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AuthPage: React.FC = () => {
  const { signIn, authError, setRoute, firebaseUser } = useApp();

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#060D1F] p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-8 space-y-6">
        <button
          type="button"
          onClick={() => setRoute('landing')}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Overview
        </button>

        <div className="flex items-center gap-4">
          <img
            src="/assets/aistudio/Guard_0726f3a5.jpeg"
            alt="OptiGuard AI"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl object-cover border border-cyan-500/40"
          />
          <div>
            <h1 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              Sign in to OptiGuard AI
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sync blink sessions, vision tests, and weekly reports securely.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-cyan-500 mt-0.5 shrink-0" />
            <span>Private cloud persistence for blink telemetry and acuity baselines</span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-cyan-500 mt-0.5 shrink-0" />
            <span>Personalized AI eye-strain risk assessments and therapy streaks</span>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
            <span>Webcam frames never leave your browser</span>
          </div>
        </div>

        {authError && (
          <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300">
            {authError}
          </div>
        )}

        <div className="space-y-3">
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => setRoute('dashboard')}
              className="w-full py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition-colors"
            >
              Continue as {firebaseUser.displayName || firebaseUser.email}
            </button>
          ) : (
            <button
              type="button"
              onClick={signIn}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Continue with Google Account
            </button>
          )}

          <button
            type="button"
            onClick={() => setRoute('dashboard')}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium text-xs transition-colors"
          >
            Continue in Guest Mode (Local Session)
          </button>
        </div>
      </div>
    </div>
  );
};
