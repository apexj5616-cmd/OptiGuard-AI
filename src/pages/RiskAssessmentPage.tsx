import React, { useState } from 'react';
import { Activity, CheckCircle2, Loader2, ShieldAlert, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RiskAssessmentResult } from '../types/optiguard';
import { speakWithGeminiTTS } from '../lib/tts';
import { postJson } from '../lib/api';

const SYMPTOM_OPTIONS = [
  'Dry or gritty eyes',
  'Blurred near or distance focus',
  'Forehead or temple headache',
  'Light sensitivity / screen glare',
  'Neck or shoulder tension',
  'Double vision after long reading',
];

export const RiskAssessmentPage: React.FC = () => {
  const { profile, sessions, assessments, addAssessment } = useApp();

  const latestBpm = sessions[0]?.avgBpm || 12;
  const latestAcuity = assessments.find((a) => a.assessmentType === 'acuity')?.acuityEstimate || '20/20 baseline';

  const [dailyHours, setDailyHours] = useState(profile.dailyScreenGoalHours || 8);
  const [avgBpm, setAvgBpm] = useState(latestBpm);
  const [breakFreq, setBreakFreq] = useState(profile.breakIntervalMinutes || 35);
  const [lighting, setLighting] = useState('Balanced indirect room lighting');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['Dry or gritty eyes']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RiskAssessmentResult | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const toggleSymptom = (sym: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const runAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await postJson<RiskAssessmentResult>('/api/gemini/risk-assessment', {
        dailyScreenHours: dailyHours,
        avgBpm,
        breakFrequencyMinutes: breakFreq,
        ambientLighting: lighting,
        wearsGlasses: profile.wearsGlasses,
        symptoms: selectedSymptoms,
        acuityEstimate: latestAcuity,
      });
      setResult(data);

      const validRisk =
        data.riskLevel === 'Low' ||
        data.riskLevel === 'Moderate' ||
        data.riskLevel === 'Elevated' ||
        data.riskLevel === 'High'
          ? data.riskLevel
          : 'Moderate';

      await addAssessment({
        assessmentType: 'risk',
        score: Number(data.strainScore || 45),
        riskLevel: validRisk,
        acuityEstimate: latestAcuity,
        summary: data.summary || 'AI eye-strain risk assessment completed.',
        recommendations: data.recommendations || [],
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate risk');
    } finally {
      setLoading(false);
    }
  };

  const speakSummary = async () => {
    if (!result) return;
    setSpeaking(true);
    try {
      await speakWithGeminiTTS(
        `Your digital eye strain score is ${result.strainScore} out of 100, classified as ${result.riskLevel} risk. ${result.summary}`,
        { style: 'Clear, calm clinical guidance', voiceName: 'Kore' }
      );
    } finally {
      setSpeaking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
          AI Eye-Strain Risk & Personalized Therapy Engine
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Combines blink cadence, screen duration, lighting contrast, and symptoms to generate a personalized vision therapy plan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={runAssessment}
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-5"
        >
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Daily Screen Exposure</span>
              <span className="font-mono tabular-nums">{dailyHours} hrs/day</span>
            </div>
            <input
              type="range"
              min={1}
              max={16}
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Measured Blink Rate</span>
              <span className="font-mono tabular-nums">{avgBpm} BPM</span>
            </div>
            <input
              type="range"
              min={3}
              max={25}
              step={0.5}
              value={avgBpm}
              onChange={(e) => setAvgBpm(Number(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Current Break Interval</span>
              <span className="font-mono tabular-nums">Every {breakFreq} min</span>
            </div>
            <input
              type="range"
              min={15}
              max={120}
              step={5}
              value={breakFreq}
              onChange={(e) => setBreakFreq(Number(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Workspace Lighting Environment
            </label>
            <select
              value={lighting}
              onChange={(e) => setLighting(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060D1F] text-sm text-slate-900 dark:text-white"
            >
              <option>Balanced indirect room lighting</option>
              <option>Dim dark room with bright monitor</option>
              <option>Overhead fluorescent glare</option>
              <option>Direct window backlight behind monitor</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Active Ocular Symptoms
            </label>
            <div className="grid grid-cols-1 gap-2">
              {SYMPTOM_OPTIONS.map((sym) => {
                const checked = selectedSymptoms.includes(sym);
                return (
                  <label
                    key={sym}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSymptom(sym)}
                      className="accent-cyan-500"
                    />
                    <span>{sym}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
            {loading ? 'Generating AI Evaluation...' : 'Evaluate Eye-Strain Risk'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          {!result ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-10 text-center space-y-3">
              <ShieldAlert className="w-10 h-10 text-cyan-500 mx-auto" />
              <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Ready for AI Risk & Therapy Analysis
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Adjust your screen hours, measured blink rate, and symptoms on the left to generate a clinical-grade strain breakdown and personalized vision therapy sequence.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Predicted Digital Eye-Strain Risk
                    </div>
                    <div className="flex items-baseline gap-3 mt-1">
                      <span className="font-mono text-4xl font-bold tabular-nums text-slate-900 dark:text-white">
                        {result.strainScore}/100
                      </span>
                      <span className="text-sm font-semibold text-cyan-600 dark:text-cyan-400">
                        {result.riskLevel} Risk
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={speakSummary}
                    disabled={speaking}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Volume2 className="w-4 h-4 text-purple-500" />
                    {speaking ? 'Speaking...' : 'Listen to Summary'}
                  </button>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {result.summary}
                </p>

                {result.keyDrivers && result.keyDrivers.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      Primary Strain Drivers
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                      {result.keyDrivers.map((d, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-cyan-500 font-bold">·</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {result.therapyRoutine && result.therapyRoutine.length > 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4">
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    Personalized Vision Therapy Routine
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {result.therapyRoutine.map((step, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                          <span>0{i + 1}. {step.title}</span>
                          <span className="font-mono text-slate-500">{step.duration}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {step.instruction}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.recommendations && result.recommendations.length > 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-3">
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    Workstation & Ergonomic Action Plan
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    {result.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
