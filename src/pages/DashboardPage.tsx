import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  Bot,
  Clock,
  Eye,
  HeartHandshake,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';

export const DashboardPage: React.FC = () => {
  const {
    profile,
    sessions,
    assessments,
    challenges,
    breaksCompletedToday,
    setRoute,
    liveMonitorActive,
    liveBpm,
  } = useApp();

  const metrics = useMemo(() => {
    if (sessions.length === 0) {
      return {
        avgBpm: 0,
        latestStrain: 0,
        totalMinutes: 0,
      };
    }
    const avgBpm = sessions.reduce((acc, s) => acc + s.avgBpm, 0) / sessions.length;
    const latestStrain = sessions[0].strainScore;
    const totalMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    return {
      avgBpm: Number(avgBpm.toFixed(1)),
      latestStrain,
      totalMinutes,
    };
  }, [sessions]);

  const chartData = useMemo(() => {
    if (sessions.length === 0) {
      return [
        { label: 'Mon', bpm: 12, strain: 48 },
        { label: 'Tue', bpm: 14, strain: 40 },
        { label: 'Wed', bpm: 15, strain: 32 },
        { label: 'Thu', bpm: 16, strain: 26 },
      ];
    }
    return [...sessions]
      .slice(0, 7)
      .reverse()
      .map((s, idx) => ({
        label: new Date(s.createdAtIso).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }) || `S${idx + 1}`,
        bpm: Number(s.avgBpm.toFixed(1)),
        strain: s.strainScore,
      }));
  }, [sessions]);

  const latestAcuity = assessments.find((a) => a.assessmentType === 'acuity')?.acuityEstimate || '20/20 Baseline';
  const completedChallenges = challenges.filter((c) => c.completed).length;

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Welcome back, {profile.displayName.split(' ')[0]}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {profile.occupation} · {profile.wearsGlasses ? 'Glasses Compensation Enabled' : 'Standard Optical Profile'} · Target {profile.dailyScreenGoalHours}h/day
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRoute('blink-monitor')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Eye className="w-4 h-4" />
            {liveMonitorActive ? `Monitoring (${liveBpm.toFixed(0)} BPM)` : 'Start Blink Monitor'}
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Average Blink Rate</span>
            <Eye className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {metrics.avgBpm > 0 ? `${metrics.avgBpm} BPM` : 'No sessions'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Target range: 15–20 blinks/min
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Latest Strain Index</span>
            <Activity className="w-4 h-4 text-purple-500" />
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {sessions.length > 0 ? `${metrics.latestStrain}/100` : 'Unassessed'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {metrics.latestStrain <= 35 ? 'Low Fatigue Load' : metrics.latestStrain <= 65 ? 'Moderate Visual Load' : 'Elevated Strain Risk'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>20-20-20 Breaks Today</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {breaksCompletedToday}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Interval every {profile.breakIntervalMinutes} minutes
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Acuity & Challenges</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {latestAcuity}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {completedChallenges}/{challenges.length} wellness challenges done
          </div>
        </div>
      </div>

      {/* Main Split: Blink Trend Chart + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Blink Cadence vs. Visual Strain Trend
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Recent monitoring sessions ({metrics.totalMinutes} min recorded)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoute('reports')}
              className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
            >
              Full Weekly Report →
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="bpmGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="strainGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B152E',
                    borderColor: '#1E293B',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="bpm"
                  name="Blink Rate (BPM)"
                  stroke="#06B6D4"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#bpmGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="strain"
                  name="Strain Score"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#strainGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Recommended Next Actions
          </h3>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setRoute('self-assessment')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-cyan-500/40 text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-cyan-500 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Eyesight Acuity Check
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Generate Snellen & Tumbling-E test charts
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => setRoute('guided-relaxation')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-purple-500/40 text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <HeartHandshake className="w-4 h-4 text-purple-500 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Guided Eye Relaxation
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Voice-coached palming & focus shifts
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => setRoute('ai-assistant')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <Bot className="w-4 h-4 text-blue-500 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Ask AI Eye-Care Assistant
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Text chat or Live hands-free voice session
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => setRoute('risk-assessment')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-cyan-500/40 text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <Activity className="w-4 h-4 text-emerald-500 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    AI Strain Risk Evaluation
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Personalized vision therapy prescription
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Blink Sessions Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Recent Blink Sessions
          </h3>
          <button
            type="button"
            onClick={() => setRoute('blink-monitor')}
            className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
          >
            Record New Session
          </button>
        </div>

        {sessions.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No blink monitoring sessions logged yet. Start your first camera scan to record real blink cadence.
            </p>
            <button
              type="button"
              onClick={() => setRoute('blink-monitor')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
            >
              Open Blink Monitor
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium text-right">Avg BPM</th>
                  <th className="px-6 py-3 font-medium text-right">Duration</th>
                  <th className="px-6 py-3 font-medium text-right">Strain Score</th>
                  <th className="px-6 py-3 font-medium text-right">Confidence</th>
                  <th className="px-6 py-3 font-medium">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {sessions.slice(0, 5).map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="px-6 py-3 text-slate-700 dark:text-slate-200">
                      {new Date(s.createdAtIso).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                      {s.avgBpm.toFixed(1)}
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {s.durationMinutes} min
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {s.strainScore}/100
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {s.confidenceAvg}%
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {s.wearsGlassesMode ? 'Glasses-Adaptive' : 'Standard'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
