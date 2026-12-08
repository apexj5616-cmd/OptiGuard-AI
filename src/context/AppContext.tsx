import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  getOrCreateUserProfile,
  listAssessments,
  listBlinkSessions,
  listChallenges,
  saveAssessment,
  saveBlinkSession,
  deleteBlinkSessionById,
  signInWithGoogle,
  signOutUser,
  updateUserProfileInDb,
  upsertChallengeProgress,
} from '../lib/firebase';
import {
  AssessmentRecord,
  BlinkSessionRecord,
  ChallengeRecord,
  DEFAULT_CHALLENGE_TEMPLATES,
  PageRoute,
  UserProfileData,
} from '../types/optiguard';

interface AppContextValue {
  route: PageRoute;
  setRoute: (route: PageRoute) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfileData;
  updateProfile: (patch: Partial<Omit<UserProfileData, 'uid' | 'email'>>) => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  authError: string | null;
  sessions: BlinkSessionRecord[];
  addSession: (s: Omit<BlinkSessionRecord, 'id' | 'userId' | 'createdAtIso'>) => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  assessments: AssessmentRecord[];
  addAssessment: (a: Omit<AssessmentRecord, 'id' | 'userId' | 'createdAtIso'>) => Promise<void>;
  challenges: ChallengeRecord[];
  incrementChallenge: (challengeKey: string, amount?: number) => Promise<void>;
  // Background 20-20-20 Smart Break & Live Monitoring state
  breakTimerRunning: boolean;
  setBreakTimerRunning: (val: boolean) => void;
  secondsUntilBreak: number;
  resetBreakTimer: () => void;
  breaksCompletedToday: number;
  markBreakCompleted: () => void;
  notificationsEnabled: boolean;
  requestNotifications: () => Promise<boolean>;
  liveMonitorActive: boolean;
  setLiveMonitorActive: (val: boolean) => void;
  liveBpm: number;
  setLiveBpm: (val: number) => void;
  liveConfidence: number;
  setLiveConfidence: (val: number) => void;
  backgroundAudioKeepAlive: boolean;
  setBackgroundAudioKeepAlive: (val: boolean) => void;
}

const DEFAULT_GUEST_PROFILE: UserProfileData = {
  uid: 'guest-local',
  email: 'guest@optiguard.local',
  displayName: 'Guest Screen User',
  photoURL: '',
  occupation: 'Software & Knowledge Work',
  wearsGlasses: false,
  dailyScreenGoalHours: 8,
  themePreference: 'dark',
  batterySaverFps: 8,
  breakIntervalMinutes: 20,
};

