import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  getDocs,
  collection,
  deleteDoc,
  getDocFromServer,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Wazifah, WazifahSession, UserSettings } from '../types/wazifah';

// Initialize Firebase App
const app = initializeApp({
  apiKey: firebaseConfig.apiKey,
  authDomain: firebaseConfig.authDomain,
  projectId: firebaseConfig.projectId,
  storageBucket: firebaseConfig.storageBucket,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
});

export const auth = getAuth(app);

// Use custom firestore database ID if specified
const configRecord = firebaseConfig as Record<string, any>;
export const db = configRecord.firestoreDatabaseId && configRecord.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, configRecord.firestoreDatabaseId)
  : getFirestore(app);

export const googleProvider = new GoogleAuthProvider();

// Boot check to validate connection as per Firebase skill guidelines
export async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore client is offline. Please check your internet or Firebase configuration.');
    }
  }
}
testFirestoreConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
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

function stripUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as Partial<T>;
}

async function ensureUserProfile(user: User, displayNameOverride?: string): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        id: user.uid,
        email: user.email || '',
        displayName: (displayNameOverride || user.displayName || 'Wazifah Reciter').slice(0, 120),
        createdAt: new Date().toISOString(),
      });
    } else {
      const existingData = existingSnap.data();
      await setDoc(
        userRef,
        {
          email: user.email || existingData.email || '',
          displayName: (displayNameOverride || user.displayName || existingData.displayName || 'Wazifah Reciter').slice(0, 120),
        },
        { merge: true }
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// --- Auth Helper Functions ---

export async function loginWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  await ensureUserProfile(user);
  return user;
}

export async function loginWithEmail(email: string, pass: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email, pass);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function registerWithEmail(email: string, pass: string, displayName?: string): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email, pass);
  const user = result.user;
  if (displayName) {
    await updateProfile(user, { displayName });
  }
  await ensureUserProfile(user, displayName);
  return user;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function sendResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

// --- Cloud Data Synchronization ---

// Custom Wazifahs
export async function fetchUserCustomWazifahs(userId: string): Promise<Wazifah[]> {
  const path = `users/${userId}/customWazifahs`;
  try {
    const colRef = collection(db, 'users', userId, 'customWazifahs');
    const snapshot = await getDocs(colRef);
    const items: Wazifah[] = [];
    snapshot.forEach(docSnap => {
      items.push(docSnap.data() as Wazifah);
    });
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserCustomWazifahCloud(userId: string, wazifah: Wazifah): Promise<void> {
  const path = `users/${userId}/customWazifahs/${wazifah.id}`;
  try {
    const docRef = doc(db, 'users', userId, 'customWazifahs', wazifah.id);
    await setDoc(
      docRef,
      stripUndefined({
        ...wazifah,
        userId,
        updatedAt: new Date().toISOString(),
      }),
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteUserCustomWazifahCloud(userId: string, wazifahId: string): Promise<void> {
  const path = `users/${userId}/customWazifahs/${wazifahId}`;
  try {
    const docRef = doc(db, 'users', userId, 'customWazifahs', wazifahId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Sessions & Metrics
export async function fetchUserSessions(userId: string): Promise<WazifahSession[]> {
  const path = `users/${userId}/sessions`;
  try {
    const colRef = collection(db, 'users', userId, 'sessions');
    const snapshot = await getDocs(colRef);
    const items: WazifahSession[] = [];
    snapshot.forEach(docSnap => {
      items.push(docSnap.data() as WazifahSession);
    });
    // Sort descending by completion time
    items.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserSessionCloud(userId: string, session: WazifahSession): Promise<void> {
  const path = `users/${userId}/sessions/${session.id}`;
  try {
    const docRef = doc(db, 'users', userId, 'sessions', session.id);
    await setDoc(
      docRef,
      stripUndefined({
        ...session,
        userId,
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteUserSessionCloud(userId: string, sessionId: string): Promise<void> {
  const path = `users/${userId}/sessions/${sessionId}`;
  try {
    const docRef = doc(db, 'users', userId, 'sessions', sessionId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearAllUserSessionsCloud(userId: string): Promise<void> {
  const path = `users/${userId}/sessions`;
  try {
    const colRef = collection(db, 'users', userId, 'sessions');
    const snapshot = await getDocs(colRef);
    const batch = writeBatch(db);
    snapshot.forEach(docSnap => {
      batch.delete(docSnap.ref);
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Settings
export async function fetchUserSettingsCloud(userId: string): Promise<UserSettings | null> {
  const path = `users/${userId}/settings/preferences`;
  try {
    const docRef = doc(db, 'users', userId, 'settings', 'preferences');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as UserSettings;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveUserSettingsCloud(userId: string, settings: UserSettings): Promise<void> {
  const path = `users/${userId}/settings/preferences`;
  try {
    const docRef = doc(db, 'users', userId, 'settings', 'preferences');
    await setDoc(
      docRef,
      stripUndefined({
        ...settings,
        userId,
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Stretch & Streak Calibration Cloud Sync
export interface CloudStretchData {
  stretchTargets?: Record<string, number>;
  stretchOffsets?: Record<string, number>;
  selectedWazifahId?: string;
}

export async function fetchUserStretchDataCloud(userId: string): Promise<CloudStretchData | null> {
  const path = `users/${userId}/settings/stretch_data`;
  try {
    const docRef = doc(db, 'users', userId, 'settings', 'stretch_data');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as CloudStretchData;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveUserStretchDataCloud(userId: string, data: CloudStretchData): Promise<void> {
  const path = `users/${userId}/settings/stretch_data`;
  try {
    const docRef = doc(db, 'users', userId, 'settings', 'stretch_data');
    await setDoc(
      docRef,
      stripUndefined({
        ...data,
        userId,
        updatedAt: new Date().toISOString(),
      }),
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
