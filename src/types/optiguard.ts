export type PageRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'blink-monitor'
  | 'break-reminder'
  | 'risk-assessment'
  | 'self-assessment'
  | 'ai-assistant'
  | 'causes-remedies'
  | 'guided-relaxation'
  | 'screen-setup'
  | 'reports'
  | 'challenges'
  | 'optometrist'
  | 'focus-mode'
  | 'settings'
  | 'profile';

export interface UserProfileData {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  occupation: string;
  wearsGlasses: boolean;
  dailyScreenGoalHours: number;
  themePreference: 'dark' | 'light';
  batterySaverFps: number;
  breakIntervalMinutes: number;
}

export interface BlinkSessionRecord {
  id: string;
  userId: string;
  avgBpm: number;
  minBpm: number;
  totalBlinks: number;
  durationMinutes: number;
  strainScore: number;
  confidenceAvg: number;
  wearsGlassesMode: boolean;
  gazeStability: number;
  notes: string;
  createdAtIso: string;
}

export interface AssessmentRecord {
  id: string;
  userId: string;
  assessmentType: 'symptom' | 'acuity' | 'risk';
  score: number;
  riskLevel: 'Low' | 'Moderate' | 'Elevated' | 'High';
  acuityEstimate: string;
  summary: string;
  recommendations: string[];
  createdAtIso: string;
}

export interface ChallengeRecord {
  id: string;
  userId: string;
  challengeKey: string;
  title: string;
  progress: number;
  target: number;
  completed: boolean;
  streakDays: number;
  description?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface RiskAssessmentResult {
  strainScore: number;
  riskLevel: 'Low' | 'Moderate' | 'Elevated' | 'High';
  summary: string;
  keyDrivers: string[];
  therapyRoutine: Array<{
    title: string;
    duration: string;
    instruction: string;
  }>;
  recommendations: string[];
}

export const DEFAULT_CHALLENGE_TEMPLATES: Array<{
  challengeKey: string;
  title: string;
  target: number;
  description: string;
}> = [
  {
    challengeKey: 'twenty_twenty_streak',
    title: '20-20-20 Horizon Breaks',
    target: 6,
    description: 'Complete 6 scheduled 20-second far-focus breaks during your screen day.',
  },
  {
    challengeKey: 'healthy_blink_cadence',
    title: 'Steady Blink Cadence (15+ BPM)',
    target: 3,
    description: 'Log 3 blink monitoring sessions averaging 15 or more blinks per minute.',
  },
  {
    challengeKey: 'vision_therapy_routine',
    title: 'Guided Ocular Relaxation',
    target: 4,
    description: 'Finish 4 guided vision therapy exercises (palming, figure-8, or focus shifts).',
  },
  {
    challengeKey: 'screen_ergonomics_audit',
    title: 'Ergonomic Workstation Check',
    target: 1,
    description: 'Calibrate viewing distance, monitor height, and ambient glare balance.',
  },
];