const SEED_DEMO_SESSIONS: BlinkSessionRecord[] = [
  {
    id: 'sample-1',
    userId: 'guest-local',
    avgBpm: 11.4,
    minBpm: 6.0,
    totalBlinks: 228,
    durationMinutes: 20,
    strainScore: 54,
    confidenceAvg: 94,
    wearsGlassesMode: false,
    gazeStability: 88,
    notes: 'Afternoon coding block without anti-glare dimming',
    createdAtIso: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'sample-2',
    userId: 'guest-local',
    avgBpm: 14.8,
    minBpm: 10.0,
    totalBlinks: 370,
    durationMinutes: 25,
    strainScore: 34,
    confidenceAvg: 96,
    wearsGlassesMode: true,
    gazeStability: 91,
    notes: 'Post-break morning review with 20-20-20 reminders',
    createdAtIso: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'sample-3',
    userId: 'guest-local',
    avgBpm: 16.2,
    minBpm: 12.0,
    totalBlinks: 486,
    durationMinutes: 30,
    strainScore: 22,
    confidenceAvg: 97,
    wearsGlassesMode: true,
    gazeStability: 95,
    notes: 'Balanced ambient lighting and steady blink cadence',
    createdAtIso: new Date(Date.now() - 86400000).toISOString(),
  },
];

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<PageRoute>('landing');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('optiguard_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfileData>(DEFAULT_GUEST_PROFILE);
  const [sessions, setSessions] = useState<BlinkSessionRecord[]>(SEED_DEMO_SESSIONS);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [challenges, setChallenges] = useState<ChallengeRecord[]>(() =>
    DEFAULT_CHALLENGE_TEMPLATES.map((t) => ({
      id: `local-${t.challengeKey}`,
      userId: 'guest-local',
      challengeKey: t.challengeKey,
      title: t.title,
      progress: 0,
      target: t.target,
      completed: false,
      streakDays: 1,
      description: t.description,
    }))
  );

  // Background 20-20-20 Smart Break Timer
  const [breakTimerRunning, setBreakTimerRunning] = useState(false);
  const [secondsUntilBreak, setSecondsUntilBreak] = useState(20 * 60);
  const [breaksCompletedToday, setBreaksCompletedToday] = useState(0);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );

  // Live blink state shared across top bar / background / dashboard
  const [liveMonitorActive, setLiveMonitorActive] = useState(false);
  const [liveBpm, setLiveBpm] = useState(15);
  const [liveConfidence, setLiveConfidence] = useState(0);
  const [backgroundAudioKeepAlive, setBackgroundAudioKeepAlive] = useState(false);

  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('optiguard_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (firebaseUser) {
        void updateUserProfileInDb(firebaseUser.uid, { themePreference: next });
      }
      return next;
    });
  }, [firebaseUser]);

  // Auth state listener & Firestore hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(DEFAULT_GUEST_PROFILE);
        return;
      }

      try {
        const userProfile = await getOrCreateUserProfile(
          user.uid,
          user.email || '',
          user.displayName || 'OptiGuard User',
          user.photoURL || ''
        );
        setProfile(userProfile);
        setTheme(userProfile.themePreference);
        setSecondsUntilBreak(userProfile.breakIntervalMinutes * 60);

        const [loadedSessions, loadedAssessments, loadedChallenges] = await Promise.all([
          listBlinkSessions(user.uid),
          listAssessments(user.uid),
          listChallenges(user.uid),
        ]);

        if (loadedSessions.length > 0) {
          setSessions(loadedSessions);
        } else {
          setSessions([]);
        }
        setAssessments(loadedAssessments);

        const mergedChallenges = DEFAULT_CHALLENGE_TEMPLATES.map((tmpl) => {
          const found = loadedChallenges.find((c) => c.challengeKey === tmpl.challengeKey);
          if (found) {
            return { ...found, description: tmpl.description };
          }
          return {
            id: `local-${tmpl.challengeKey}`,
            userId: user.uid,
            challengeKey: tmpl.challengeKey,
            title: tmpl.title,
            progress: 0,
            target: tmpl.target,
            completed: false,
            streakDays: 1,
            description: tmpl.description,
          };
        });
        setChallenges(mergedChallenges);
      } catch (err) {
        console.error('Failed to hydrate user data:', err);
      }
    });
    return () => unsub();
  }, []);

  const requestNotifications = useCallback(async () => {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') {
      setNotificationsEnabled(true);
      return true;
    }
    const perm = await Notification.requestPermission();
    const granted = perm === 'granted';
    setNotificationsEnabled(granted);
    return granted;
  }, []);

  const notifyBreakDue = useCallback(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const n = new Notification('OptiGuard AI — 20-20-20 Eye Break', {
        body: 'Look at an object 20 feet away for 20 seconds and take 5 full slow blinks.',
        icon: '/pwa-192x192.png',
        tag: 'optiguard-break',
      });
      setTimeout(() => n.close(), 12000);
    }
  }, []);

  // Background-resilient Web Worker timer so break countdown works even when tab is minimized
  useEffect(() => {
    if (!breakTimerRunning) {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
      return;
    }

    const blob = new Blob(
      [
        `let id = setInterval(() => postMessage('tick'), 1000);
         onmessage = (e) => { if (e.data === 'stop') { clearInterval(id); } };`,
      ],
      { type: 'application/javascript' }
    );
    const workerUrl = URL.createObjectURL(blob);
    const worker = new Worker(workerUrl);
    workerRef.current = worker;

    worker.onmessage = () => {
      setSecondsUntilBreak((prev) => {
        if (prev <= 1) {
          notifyBreakDue();
          return profile.breakIntervalMinutes * 60;
        }
        return prev - 1;
      });
    };

    return () => {
      worker.postMessage('stop');
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      workerRef.current = null;
    };
  }, [breakTimerRunning, notifyBreakDue, profile.breakIntervalMinutes]);

  const resetBreakTimer = useCallback(() => {
    setSecondsUntilBreak(profile.breakIntervalMinutes * 60);
  }, [profile.breakIntervalMinutes]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
      setRoute('dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign in failed';
      setAuthError(msg);
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    setRoute('landing');
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Omit<UserProfileData, 'uid' | 'email'>>) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      if (patch.themePreference) {
        setTheme(patch.themePreference);
      }
      if (patch.breakIntervalMinutes) {
        setSecondsUntilBreak(patch.breakIntervalMinutes * 60);
      }
      if (firebaseUser) {
        await updateUserProfileInDb(firebaseUser.uid, patch);
      }
    },
    [firebaseUser]
  );

  const incrementChallenge = useCallback(
    async (challengeKey: string, amount = 1) => {
      const targetChallenge = challenges.find((c) => c.challengeKey === challengeKey);
      if (!targetChallenge || targetChallenge.completed) return;

      const updatedLocal: ChallengeRecord = {
        ...targetChallenge,
        progress: Math.min(targetChallenge.target, targetChallenge.progress + amount),
        completed: targetChallenge.progress + amount >= targetChallenge.target,
      };

      setChallenges((prev) =>
        prev.map((c) => (c.challengeKey === challengeKey ? updatedLocal : c))
      );

      if (firebaseUser) {
        const persisted = await upsertChallengeProgress(firebaseUser.uid, updatedLocal);
        setChallenges((prev) =>
          prev.map((c) => (c.challengeKey === challengeKey ? persisted : c))
        );
      }
    },
    [challenges, firebaseUser]
  );

  const markBreakCompleted = useCallback(() => {
    setBreaksCompletedToday((c) => c + 1);
    resetBreakTimer();
    void incrementChallenge('twenty_twenty_streak', 1);
  }, [incrementChallenge, resetBreakTimer]);

  const addSession = useCallback(
    async (s: Omit<BlinkSessionRecord, 'id' | 'userId' | 'createdAtIso'>) => {
      if (firebaseUser) {
        const saved = await saveBlinkSession(firebaseUser.uid, s);
        setSessions((prev) => [saved, ...prev]);
      } else {
        const localRec: BlinkSessionRecord = {
          id: `local-${Date.now()}`,
          userId: 'guest-local',
          ...s,
          createdAtIso: new Date().toISOString(),
        };
        setSessions((prev) => [localRec, ...prev]);
      }

      if (s.avgBpm >= 15) {
        void incrementChallenge('healthy_blink_cadence', 1);
      }
    },
    [firebaseUser, incrementChallenge]
  );

  const removeSession = useCallback(
    async (id: string) => {
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (firebaseUser && !id.startsWith('local-') && !id.startsWith('sample-')) {
        await deleteBlinkSessionById(id);
      }
    },
    [firebaseUser]
  );

  const addAssessment = useCallback(
    async (a: Omit<AssessmentRecord, 'id' | 'userId' | 'createdAtIso'>) => {
      if (firebaseUser) {
        const saved = await saveAssessment(firebaseUser.uid, a);
        setAssessments((prev) => [saved, ...prev]);
      } else {
        const localRec: AssessmentRecord = {
          id: `local-${Date.now()}`,
          userId: 'guest-local',
          ...a,
          createdAtIso: new Date().toISOString(),
        };
        setAssessments((prev) => [localRec, ...prev]);
      }
    },
    [firebaseUser]
  );

  return (
    <AppContext.Provider
      value={{
        route,
        setRoute,
        theme,
        toggleTheme,
        authReady,
        firebaseUser,
        profile,
        updateProfile,
        signIn,
        signOut,
        authError,
        sessions,
        addSession,
        removeSession,
        assessments,
        addAssessment,
        challenges,
        incrementChallenge,
        breakTimerRunning,
        setBreakTimerRunning,
        secondsUntilBreak,
        resetBreakTimer,
        breaksCompletedToday,
        markBreakCompleted,
        notificationsEnabled,
        requestNotifications,
        liveMonitorActive,
        setLiveMonitorActive,
        liveBpm,
        setLiveBpm,
        liveConfidence,
        setLiveConfidence,
        backgroundAudioKeepAlive,
        setBackgroundAudioKeepAlive,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
