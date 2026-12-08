import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  Flame,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { postJson } from '../lib/api';

export const ReportsPage: React.FC = () => {
  const { sessions, assessments, breaksCompletedToday } = useApp();
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const weeklyData = useMemo(() => {
    if (sessions.length === 0) {
      return [
        { day: 'Mon', avgBpm: 12.1, strain: 48 },
        { day: 'Tue', avgBpm: 13.4, strain: 41 },
        { day: 'Wed', avgBpm: 14.9, strain: 34 },
        { day: 'Thu', avgBpm: 15.8, strain: 28 },
        { day: 'Fri', avgBpm: 16.4, strain: 24 },
      ];
    }
    return [...sessions]
      .slice(0, 7)
      .reverse()
      .map((s) => ({
        day: new Date(s.createdAtIso).toLocaleDateString(undefined, { weekday: 'short' }),
        avgBpm: Number(s.avgBpm.toFixed(1)),
        strain: s.strainScore,
      }));
  }, [sessions]);

  const generateWeeklyNarrative = async () => {
    setLoadingAi(true);
    setError(null);
    try {
      const summaryText = `Sessions count: ${sessions.length}. Latest avg BPM: ${sessions[0]?.avgBpm ?? 14}. Latest strain: ${sessions[0]?.strainScore ?? 32}/100. Breaks completed today: ${breaksCompletedToday}. Latest assessments: ${assessments.slice(0, 3).map((a) => `${a.assessmentType}:${a.score}`).join(', ') || 'None yet'}.`;
      const data = await postJson<{ report?: string }>('/api/gemini/weekly-report', {
        sessionsSummary: summaryText,
      });
      setAiReport(data.report || '');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to synthesize report');
    } finally {
      setLoadingAi(false);
    }
  };

  const exportCsv = () => {
    const header = 'Date,Avg_BPM,Min_BPM,Total_Blinks,Duration_Min,Strain_Score,Confidence\n';
    const rows = sessions
      .map(
        (s) =>
          `${s.createdAtIso},${s.avgBpm},${s.minBpm},${s.totalBlinks},${s.durationMinutes},${s.strainScore},${s.confidenceAvg}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'optiguard-weekly-eye-health.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Weekly Eye Health & Visual Fatigue Reports
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track weekly blink cadence progression, visual fatigue load, and exportable clinical summaries.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void generateWeeklyNarrative()}
            disabled={loadingAi}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap"
          >
            {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate AI Weekly Digest
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <BarChart3 className="w-4 h-4 text-cyan-500" />
          7-Day Blink Rate & Fatigue Distribution
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#94A3B8' }} />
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
              <Bar dataKey="avgBpm" name="Avg Blinks/Min" fill="#06B6D4" radius={[6, 6, 0, 0]} />
              <Bar dataKey="strain" name="Fatigue Index" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      {aiReport && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-3">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            AI Visual Fatigue Summary
          </h3>
          <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
            {aiReport}
          </div>
        </div>
      )}
    </div>
  );
};

export const ChallengesPage: React.FC = () => {
  const { challenges, incrementChallenge } = useApp();

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
          Ocular Wellness Challenges & Streaks
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Build consistent protective screen habits across blink cadence, 20-20-20 breaks, and vision therapy.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {challenges.map((ch) => {
          const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));
          return (
            <div
              key={ch.challengeKey}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-cyan-600 dark:text-cyan-400">
                    <Flame className="w-4 h-4 text-amber-500" />
                    <span className="font-mono tabular-nums">{ch.streakDays}-day streak</span>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {ch.progress}/{ch.target}
                  </span>
                </div>
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  {ch.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {ch.description}
                </p>
              </div>

              <div className="space-y-3">
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      ch.completed ? 'bg-emerald-500' : 'bg-cyan-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {ch.completed ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                    <CheckCircle2 className="w-4 h-4" />
                    Challenge Completed
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void incrementChallenge(ch.challengeKey, 1)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
                  >
                    <Award className="w-3.5 h-3.5" />
                    Log +1 Progress
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface OptometristPlace {
  title: string;
  uri: string;
  snippets: string[];
}

export const OptometristPage: React.FC = () => {
  const [cityQuery, setCityQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [markdown, setMarkdown] = useState('');
  const [places, setPlaces] = useState<OptometristPlace[]>([]);

  const searchClinics = async (useGeo: boolean) => {
    setLoading(true);
    setError(null);
    try {
      let latitude: number | undefined;
      let longitude: number | undefined;

      if (useGeo && navigator.geolocation) {
        await new Promise<void>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              latitude = pos.coords.latitude;
              longitude = pos.coords.longitude;
              resolve();
            },
            (err) => reject(err),
            { timeout: 8000 }
          );
        }).catch(() => {
          // Fall back to text search if geolocation blocked
        });
      }

      const data = await postJson<{
        markdown?: string;
        places?: OptometristPlace[];
      }>('/api/gemini/optometrists', {
        queryText: cityQuery || (useGeo ? '' : 'San Francisco, CA'),
        latitude,
        longitude,
      });
      setMarkdown(data.markdown || '');
      setPlaces(data.places || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to search nearby clinics');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
          Find an Optometrist or Eye Care Clinic
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Locate licensed optometrists for comprehensive dry-eye evaluations, refraction exams, and computer eyewear fitting.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Enter city, neighborhood, or ZIP code (e.g., Seattle, WA)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060D1F] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="button"
            onClick={() => void searchClinics(false)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
            Search Clinics
          </button>
          <button
            type="button"
            onClick={() => void searchClinics(true)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Navigation className="w-4 h-4 text-blue-500" />
            Use My Location
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      {places.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {places.map((p, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  {p.title}
                </h3>
                {p.uri && (
                  <a
                    href={p.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    Google Maps
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              {p.snippets.length > 0 && (
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {p.snippets[0]}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {markdown && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-2">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Clinic Overview & Exam Preparation
          </div>
          <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
            {markdown}
          </div>
        </div>
      )}
    </div>
  );
};
