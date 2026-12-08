import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import {
  AlertCircle,
  BatteryCharging,
  Camera,
  CameraOff,
  CheckCircle2,
  Eye,
  Glasses,
  Pause,
  PictureInPicture2,
  Save,
  Sun,
  Trash2,
  Volume2,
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
import { speakWithGeminiTTS } from '../lib/tts';

// MediaPipe 468-landmark eye contour indices for Eye Aspect Ratio (EAR)
const LEFT_EYE = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE = [362, 385, 387, 263, 373, 380];

function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function computeEAR(
  landmarks: Array<{ x: number; y: number; z?: number }>,
  indices: number[]
) {
  const p1 = landmarks[indices[0]];
  const p2 = landmarks[indices[1]];
  const p3 = landmarks[indices[2]];
  const p4 = landmarks[indices[3]];
  const p5 = landmarks[indices[4]];
  const p6 = landmarks[indices[5]];
  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) return 0.3;
  const vertical = dist(p2, p6) + dist(p3, p5);
  const horizontal = 2.0 * dist(p1, p4);
  if (horizontal < 0.0001) return 0.3;
  return vertical / horizontal;
}

export const BlinkMonitorPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    sessions,
    addSession,
    removeSession,
    setLiveMonitorActive,
    setLiveBpm,
    setLiveConfidence,
    notificationsEnabled,
    requestNotifications,
  } = useApp();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  const [permissionState, setPermissionState] = useState<'idle' | 'requesting' | 'active' | 'denied'>('idle');
  const [modelLoading, setModelLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Adaptive Glasses + Battery Saver settings
  const [glassesMode, setGlassesMode] = useState(profile.wearsGlasses);
  const [fpsCap, setFpsCap] = useState(profile.batterySaverFps || 8);
  const [voiceNudges, setVoiceNudges] = useState(true);
  const [backgroundMode, setBackgroundMode] = useState(true);

  // Live telemetry state
  const [blinkCount, setBlinkCount] = useState(0);
  const [currentBpm, setCurrentBpm] = useState(0);
  const [gazeStability, setGazeStability] = useState(92);
  const [confidence, setConfidence] = useState(0);
  const [lightingStatus, setLightingStatus] = useState<'Optimal' | 'Dim' | 'Backlit'>('Optimal');
  const [positionStatus, setPositionStatus] = useState<'Centered' | 'Adjust Framing' | 'No Face'>('No Face');
  const [dryEyeAlert, setDryEyeAlert] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [secondsSinceBlink, setSecondsSinceBlink] = useState(0);
  const [bpmHistory, setBpmHistory] = useState<Array<{ time: string; bpm: number }>>([]);
  const [sessionNotes, setSessionNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Refs for low-CPU loop
  const blinkTimestampsRef = useRef<number[]>([]);
  const eyeClosedRef = useRef(false);
  const lastBlinkAtRef = useRef<number>(Date.now());
  const lastNudgeAtRef = useRef<number>(0);
  const lastGazeRef = useRef<{ x: number; y: number } | null>(null);
  const gazeHistoryRef = useRef<number[]>([]);
  const confidenceHistoryRef = useRef<number[]>([]);

  const initLandmarker = useCallback(async () => {
    if (landmarkerRef.current) return landmarkerRef.current;
    setModelLoading(true);
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm'
      );
      const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        outputFaceBlendshapes: true,
        runningMode: 'VIDEO',
        numFaces: 1,
      });
      landmarkerRef.current = landmarker;
      return landmarker;
    } catch {
      // Fallback to CPU delegate if GPU unavailable
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm'
      );
      const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'CPU',
        },
        outputFaceBlendshapes: true,
        runningMode: 'VIDEO',
        numFaces: 1,
      });
      landmarkerRef.current = landmarker;
      return landmarker;
    } finally {
      setModelLoading(false);
    }
  }, []);

  const triggerGentleNudge = useCallback(async () => {
    const now = Date.now();
    if (now - lastNudgeAtRef.current < 25000) return;
    lastNudgeAtRef.current = now;

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
      new Notification('OptiGuard AI — Blink Reminder', {
        body: 'Prolonged unblinking gaze detected. Take 3 slow full blinks.',
        icon: '/pwa-192x192.png',
      });
    }

    if (voiceNudges) {
      try {
        await speakWithGeminiTTS('Gentle reminder: relax your shoulders and take three slow blinks.', {
          style: 'Soft, soothing reminder',
          voiceName: 'Kore',
        });
      } catch {
        // Ignore TTS failure if audio blocked
      }
    }
  }, [voiceNudges]);

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setPermissionState('idle');
    setLiveMonitorActive(false);
  }, [setLiveMonitorActive]);

  const startCamera = useCallback(async () => {
    setErrorMsg(null);
    setPermissionState('requesting');
    setSaveSuccess(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      await initLandmarker();

      setPermissionState('active');
      setLiveMonitorActive(true);
      lastBlinkAtRef.current = Date.now();
      blinkTimestampsRef.current = [];
      confidenceHistoryRef.current = [];
      gazeHistoryRef.current = [];
      setBlinkCount(0);
      setSecondsElapsed(0);
      setBpmHistory([]);
    } catch (err: unknown) {
      setPermissionState('denied');
      setLiveMonitorActive(false);
      setErrorMsg(
        err instanceof Error
          ? `Camera access unavailable: ${err.message}`
          : 'Camera permission was denied. Enable camera access in browser settings.'
      );
    }
  }, [initLandmarker, setLiveMonitorActive]);

  // Throttled low-CPU inference loop (uses setInterval so it stays predictable & battery-safe)
  useEffect(() => {
    if (permissionState !== 'active') return;

    const intervalMs = Math.max(66, Math.round(1000 / fpsCap));
    let tickCount = 0;

    const sampleLuminance = (video: HTMLVideoElement): number => {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 36;
      const ctx = c.getContext('2d');
      if (!ctx) return 120;
      ctx.drawImage(video, 0, 0, 48, 36);
      const data = ctx.getImageData(0, 0, 48, 36).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      return sum / (data.length / 4);
    };

    const id = window.setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const landmarker = landmarkerRef.current;
      if (!video || !landmarker || video.readyState < 2) return;

      // Skip heavy inference if document is hidden and background mode is disabled
      if (document.hidden && !backgroundMode) return;

      tickCount += 1;
      const now = Date.now();

      // Check ambient lighting every ~2 seconds
      if (tickCount % Math.max(4, fpsCap * 2) === 1) {
        const luma = sampleLuminance(video);
        if (luma < 48) setLightingStatus('Dim');
        else if (luma > 215) setLightingStatus('Backlit');
        else setLightingStatus('Optimal');
      }

      const result = landmarker.detectForVideo(video, performance.now());

      if (canvas && !document.hidden) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }

      if (!result.faceLandmarks || result.faceLandmarks.length === 0) {
        setPositionStatus('No Face');
        setConfidence(0);
        setLiveConfidence(0);
        return;
      }

      const lm = result.faceLandmarks[0];
      const nose = lm[1];
      const centered = nose && nose.x > 0.25 && nose.x < 0.75 && nose.y > 0.2 && nose.y < 0.8;
      setPositionStatus(centered ? 'Centered' : 'Adjust Framing');

      // Blendshapes provide superior accuracy when wearing glasses!
      let blendBlinkScore = 0;
      const cats = result.faceBlendshapes?.[0]?.categories;
      if (cats && cats.length > 0) {
        const leftScore = cats.find((c) => c.categoryName === 'eyeBlinkLeft')?.score ?? 0;
        const rightScore = cats.find((c) => c.categoryName === 'eyeBlinkRight')?.score ?? 0;
        blendBlinkScore = (leftScore + rightScore) / 2;
      }

      const earL = computeEAR(lm, LEFT_EYE);
      const earR = computeEAR(lm, RIGHT_EYE);
      const avgEar = (earL + earR) / 2;

      // Glasses mode relaxes EAR threshold slightly and weights blendshapes higher
      const earThreshold = glassesMode ? 0.235 : 0.21;
      const blendThreshold = glassesMode ? 0.42 : 0.48;
      const isClosed = blendBlinkScore >= blendThreshold || avgEar < earThreshold;

      if (isClosed && !eyeClosedRef.current) {
        eyeClosedRef.current = true;
      } else if (!isClosed && eyeClosedRef.current) {
        eyeClosedRef.current = false;
        setBlinkCount((c) => c + 1);
        blinkTimestampsRef.current.push(now);
        lastBlinkAtRef.current = now;
        setDryEyeAlert(false);
      }

      // Track iris/gaze stability (landmarks 468/473 if refined, else eye center)
      const iris = lm[468] || lm[159];
      if (iris) {
        if (lastGazeRef.current) {
          const delta = Math.hypot(iris.x - lastGazeRef.current.x, iris.y - lastGazeRef.current.y);
          const stabilitySample = Math.max(50, Math.min(100, Math.round(100 - delta * 650)));
          gazeHistoryRef.current.push(stabilitySample);
          if (gazeHistoryRef.current.length > 30) gazeHistoryRef.current.shift();
          const avgGaze = Math.round(
            gazeHistoryRef.current.reduce((a, b) => a + b, 0) / gazeHistoryRef.current.length
          );
          setGazeStability(avgGaze);
        }
        lastGazeRef.current = { x: iris.x, y: iris.y };
      }

      // Compute confidence score
      const rawConf = Math.min(
        99,
        Math.max(58, Math.round((centered ? 92 : 76) - (glassesMode ? 2 : 0) + (cats ? 5 : 0)))
      );
      confidenceHistoryRef.current.push(rawConf);
      if (confidenceHistoryRef.current.length > 40) confidenceHistoryRef.current.shift();
      setConfidence(rawConf);
      setLiveConfidence(rawConf);

      // Draw subtle cyan eye reticle on overlay canvas
      if (canvas && !document.hidden) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.strokeStyle = isClosed ? '#A855F7' : '#22D3EE';
          ctx.lineWidth = 1.5;
          [LEFT_EYE, RIGHT_EYE].forEach((eye) => {
            ctx.beginPath();
            eye.forEach((idx, i) => {
              const pt = lm[idx];
              if (!pt) return;
              const px = pt.x * canvas.width;
              const py = pt.y * canvas.height;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.closePath();
            ctx.stroke();
          });
        }
      }
    }, intervalMs);

    timerRef.current = id;
    return () => {
      window.clearInterval(id);
    };
  }, [permissionState, fpsCap, glassesMode, backgroundMode, setLiveConfidence]);

  // 1-second metrics & dry-eye alert cadence
  useEffect(() => {
    if (permissionState !== 'active') return;
    const secTimer = window.setInterval(() => {
      const now = Date.now();
      setSecondsElapsed((s) => s + 1);

      const cutoff = now - 60000;
      blinkTimestampsRef.current = blinkTimestampsRef.current.filter((t) => t >= cutoff);
      const elapsedSec = Math.max(10, secondsElapsed + 1);
      const windowScale = elapsedSec < 60 ? 60 / elapsedSec : 1;
      const estBpm = Math.round(blinkTimestampsRef.current.length * windowScale);

      setCurrentBpm(estBpm);
      setLiveBpm(estBpm);

      const sinceBlink = Math.round((now - lastBlinkAtRef.current) / 1000);
      setSecondsSinceBlink(sinceBlink);
      if (sinceBlink >= 7) {
        setDryEyeAlert(true);
        void triggerGentleNudge();
      } else {
        setDryEyeAlert(false);
      }

      if (elapsedSec % 5 === 0) {
        setBpmHistory((prev) => [
          ...prev.slice(-17),
          {
            time: new Date().toLocaleTimeString([], { minute: '2-digit', second: '2-digit' }),
            bpm: estBpm,
          },
        ]);
      }
    }, 1000);

    return () => window.clearInterval(secTimer);
  }, [permissionState, secondsElapsed, setLiveBpm, triggerGentleNudge]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleTogglePiP = async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await videoRef.current.requestPictureInPicture();
      }
    } catch {
      // PiP not supported in current browser state
    }
  };

  const handleSaveSession = async () => {
    setSaving(true);
    try {
      const durationMin = Math.max(1, Math.round(secondsElapsed / 60));
      const avgBpm =
        bpmHistory.length > 0
          ? Number((bpmHistory.reduce((a, b) => a + b.bpm, 0) / bpmHistory.length).toFixed(1))
          : currentBpm || 14;
      const minBpm =
        bpmHistory.length > 0 ? Math.min(...bpmHistory.map((b) => b.bpm)) : avgBpm;
      const avgConf =
        confidenceHistoryRef.current.length > 0
          ? Math.round(
              confidenceHistoryRef.current.reduce((a, b) => a + b, 0) /
                confidenceHistoryRef.current.length
            )
          : confidence || 90;
      const strainScore = Math.max(10, Math.min(95, Math.round(100 - avgBpm * 4.2)));

      await addSession({
        avgBpm,
        minBpm,
        totalBlinks: blinkCount,
        durationMinutes: durationMin,
        strainScore,
        confidenceAvg: avgConf,
        wearsGlassesMode: glassesMode,
        gazeStability,
        notes: sessionNotes || 'Live MediaPipe blink session',
      });
      setSaveSuccess(true);
      setSessionNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Intelligent Real-Time Blink & Gaze Monitor
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Zero-plugin on-device MediaPipe tracking · Battery-throttled · Works with prescription glasses
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {permissionState !== 'active' ? (
            <button
              type="button"
              onClick={startCamera}
              disabled={permissionState === 'requesting'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Camera className="w-4 h-4" />
              {permissionState === 'requesting' || modelLoading
                ? 'Initializing Eye Landmarker...'
                : 'Grant Camera & Start Scan'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleTogglePiP}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <PictureInPicture2 className="w-4 h-4" />
                Floating Background Window
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Pause className="w-4 h-4" />
                Stop Monitor
              </button>
            </>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 flex items-start gap-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>{errorMsg}</div>
        </div>
      )}

      {dryEyeAlert && (
        <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-500/15 flex items-center justify-between gap-4 text-sm text-amber-800 dark:text-amber-200">
          <div className="flex items-center gap-3">
            <Eye className="w-5 h-5 text-amber-500 shrink-0" />
            <span>
              <strong>Prolonged Unblinking Gaze ({secondsSinceBlink}s):</strong> Take 3 slow, full blinks to replenish your tear film.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              lastBlinkAtRef.current = Date.now();
              setDryEyeAlert(false);
            }}
            className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split: Camera Feed + Real-Time Telemetry & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-5 space-y-4">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-[#040916] border border-slate-800 flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover scale-x-[-1] ${
                permissionState === 'active' ? 'block' : 'hidden'
              }`}
            />
            <canvas
              ref={canvasRef}
              className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] pointer-events-none ${
                permissionState === 'active' ? 'block' : 'hidden'
              }`}
            />
            {permissionState !== 'active' && (
              <div className="text-center p-8 space-y-3 max-w-sm">
                <CameraOff className="w-10 h-10 text-slate-500 mx-auto" />
                <div className="text-sm font-medium text-slate-200">
                  Camera Preview Inactive
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Click "Grant Camera & Start Scan" above. Video frames are analyzed locally in browser memory and never uploaded.
                </p>
              </div>
            )}
          </div>

          {/* Optical Diagnostics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F]">
              <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                Lighting
              </div>
              <div className="font-semibold text-slate-900 dark:text-white mt-1">
                {lightingStatus}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F]">
              <div className="text-slate-500 dark:text-slate-400">Positioning</div>
              <div className="font-semibold text-slate-900 dark:text-white mt-1">
                {positionStatus}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F]">
              <div className="text-slate-500 dark:text-slate-400">Tracking Confidence</div>
              <div className="font-mono tabular-nums font-semibold text-cyan-600 dark:text-cyan-400 mt-1">
                {confidence}%
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F]">
              <div className="text-slate-500 dark:text-slate-400">Gaze Stability</div>
              <div className="font-mono tabular-nums font-semibold text-purple-600 dark:text-purple-400 mt-1">
                {gazeStability}%
              </div>
            </div>
          </div>
        </div>

        {/* Right Telemetry & Optimization Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-5 grid grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Est. Rate</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
                {currentBpm}
              </div>
              <div className="text-[11px] text-slate-500">blinks/min</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Blinks</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {blinkCount}
              </div>
              <div className="text-[11px] text-slate-500">detected</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Elapsed</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {Math.floor(secondsElapsed / 60)}:{String(secondsElapsed % 60).padStart(2, '0')}
              </div>
              <div className="text-[11px] text-slate-500">min:sec</div>
            </div>
          </div>

          {/* Hardware & Glasses Optimization Controls */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-5 space-y-4">
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              Optical & Battery Optimization
            </h3>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                <Glasses className="w-4 h-4 text-cyan-500 shrink-0" />
                <span>Glasses & Anti-Reflective Gaze Mode</span>
              </div>
              <input
                type="checkbox"
                checked={glassesMode}
                onChange={(e) => {
                  const next = e.target.checked;
                  setGlassesMode(next);
                  void updateProfile({ wearsGlasses: next });
                }}
                className="w-4 h-4 accent-cyan-500"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                <Volume2 className="w-4 h-4 text-purple-500 shrink-0" />
                <span>Gentle Voice Blink Nudges</span>
              </div>
              <input
                type="checkbox"
                checked={voiceNudges}
                onChange={(e) => setVoiceNudges(e.target.checked)}
                className="w-4 h-4 accent-cyan-500"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                <BatteryCharging className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Keep Monitoring in Background Tabs</span>
              </div>
              <input
                type="checkbox"
                checked={backgroundMode}
                onChange={(e) => {
                  setBackgroundMode(e.target.checked);
                  if (e.target.checked && !notificationsEnabled) {
                    void requestNotifications();
                  }
                }}
                className="w-4 h-4 accent-cyan-500"
              />
            </label>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>Low-CPU Frame Sampling Rate</span>
                <span className="font-mono tabular-nums font-semibold">{fpsCap} FPS</span>
              </div>
              <input
                type="range"
                min={4}
                max={15}
                step={1}
                value={fpsCap}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setFpsCap(v);
                  void updateProfile({ batterySaverFps: v });
                }}
                className="w-full accent-cyan-500"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                6–10 FPS provides accurate blink detection while preventing laptop fan spin and battery drain.
              </p>
            </div>
          </div>

          {/* Save Session Form */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Save Session to History
              </h3>
              {saveSuccess && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Saved
                </span>
              )}
            </div>
            <input
              type="text"
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="Optional note (e.g., Reading PDFs under desk lamp)"
              maxLength={400}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060D1F] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="button"
              onClick={handleSaveSession}
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving Telemetry...' : 'Save Blink Session'}
            </button>
          </div>
        </div>
      </div>

      {/* Live BPM Waveform */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Live Session Blink Waveform
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updates every 5 seconds during active monitoring
            </p>
          </div>
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={
                bpmHistory.length > 0
                  ? bpmHistory
                  : [
                      { time: '00:00', bpm: 15 },
                      { time: '00:05', bpm: 14 },
                    ]
              }
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} domain={[0, 30]} />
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
                name="Blinks/Min"
                stroke="#06B6D4"
                strokeWidth={2}
                fill="#06B6D4"
                fillOpacity={0.18}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Historical Blink Log */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Historical Blink Trends ({sessions.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3 font-medium">Recorded</th>
                <th className="px-6 py-3 font-medium text-right">Avg BPM</th>
                <th className="px-6 py-3 font-medium text-right">Total Blinks</th>
                <th className="px-6 py-3 font-medium text-right">Gaze Stability</th>
                <th className="px-6 py-3 font-medium">Notes</th>
                <th className="px-6 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="px-6 py-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    {new Date(s.createdAtIso).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                    {s.avgBpm.toFixed(1)}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {s.totalBlinks}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {s.gazeStability}%
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                    {s.notes}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void removeSession(s.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                      aria-label="Delete session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
