import React, { useState } from 'react';
import { Bell, BellRing, CheckCircle2, Clock, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { speakWithGeminiTTS } from '../lib/tts';

export const BreakReminderPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    breakTimerRunning,
    setBreakTimerRunning,
    secondsUntilBreak,
    resetBreakTimer,
    breaksCompletedToday,
    markBreakCompleted,
    notificationsEnabled,
    requestNotifications,
  } = useApp();

  const [speaking, setSpeaking] = useState(false);

  const mins = Math.floor(secondsUntilBreak / 60);
  const secs = secondsUntilBreak % 60;
  const totalSec = profile.breakIntervalMinutes * 60;
  const pct = Math.max(0, Math.min(100, Math.round(((totalSec - secondsUntilBreak) / totalSec) * 100)));

  const handleVoiceCue = async () => {
    setSpeaking(true);
    try {
      await speakWithGeminiTTS(
        'Time for your 20 20 20 eye break. Gently shift your gaze to an object twenty feet away for twenty seconds, and allow your eyelids to blink slowly five times.',
        { style: 'Warm, soothing wellness coach', voiceName: 'Kore' }
      );
    } finally {
      setSpeaking(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
          Smart 20-20-20 Break Scheduler
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Runs in a dedicated background Web Worker so reminders fire reliably even when the tab is minimized.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        <div className="md:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-8 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
              Next Far-Focus Recovery
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {pct}% elapsed
            </span>
          </div>

          <div className="py-4 text-center space-y-2">
            <div className="font-mono text-6xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every {profile.breakIntervalMinutes} min · Look 20 ft away for 20 sec
            </p>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-cyan-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setBreakTimerRunning(!breakTimerRunning)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition-colors"
            >
              {breakTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {breakTimerRunning ? 'Pause Timer' : 'Start Background Timer'}
            </button>

            <button
              type="button"
              onClick={markBreakCompleted}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              Complete Break Now
            </button>

            <button
              type="button"
              onClick={resetBreakTimer}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </div>

        <div className="md:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-5">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Breaks Completed Today</div>
            <div className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
              {breaksCompletedToday}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Break Cadence (Minutes)
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[15, 20, 30, 45].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => void updateProfile({ breakIntervalMinutes: m })}
                  className={`py-2 rounded-xl text-xs font-mono font-semibold border transition-colors ${
                    profile.breakIntervalMinutes === m
                      ? 'bg-cyan-500/15 border-cyan-500 text-cyan-600 dark:text-cyan-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => void requestNotifications()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {notificationsEnabled ? (
                <>
                  <BellRing className="w-4 h-4 text-emerald-500" />
                  Background Notifications Enabled
                </>
              ) : (
                <>
                  <Bell className="w-4 h-4 text-cyan-500" />
                  Enable Desktop / Mobile Alerts
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleVoiceCue}
              disabled={speaking}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
            >
              <Volume2 className="w-4 h-4" />
              {speaking ? 'Speaking Break Guidance...' : 'Play Spoken 20-20-20 Cue'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
            <Clock className="w-4 h-4 text-cyan-500" />
            Every 20 Minutes
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Interrupts continuous near-focus ciliary muscle lock before accommodative spasm sets in.
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-semibold text-slate-900 dark:text-white">20 Feet Distance</div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Looking out a window or down a hallway lets the crystalline lens flatten and relax completely.
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-semibold text-slate-900 dark:text-white">20 Seconds + Slow Blinks</div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Triggers meibomian gland lipid expression to stabilize the tear film against dry-eye glare.
          </p>
        </div>
      </div>
    </div>
  );
};
