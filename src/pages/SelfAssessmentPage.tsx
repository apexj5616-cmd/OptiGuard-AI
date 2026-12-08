import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, Eye, RefreshCw, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

type ChartMode = 'snellen' | 'tumbling_e' | 'astigmatism' | 'contrast';

interface AcuityRow {
  label: string;
  letters: string;
  px: number;
  contrast: string;
}

const SNELLEN_ROWS: AcuityRow[] = [
  { label: '20/100', letters: 'E  F  P', px: 54, contrast: '#0F172A' },
  { label: '20/70', letters: 'T  O  Z  L', px: 40, contrast: '#0F172A' },
  { label: '20/50', letters: 'L  P  E  D  P', px: 30, contrast: '#0F172A' },
  { label: '20/40', letters: 'P  E  C  F  D  E', px: 24, contrast: '#0F172A' },
  { label: '20/30', letters: 'E  D  F  C  Z  P', px: 19, contrast: '#0F172A' },
  { label: '20/25', letters: 'F  E  L  O  P  Z  D', px: 15, contrast: '#0F172A' },
  { label: '20/20', letters: 'D  E  F  P  O  T  E  C', px: 12, contrast: '#0F172A' },
];

const SYMPTOM_QUESTIONS = [
  'Eyes feel dry, burning, or fatigued after 1 hour of screen use',
  'Difficulty refocusing quickly from monitor to distant objects',
  'Mild blurred text or double edges at the end of the workday',
  'Tension headaches behind the eyes or forehead',
  'Increased sensitivity to bright monitor backgrounds',
];

