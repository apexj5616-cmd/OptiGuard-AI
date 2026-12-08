import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  HeartHandshake,
  Monitor,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { speakWithGeminiTTS, stopSpeaking } from '../lib/tts';

const CAUSES_DATA = [
  {
    category: 'Tear Film',
    title: 'Reduced Blink Frequency During Screen Focus',
    cause:
      'Normal resting blink rate is 15–20 blinks/minute. Cognitive concentration on screens drops blink rate by up to 60% and increases incomplete blinks, causing rapid corneal tear evaporation.',
    remedies: [
      'Run the OptiGuard Blink Monitor during deep work sessions.',
      'Practice 5 deliberate full eyelid closures every 20 minutes.',
      'Position monitor 15–20° below eye level to reduce exposed ocular surface area.',
    ],
  },
  {
    category: 'Accommodation',
    title: 'Ciliary Muscle Spasm & Near-Focus Lock',
    cause:
      'Holding focus at a fixed 50–70 cm distance for hours fatigues the ciliary body, leading to transient distance blur when looking up and dull brow headaches.',
    remedies: [
      'Follow the 20-20-20 horizon focus reset every 20 minutes.',
      'Perform Near-Far Focus Shifting exercises twice daily.',
      'Increase font scaling to 110–125% instead of leaning closer.',
    ],
  },
  {
    category: 'Lighting & Glare',
    title: 'Luminance Contrast & Specular Reflections',
    cause:
      'Working in a dark room with a high-brightness display or facing an unshaded window behind the monitor forces constant pupil adaptation and glare squint.',
    remedies: [
      'Match display brightness to surrounding room wall luminance.',
      'Place monitors perpendicular to windows rather than directly in front or behind.',
      'Use matte anti-glare coatings or bias lighting behind the display.',
    ],
  },
  {
    category: 'Refractive Load',
    title: 'Uncorrected Astigmatism or Outdated Prescriptions',
    cause:
      'Even a small 0.50D astigmatism or early presbyopia forces involuntary squinting when reading dense code or spreadsheets.',
    remedies: [
      'Run the OptiGuard Astigmatism Fan & Snellen check monthly.',
      'Ask an optometrist about task-specific intermediate computer lenses.',
      'Clean anti-reflective eyeglass coatings daily to eliminate haze.',
    ],
  },
];

