import React, { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Building2,
  CheckCircle2,
  Download,
  Focus,
  Glasses,
  Moon,
  Pause,
  Play,
  ShieldCheck,
  Sun,
  UserCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FocusModePage: React.FC = () => {
  const { setBreakTimerRunning, setRoute, liveMonitorActive } = useApp();
  const [preset, setPreset] = useState<'pomodoro' | 'deep50' | 'enterprise'>('pomodoro');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [active, setActive] = useState(false);

  const selectPreset = (p: 'pomodoro' | 'deep50' | 'enterprise') => {
    setPreset(p);
    setActive(false);
    setSecondsLeft(p === 'pomodoro' ? 25 * 60 : p === 'deep50' ? 50 * 60 : 40 * 60);
  };

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
          Business & Deep Focus Mode
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Pair uninterrupted sprint blocks with automatic background 20-20-20 ocular protection.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-8 space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['pomodoro', '25m Focus Sprint'],
              ['deep50', '50m Deep Work'],
              ['enterprise', '40m Enterprise Block'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => selectPreset(key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                preset === key
                  ? 'bg-cyan-600 border-cyan-600 text-white'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="py-6 text-center space-y-2">
          <div className="font-mono text-6xl font-bold tabular-nums text-slate-900 dark:text-white">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {liveMonitorActive
              ? 'Background Blink Guardian Active'
              : 'Low-distraction workspace timer active'}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              const next = !active;
              setActive(next);
              if (next) setBreakTimerRunning(true);
            }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition-colors"
          >
            {active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {active ? 'Pause Focus Block' : 'Start Focus & Eye Guard'}
          </button>

          <button
            type="button"
            onClick={() => setRoute('blink-monitor')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Focus className="w-4 h-4 text-purple-500" />
            Configure Blink Guard
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Building2 className="w-4 h-4 text-blue-500" />
          Team & Workplace Ergonomics Standard
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Recommended for software engineering, finance, and academic teams: enforce 40-minute maximum continuous near-focus blocks paired with low-CPU background break notifications and matte lighting verification.
        </p>
      </div>
    </div>
  );
};

export const SettingsPrivacyPage: React.FC = () => {
  const {
    theme,
    toggleTheme,
    profile,
    updateProfile,
    sessions,
    assessments,
    notificationsEnabled,
    requestNotifications,
  } = useApp();

  const [savedToast, setSavedToast] = useState(false);

  const exportPersonalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      blinkSessions: sessions,
      assessments,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'optiguard-personal-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
          Settings & Privacy Center
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage appearance, hardware battery efficiency, background alerts, and data ownership.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Appearance Mode
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Switch between Dark Navy Clinical Mode and Light Daylight Mode
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-500" />}
            {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <BatteryCharging className="w-4 h-4 text-emerald-500" />
              Camera Sampling Rate (CPU / Thermal Cap)
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Lower FPS saves battery while maintaining accurate blink tracking
            </div>
          </div>
          <select
            value={profile.batterySaverFps}
            onChange={(e) => {
              void updateProfile({ batterySaverFps: Number(e.target.value) });
              setSavedToast(true);
              setTimeout(() => setSavedToast(false), 2000);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060D1F] text-xs font-mono text-slate-900 dark:text-white"
          >
            <option value={5}>5 FPS (Ultra Eco)</option>
            <option value={8}>8 FPS (Balanced)</option>
            <option value={12}>12 FPS (High Precision)</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Background Notification Permission
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Allow 20-20-20 break and dry-eye reminders when minimized
            </div>
          </div>
          <button
            type="button"
            onClick={() => void requestNotifications()}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
          >
            {notificationsEnabled ? 'Enabled' : 'Enable Alerts'}
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            On-Device Computer Vision Privacy Guarantee
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            OptiGuard AI processes webcam landmarks locally in your browser using MediaPipe WASM. Raw camera frames or facial images are never transmitted to any external server or stored in cloud databases.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={exportPersonalData}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="w-4 h-4" />
              Download My Wellness JSON
            </button>
            {savedToast && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Preference Updated
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const { profile, updateProfile, firebaseUser, sessions, assessments } = useApp();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [occupation, setOccupation] = useState(profile.occupation);
  const [wearsGlasses, setWearsGlasses] = useState(profile.wearsGlasses);
  const [goalHours, setGoalHours] = useState(profile.dailyScreenGoalHours);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        displayName,
        occupation,
        wearsGlasses,
        dailyScreenGoalHours: goalHours,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
          User Ocular Profile
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Personalize glasses compensation, occupational screen targets, and review saved baselines.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4"
        >
          <div className="flex items-center gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
              {profile.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserCircle className="w-7 h-7 text-slate-500" />
              )}
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white">{profile.displayName}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {firebaseUser ? profile.email : 'Guest Session (Sign in to sync across devices)'}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={120}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060D1F] text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Primary Screen Role
            </label>
            <select
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060D1F] text-sm text-slate-900 dark:text-white"
            >
              <option>Software & Knowledge Work</option>
              <option>University / Graduate Student</option>
              <option>Design & Video Production</option>
              <option>Finance & Data Operations</option>
              <option>Remote Corporate Team</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Daily Screen Limit Target</span>
              <span className="font-mono tabular-nums">{goalHours} hrs</span>
            </div>
            <input
              type="range"
              min={2}
              max={14}
              value={goalHours}
              onChange={(e) => setGoalHours(Number(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
            <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
              <Glasses className="w-4 h-4 text-cyan-500" />
              <span>I wear glasses or corrective lenses during screen time</span>
            </div>
            <input
              type="checkbox"
              checked={wearsGlasses}
              onChange={(e) => setWearsGlasses(e.target.checked)}
              className="w-4 h-4 accent-cyan-500"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition-colors"
          >
            {saved ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Profile Updated
              </>
            ) : saving ? (
              'Saving...'
            ) : (
              'Save Profile Settings'
            )}
          </button>
        </form>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Saved Vision Baselines
          </h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F]">
              <div className="text-xs text-slate-500 dark:text-slate-400">Blink Sessions</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {sessions.length}
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F]">
              <div className="text-xs text-slate-500 dark:text-slate-400">Assessments</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {assessments.length}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Recent Acuity & Risk Checks
            </div>
            {assessments.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete an eyesight or risk assessment to record your baseline.
              </p>
            ) : (
              assessments.slice(0, 4).map((a) => (
                <div
                  key={a.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                >
                  <div className="flex justify-between font-semibold text-slate-900 dark:text-white">
                    <span className="capitalize">{a.assessmentType} Check</span>
                    <span className="font-mono text-cyan-600 dark:text-cyan-400">
                      {a.acuityEstimate} · {a.score}/100
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 line-clamp-2">{a.summary}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