export const SelfAssessmentPage: React.FC = () => {
  const { addAssessment, setRoute } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [chartMode, setChartMode] = useState<ChartMode>('snellen');
  const [seed, setSeed] = useState(1);
  const [selectedAcuity, setSelectedAcuity] = useState('20/20');
  const [astigmatismClear, setAstigmatismClear] = useState<'equal' | 'vertical_blur' | 'horizontal_blur'>('equal');
  const [symptomScores, setSymptomScores] = useState<number[]>([1, 1, 0, 1, 1]);
  const [savedNotice, setSavedNotice] = useState(false);

  // Dynamically generate high-resolution calibrated ocular test image on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 820;
    const h = 480;
    canvas.width = w;
    canvas.height = h;

    // Clean clinical bright chart surface
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, w, h);

    // Subtle border & header
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('OPTIGUARD AI · CALIBRATED OCULAR ACUITY TEST IMAGE (HOLD 50–60 CM FROM SCREEN)', 28, 36);

    if (chartMode === 'snellen') {
      let y = 84;
      const pool = 'CDEFHKNPRUVZ';
      SNELLEN_ROWS.forEach((row, idx) => {
        ctx.fillStyle = '#64748B';
        ctx.font = '500 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(row.label, 32, y);

        // Generate seeded letter sequence so re-testing prevents memorization
        let line = '';
        const count = Math.min(8, 3 + idx);
        for (let i = 0; i < count; i++) {
          const ch = pool[(seed * 7 + idx * 5 + i * 3) % pool.length];
          line += ch + '   ';
        }
        ctx.fillStyle = '#020617';
        ctx.font = `700 ${row.px}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(line.trim(), w / 2 + 20, y + row.px * 0.28);
        y += Math.max(38, row.px + 22);
      });
    } else if (chartMode === 'tumbling_e') {
      const sizes = [48, 36, 28, 22, 16, 12];
      const labels = ['20/100', '20/70', '20/50', '20/40', '20/25', '20/20'];
      let y = 92;
      sizes.forEach((sz, rIdx) => {
        ctx.fillStyle = '#64748B';
        ctx.font = '500 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(labels[rIdx], 32, y);

        const count = 5;
        const startX = 240;
        const gap = 95;
        for (let c = 0; c < count; c++) {
          const angle = (((seed + rIdx * 3 + c * 5) % 4) * Math.PI) / 2;
          const cx = startX + c * gap;
          const cy = y - 6;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle);
          ctx.fillStyle = '#020617';
          // Draw precise 5x5 tumbling E
          const unit = sz / 5;
          ctx.fillRect(-sz / 2, -sz / 2, unit, sz);
          ctx.fillRect(-sz / 2, -sz / 2, sz, unit);
          ctx.fillRect(-sz / 2, -unit / 2, sz * 0.85, unit);
          ctx.fillRect(-sz / 2, sz / 2 - unit, sz, unit);
          ctx.restore();
        }
        y += Math.max(46, sz + 22);
      });
    } else if (chartMode === 'astigmatism') {
      const cx = w / 2;
      const cy = h / 2 + 16;
      const radius = 165;
      ctx.strokeStyle = '#020617';
      for (let deg = 0; deg < 180; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(rad) * radius, cy - Math.sin(rad) * radius);
        ctx.lineTo(cx + Math.cos(rad) * radius, cy + Math.sin(rad) * radius);
        ctx.stroke();
      }
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.font = '500 12px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Check if all radiating lines appear equally dark and sharp with each eye individually.', cx, h - 26);
    } else {
      // Contrast Sensitivity Chart
      const levels = [
        { label: '100% Contrast', color: 'rgba(2, 6, 23, 1)' },
        { label: '50% Contrast', color: 'rgba(2, 6, 23, 0.5)' },
        { label: '25% Contrast', color: 'rgba(2, 6, 23, 0.25)' },
        { label: '12% Contrast', color: 'rgba(2, 6, 23, 0.12)' },
        { label: '6% Contrast', color: 'rgba(2, 6, 23, 0.06)' },
        { label: '3% Contrast', color: 'rgba(2, 6, 23, 0.03)' },
      ];
      let y = 96;
      const letters = 'H  O  T  V  K  S';
      levels.forEach((lv, i) => {
        ctx.fillStyle = '#64748B';
        ctx.font = '500 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(lv.label, 32, y);

        ctx.fillStyle = lv.color;
        ctx.font = '700 28px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const rotated = letters.slice(i % 4) + '  ' + letters.slice(0, i % 4);
        ctx.fillText(rotated.trim(), w / 2 + 40, y + 6);
        y += 58;
      });
    }
  }, [chartMode, seed]);

  const downloadChartImage = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `optiguard-${chartMode}-chart.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const totalSymptomScore = symptomScores.reduce((a, b) => a + b, 0);
  const normalizedScore = Math.round((totalSymptomScore / (SYMPTOM_QUESTIONS.length * 3)) * 100);
  const riskLevel: 'Low' | 'Moderate' | 'Elevated' | 'High' =
    normalizedScore < 25 ? 'Low' : normalizedScore < 50 ? 'Moderate' : normalizedScore < 75 ? 'Elevated' : 'High';

  const getTherapyRecommendation = () => {
    const recs: string[] = [];
    if (selectedAcuity !== '20/20' && selectedAcuity !== '20/25') {
      recs.push(`Near-screen clarity measured at ${selectedAcuity}: perform Near-Far Focus Shifting twice daily and schedule a comprehensive refraction check.`);
    } else {
      recs.push('Visual acuity baseline is strong (20/20–20/25); maintain ciliary relaxation with 20-20-20 breaks.');
    }
    if (astigmatismClear !== 'equal') {
      recs.push('Directional line blur detected on the Astigmatism Radial Fan: avoid reading small low-contrast text in dim lighting and consult an optometrist for cylinder alignment check.');
    }
    if (normalizedScore >= 50) {
      recs.push('Elevated symptom score: begin a 3-minute Palming + Warm Compress routine before evening screen sessions.');
    } else {
      recs.push('Continue Figure-8 ocular tracking once daily to maintain smooth extraocular muscle coordination.');
    }
    return recs;
  };

  const handleSaveEvaluation = async () => {
    const recs = getTherapyRecommendation();
    await addAssessment({
      assessmentType: 'acuity',
      score: normalizedScore,
      riskLevel,
      acuityEstimate: `${selectedAcuity} (${astigmatismClear === 'equal' ? 'Balanced' : 'Directional Blur'})`,
      summary: `Eyesight check completed at ${selectedAcuity} with ${normalizedScore}/100 symptom load.`,
      recommendations: recs,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
          Eyesight Level Image Generator & Self-Assessment
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Generate calibrated visual acuity charts on screen to estimate eyesight clarity and build a tailored ocular therapy routine.
        </p>
      </div>

      {/* Eyesight Chart Generator Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#060D1F] border border-slate-200 dark:border-slate-800">
            {(
              [
                ['snellen', 'Snellen Letters'],
                ['tumbling_e', 'Tumbling-E'],
                ['astigmatism', 'Astigmatism Fan'],
                ['contrast', 'Contrast Sensitivity'],
              ] as Array<[ChartMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setChartMode(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  chartMode === mode
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Randomize Chart
            </button>
            <button
              type="button"
              onClick={downloadChartImage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Save Chart PNG
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#040916] p-2">
          <canvas
            ref={canvasRef}
            className="w-full max-w-[820px] mx-auto rounded-lg block"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Smallest Line Read Comfortably (at 50–60 cm)
            </label>
            <select
              value={selectedAcuity}
              onChange={(e) => setSelectedAcuity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060D1F] text-sm text-slate-900 dark:text-white"
            >
              <option value="20/20">20/20 (Crisp Normal Clarity)</option>
              <option value="20/25">20/25 (Mild Near Fatigue)</option>
              <option value="20/30">20/30 (Moderate Uncorrected Blur)</option>
              <option value="20/40">20/40 (Noticeable Blur)</option>
              <option value="20/50">20/50 or Larger (Recommend Optometrist Exam)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Astigmatism Radial Line Uniformity
            </label>
            <select
              value={astigmatismClear}
              onChange={(e) =>
                setAstigmatismClear(e.target.value as 'equal' | 'vertical_blur' | 'horizontal_blur')
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060D1F] text-sm text-slate-900 dark:text-white"
            >
              <option value="equal">All lines equally sharp and dark</option>
              <option value="vertical_blur">Vertical/diagonal lines appear fainter</option>
              <option value="horizontal_blur">Horizontal lines appear fainter</option>
            </select>
          </div>
        </div>
      </div>

      {/* Symptom Questionnaire + Personalized Vision Therapy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Daily Eye-Strain Symptom Check
          </h3>
          <div className="space-y-4">
            {SYMPTOM_QUESTIONS.map((q, idx) => (
              <div key={idx} className="space-y-2 pb-3 border-b border-slate-200 dark:border-slate-800 last:border-0">
                <p className="text-sm text-slate-700 dark:text-slate-200">{q}</p>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    [0, 'Never'],
                    [1, 'Mild'],
                    [2, 'Moderate'],
                    [3, 'Frequent'],
                  ].map(([val, label]) => (
                    <button
                      key={String(val)}
                      type="button"
                      onClick={() =>
                        setSymptomScores((prev) =>
                          prev.map((item, i) => (i === idx ? Number(val) : item))
                        )
                      }
                      className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        symptomScores[idx] === Number(val)
                          ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Combined Check Result</div>
              <div className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {selectedAcuity} · {normalizedScore}/100
              </div>
            </div>
            <Eye className="w-6 h-6 text-cyan-500" />
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Recommended Vision Therapy Instructions
            </div>
            {getTherapyRecommendation().map((rec, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <Sparkles className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                <span>{rec}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleSaveEvaluation}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition-colors"
            >
              {savedNotice ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Saved to Vision Baseline
                </>
              ) : (
                'Save Eyesight & Symptom Record'
              )}
            </button>
            <button
              type="button"
              onClick={() => setRoute('guided-relaxation')}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Start Guided Vision Therapy Routine →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