export const CausesRemediesPage: React.FC = () => {
  const [filter, setFilter] = useState('All');
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);

  const categories = ['All', 'Tear Film', 'Accommodation', 'Lighting & Glare', 'Refractive Load'];
  const items = filter === 'All' ? CAUSES_DATA : CAUSES_DATA.filter((d) => d.category === filter);

  const handleSpeak = async (idx: number, item: (typeof CAUSES_DATA)[number]) => {
    if (speakingIdx === idx) {
      stopSpeaking();
      setSpeakingIdx(null);
      return;
    }
    setSpeakingIdx(idx);
    try {
      await speakWithGeminiTTS(
        `${item.title}. Cause: ${item.cause} Remedies: ${item.remedies.join(' ')}`,
        { style: 'Clear educational health narrator', voiceName: 'Kore' }
      );
    } finally {
      setSpeakingIdx(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Digital Eye Strain Causes & Clinical Remedies
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Understand the physiological drivers of Computer Vision Syndrome and evidence-based preventive actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B152E] border border-slate-200 dark:border-slate-800">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filter === c
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {items.map((item, idx) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
                  {item.category}
                </div>
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mt-0.5">
                  {item.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => void handleSpeak(idx, item)}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-cyan-500"
                aria-label="Listen to remedy"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {item.cause}
            </p>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Actionable Remedies
              </div>
              {item.remedies.map((r, rIdx) => (
                <div key={rIdx} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{r}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface TherapyRoutine {
  id: string;
  title: string;
  durationSec: number;
  benefit: string;
  voiceScript: string;
  mode: 'figure8' | 'nearfar' | 'palming' | 'blinking';
}

const THERAPY_ROUTINES: TherapyRoutine[] = [
  {
    id: 'figure8',
    title: 'Figure-8 Extraocular Tracking',
    durationSec: 45,
    benefit: 'Relieves extraocular muscle stiffness from static line-by-line reading.',
    voiceScript:
      'Follow the glowing cyan dot smoothly with your eyes only, keeping your head still. Breathe evenly as your eyes trace the wide infinity arc.',
    mode: 'figure8',
  },
  {
    id: 'nearfar',
    title: 'Near-Far Ciliary Focus Shifting',
    durationSec: 40,
    benefit: 'Exercises accommodative flexibility between close screen focus and distance relaxation.',
    voiceScript:
      'Hold your thumb ten inches from your nose. Focus on your thumb while the ring expands, then shift your gaze to a distant wall when the ring shrinks.',
    mode: 'nearfar',
  },
  {
    id: 'blinking',
    title: 'Complete Lid-Seal Blink Reset',
    durationSec: 30,
    benefit: 'Stimulates meibomian glands to restore the protective lipid tear layer.',
    voiceScript:
      'Gently close your eyelids completely as the circle contracts, pause for two full seconds without squeezing, then open softly.',
    mode: 'blinking',
  },
  {
    id: 'palming',
    title: 'Warm Palming Optic Rest',
    durationSec: 60,
    benefit: 'Provides zero-light sensory recovery for overworked retinal photoreceptors.',
    voiceScript:
      'Rub your palms together until warm, close your eyes, and cup your palms lightly over your eye sockets without pressing your eyelids. Rest in darkness.',
    mode: 'palming',
  },
];

export const GuidedRelaxationPage: React.FC = () => {
  const { incrementChallenge } = useApp();
  const [selected, setSelected] = useState<TherapyRoutine>(THERAPY_ROUTINES[0]);
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(THERAPY_ROUTINES[0].durationSec);
  const [phase, setPhase] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    setRemaining(selected.durationSec);
    setRunning(false);
    setPhase(0);
  }, [selected]);

  useEffect(() => {
    if (!running) return;
    const animId = window.setInterval(() => {
      setPhase((p) => p + 0.08);
    }, 40);
    const secId = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          setRunning(false);
          setCompletedCount((c) => c + 1);
          void incrementChallenge('vision_therapy_routine', 1);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(animId);
      window.clearInterval(secId);
    };
  }, [running, incrementChallenge]);

  const startWithVoice = async () => {
    setRemaining(selected.durationSec);
    setRunning(true);
    try {
      await speakWithGeminiTTS(selected.voiceScript, {
        style: 'Calm, meditative vision therapist',
        voiceName: 'Zephyr',
      });
    } catch {
      // Continue visual animation even if audio skipped
    }
  };

  // Compute animated coordinates for visual pacer
  const figX = Math.sin(phase) * 110;
  const figY = Math.sin(phase * 2) * 48;
  const scalePulse = 0.65 + 0.35 * Math.sin(phase * 0.9);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Guided Eye Relaxation & Vision Therapy
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Interactive ocular mobility and tear-film recovery drills with optional Gemini TTS voice coaching.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
          Routines Completed Today: {completedCount}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-4 space-y-2.5">
          {THERAPY_ROUTINES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelected(r)}
              className={`w-full text-left p-4 rounded-2xl border transition-colors space-y-1 ${
                selected.id === r.id
                  ? 'border-cyan-500 bg-cyan-500/10 dark:bg-cyan-500/15'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">{r.title}</span>
                <span className="font-mono text-cyan-600 dark:text-cyan-400">{r.durationSec}s</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {r.benefit}
              </p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <HeartHandshake className="w-5 h-5 text-purple-500" />
              <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                {selected.title}
              </h3>
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums text-cyan-600 dark:text-cyan-400">
              {remaining}s
            </div>
          </div>

          {/* Interactive Visual Therapy Stage */}
          <div className="relative h-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center overflow-hidden">
            {selected.mode === 'figure8' && (
              <>
                <svg className="w-72 h-36 opacity-30" viewBox="-130 -65 260 130">
                  <path
                    d="M 0,0 C 55,-60 110,-60 110,0 C 110,60 55,60 0,0 C -55,-60 -110,-60 -110,0 C -110,60 -55,60 0,0 Z"
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2"
                  />
                </svg>
                <div
                  className="absolute w-6 h-6 rounded-full bg-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.8)]"
                  style={{ transform: `translate(${figX}px, ${figY}px)` }}
                />
              </>
            )}

            {selected.mode === 'nearfar' && (
              <div className="flex flex-col items-center gap-4">
                <div
                  className="w-28 h-28 rounded-full border-2 border-cyan-400 flex items-center justify-center text-xs font-mono text-cyan-200"
                  style={{ transform: `scale(${scalePulse})` }}
                >
                  {scalePulse > 0.72 ? 'LOOK FAR (20 FT)' : 'FOCUS NEAR (10 IN)'}
                </div>
              </div>
            )}

            {selected.mode === 'blinking' && (
              <div className="flex flex-col items-center gap-3">
                <Eye
                  className="w-20 h-20 text-purple-400 transition-transform"
                  style={{ transform: `scaleY(${scalePulse > 0.68 ? 1 : 0.15})` }}
                />
                <span className="text-xs font-mono text-slate-300">
                  {scalePulse > 0.68 ? 'OPEN SOFTLY' : 'CLOSE & HOLD 2 SECONDS'}
                </span>
              </div>
            )}

            {selected.mode === 'palming' && (
              <div className="text-center space-y-2 px-6">
                <div className="w-20 h-20 rounded-full bg-purple-500/15 border border-purple-500/30 mx-auto flex items-center justify-center">
                  <span className="text-xs font-mono text-purple-300">REST</span>
                </div>
                <p className="text-xs text-slate-400 max-w-sm">
                  Cup warm palms gently over closed eyes. Breathe slowly in for 4s, out for 6s.
                </p>
              </div>
            )}
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {selected.voiceScript}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {!running ? (
              <button
                type="button"
                onClick={() => void startWithVoice()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition-colors"
              >
                <Play className="w-4 h-4" />
                Start Guided Exercise
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  stopSpeaking();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors"
              >
                <Square className="w-4 h-4" />
                Stop Exercise
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ScreenSetupPage: React.FC = () => {
  const { incrementChallenge } = useApp();
  const [screenInches, setScreenInches] = useState(24);
  const [distanceCm, setDistanceCm] = useState(60);
  const [ambientLux, setAmbientLux] = useState<'dark' | 'balanced' | 'bright'>('balanced');
  const [checklist, setChecklist] = useState([false, false, false, false]);
  const [audited, setAudited] = useState(false);

  const recommendedMinCm = Math.round(screenInches * 2.2);
  const recommendedMaxCm = Math.round(screenInches * 2.8);
  const distanceHealthy = distanceCm >= recommendedMinCm && distanceCm <= recommendedMaxCm;

  const items = [
    'Top bezel of monitor sits at or slightly below seated eye level (15–20° downward gaze)',
    'Screen tilted back 10–15° to match natural downward gaze angle',
    'No direct window or bright overhead lamp reflecting on the display surface',
    'System text scaling & contrast comfortable without leaning forward',
  ];

  const handleConfirmAudit = async () => {
    setAudited(true);
    await incrementChallenge('screen_ergonomics_audit', 1);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
          Healthy Screen & Ergonomics Calibrator
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Calculate ideal monitor viewing distance, gaze angle, and ambient brightness balance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Monitor className="w-4 h-4 text-cyan-500" />
            Display Geometry Calculator
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Display Diagonal Size</span>
              <span className="font-mono tabular-nums font-semibold">{screenInches} inches</span>
            </div>
            <input
              type="range"
              min={13}
              max={38}
              value={screenInches}
              onChange={(e) => setScreenInches(Number(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Your Current Eye-to-Screen Distance</span>
              <span className="font-mono tabular-nums font-semibold">{distanceCm} cm</span>
            </div>
            <input
              type="range"
              min={30}
              max={110}
              value={distanceCm}
              onChange={(e) => setDistanceCm(Number(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F] space-y-1.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Recommended Ergonomic Zone for {screenInches}" Display
            </div>
            <div className="font-mono text-lg font-bold tabular-nums text-cyan-600 dark:text-cyan-400">
              {recommendedMinCm} – {recommendedMaxCm} cm
            </div>
            <div className={`text-xs font-medium ${distanceHealthy ? 'text-emerald-500' : 'text-amber-500'}`}>
              {distanceHealthy
                ? 'Your current viewing distance is in the optimal comfort zone.'
                : distanceCm < recommendedMinCm
                ? `Move monitor ${recommendedMinCm - distanceCm} cm further back to reduce convergence strain.`
                : `Consider zooming text +15% or moving ${distanceCm - recommendedMaxCm} cm closer.`}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Ambient Room Brightness
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['dark', 'Dim / Night'],
                  ['balanced', 'Indirect Day'],
                  ['bright', 'Bright Office'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAmbientLux(key)}
                  className={`py-2 rounded-xl text-xs font-medium border transition-colors ${
                    ambientLux === key
                      ? 'bg-cyan-500/15 border-cyan-500 text-cyan-600 dark:text-cyan-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ambientLux === 'dark'
                ? 'Set monitor brightness to 25–35% and add warm bias lighting behind the display.'
                : ambientLux === 'balanced'
                ? 'Target 45–60% display brightness (~120–160 nits) with neutral white balance.'
                : 'Use 70–80% display brightness and verify overhead glare shields.'}
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Workstation Ergonomics Checklist
            </h3>
            <div className="space-y-3">
              {items.map((label, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/30"
                >
                  <input
                    type="checkbox"
                    checked={checklist[idx]}
                    onChange={() =>
                      setChecklist((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                    }
                    className="mt-0.5 accent-cyan-500"
                  />
                  <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleConfirmAudit}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            {audited ? 'Workstation Audit Logged' : 'Complete Ergonomics Audit'}
          </button>
        </div>
      </div>
    </div>
  );
};
