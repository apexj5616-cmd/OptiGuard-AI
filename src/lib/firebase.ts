import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  UserProfileData,
  BlinkSessionRecord,
  AssessmentRecord,
  ChallengeRecord,
} from '../types/optiguard';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
} as const;

export type OperationTypeValue = (typeof OperationType)[keyof typeof OperationType];

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationTypeValue;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationTypeValue,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleAuthProvider);
}

export async function signOutUser() {
  return firebaseSignOut(auth);
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function cleanString(val: string, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function toIsoString(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function getOrCreateUserProfile(
  uid: string,
  email: string,
  displayName: string,
  photoURL: string
): Promise<UserProfileData> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid || uid),
        email: String(data.email || email),
        displayName: String(data.displayName || displayName),
        photoURL: String(data.photoURL || photoURL),
        occupation: String(data.occupation || 'Software & Knowledge Work'),
        wearsGlasses: Boolean(data.wearsGlasses),
        dailyScreenGoalHours: Number(data.dailyScreenGoalHours || 8),
        themePreference: data.themePreference === 'light' ? 'light' : 'dark',
        batterySaverFps: Number(data.batterySaverFps || 8),
        breakIntervalMinutes: Number(data.breakIntervalMinutes || 20),
      };
    }

    const initialPayload = {
      uid: cleanString(uid, 128),
      email: cleanString(email, 256),
      displayName: cleanString(displayName || 'OptiGuard Member', 120),
      photoURL: cleanString(photoURL || '', 512),
      occupation: 'Software & Knowledge Work',
      wearsGlasses: false,
      dailyScreenGoalHours: 8,
      themePreference: 'dark' as const,
      batterySaverFps: 8,
      breakIntervalMinutes: 20,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, initialPayload);
    return {
      uid: initialPayload.uid,
      email: initialPayload.email,
      displayName: initialPayload.displayName,
      photoURL: initialPayload.photoURL,
      occupation: initialPayload.occupation,
      wearsGlasses: initialPayload.wearsGlasses,
      dailyScreenGoalHours: initialPayload.dailyScreenGoalHours,
      themePreference: initialPayload.themePreference,
      batterySaverFps: initialPayload.batterySaverFps,
      breakIntervalMinutes: initialPayload.breakIntervalMinutes,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileInDb(
  uid: string,
  patch: Partial<Omit<UserProfileData, 'uid' | 'email'>>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const sanitized: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.displayName !== undefined) {
      sanitized.displayName = cleanString(patch.displayName, 120);
    }
    if (patch.photoURL !== undefined) {
      sanitized.photoURL = cleanString(patch.photoURL, 512);
    }
    if (patch.occupation !== undefined) {
      sanitized.occupation = cleanString(patch.occupation, 80);
    }
    if (patch.wearsGlasses !== undefined) {
      sanitized.wearsGlasses = Boolean(patch.wearsGlasses);
    }
    if (patch.dailyScreenGoalHours !== undefined) {
      sanitized.dailyScreenGoalHours = clampNumber(patch.dailyScreenGoalHours, 1, 24);
    }
    if (patch.themePreference !== undefined) {
      sanitized.themePreference = patch.themePreference === 'light' ? 'light' : 'dark';
    }
    if (patch.batterySaverFps !== undefined) {
      sanitized.batterySaverFps = clampNumber(patch.batterySaverFps, 2, 30);
    }
    if (patch.breakIntervalMinutes !== undefined) {
      sanitized.breakIntervalMinutes = clampNumber(patch.breakIntervalMinutes, 5, 120);
    }

    await updateDoc(ref, sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listBlinkSessions(uid: string): Promise<BlinkSessionRecord[]> {
  const path = 'blinkSessions';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        avgBpm: Number(data.avgBpm || 0),
        minBpm: Number(data.minBpm || 0),
        totalBlinks: Number(data.totalBlinks || 0),
        durationMinutes: Number(data.durationMinutes || 0),
        strainScore: Number(data.strainScore || 0),
        confidenceAvg: Number(data.confidenceAvg || 0),
        wearsGlassesMode: Boolean(data.wearsGlassesMode),
        gazeStability: Number(data.gazeStability || 0),
        notes: String(data.notes || ''),
        createdAtIso: toIsoString(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBlinkSession(
  uid: string,
  session: Omit<BlinkSessionRecord, 'id' | 'userId' | 'createdAtIso'>
): Promise<BlinkSessionRecord> {
  const path = 'blinkSessions';
  try {
    const payload = {
      userId: cleanString(uid, 128),
      avgBpm: clampNumber(session.avgBpm, 0, 120),
      minBpm: clampNumber(session.minBpm, 0, 120),
      totalBlinks: clampNumber(session.totalBlinks, 0, 100000),
      durationMinutes: clampNumber(session.durationMinutes, 0, 1440),
      strainScore: clampNumber(session.strainScore, 0, 100),
      confidenceAvg: clampNumber(session.confidenceAvg, 0, 100),
      wearsGlassesMode: Boolean(session.wearsGlassesMode),
      gazeStability: clampNumber(session.gazeStability, 0, 100),
      notes: cleanString(session.notes, 500),
      createdAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, path), payload);
    return {
      id: docRef.id,
      ...payload,
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBlinkSessionById(sessionId: string): Promise<void> {
  const path = `blinkSessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'blinkSessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listAssessments(uid: string): Promise<AssessmentRecord[]> {
  const path = 'assessments';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        assessmentType:
          data.assessmentType === 'acuity' || data.assessmentType === 'risk'
            ? data.assessmentType
            : 'symptom',
        score: Number(data.score || 0),
        riskLevel:
          data.riskLevel === 'Low' ||
          data.riskLevel === 'Moderate' ||
          data.riskLevel === 'Elevated' ||
          data.riskLevel === 'High'
            ? data.riskLevel
            : 'Moderate',
        acuityEstimate: String(data.acuityEstimate || '20/20'),
        summary: String(data.summary || ''),
        recommendations: Array.isArray(data.recommendations)
          ? data.recommendations.slice(0, 8).map((r) => String(r))
          : [],
        createdAtIso: toIsoString(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAssessment(
  uid: string,
  assessment: Omit<AssessmentRecord, 'id' | 'userId' | 'createdAtIso'>
): Promise<AssessmentRecord> {
  const path = 'assessments';
  try {
    const cleanRecs = (assessment.recommendations || [])
      .slice(0, 8)
      .map((r) => cleanString(r, 240))
      .filter((r) => r.length > 0);
    const payload = {
      userId: cleanString(uid, 128),
      assessmentType: assessment.assessmentType,
      score: clampNumber(assessment.score, 0, 100),
      riskLevel: assessment.riskLevel,
      acuityEstimate: cleanString(assessment.acuityEstimate || '20/20', 64),
      summary: cleanString(assessment.summary, 1500),
      recommendations: cleanRecs,
      createdAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, path), payload);
    return {
      id: docRef.id,
      ...payload,
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listChallenges(uid: string): Promise<ChallengeRecord[]> {
  const path = 'challenges';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        challengeKey: String(data.challengeKey),
        title: String(data.title),
        progress: Number(data.progress || 0),
        target: Number(data.target || 1),
        completed: Boolean(data.completed),
        streakDays: Number(data.streakDays || 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertChallengeProgress(
  uid: string,
  challenge: ChallengeRecord
): Promise<ChallengeRecord> {
  const isNew = challenge.id.startsWith('local-');
  const path = isNew ? 'challenges' : `challenges/${challenge.id}`;
  try {
    const nextProgress = clampNumber(challenge.progress, 0, 1000);
    const isCompleted = nextProgress >= challenge.target;
    if (isNew) {
      const docId = `${uid}_${challenge.challengeKey}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
      const ref = doc(db, 'challenges', docId);
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        const existingData = existingSnap.data();
        if (existingData.completed) {
          return {
            id: docId,
            userId: uid,
            challengeKey: String(existingData.challengeKey),
            title: String(existingData.title),
            progress: Number(existingData.progress),
            target: Number(existingData.target),
            completed: true,
            streakDays: Number(existingData.streakDays),
            description: challenge.description,
          };
        }
        await updateDoc(ref, {
          progress: nextProgress,
          completed: isCompleted,
          streakDays: clampNumber(challenge.streakDays, 0, 3650),
          updatedAt: serverTimestamp(),
        });
        return {
          ...challenge,
          id: docId,
          progress: nextProgress,
          completed: isCompleted,
        };
      }
      await setDoc(ref, {
        userId: cleanString(uid, 128),
        challengeKey: cleanString(challenge.challengeKey, 64),
        title: cleanString(challenge.title, 120),
        progress: nextProgress,
        target: clampNumber(challenge.target, 1, 1000),
        completed: isCompleted,
        streakDays: clampNumber(challenge.streakDays, 0, 3650),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        ...challenge,
        id: docId,
        progress: nextProgress,
        completed: isCompleted,
      };
    }

    await updateDoc(doc(db, 'challenges', challenge.id), {
      progress: nextProgress,
      completed: isCompleted,
      streakDays: clampNumber(challenge.streakDays, 0, 3650),
      updatedAt: serverTimestamp(),
    });
    return {
      ...challenge,
      progress: nextProgress,
      completed: isCompleted,
    };
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveChatSnapshot(
  uid: string,
  title: string,
  lastPrompt: string,
  lastReply: string,
  messageCount: number
): Promise<void> {
  const path = 'chatThreads';
  try {
    await addDoc(collection(db, path), {
      userId: cleanString(uid, 128),
      title: cleanString(title || 'Eye-Care Consultation', 120),
      lastPrompt: cleanString(lastPrompt, 500),
      lastReply: cleanString(lastReply, 3000),
      messageCount: clampNumber(messageCount, 0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
