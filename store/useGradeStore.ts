import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Platform } from 'react-native';
import { PlatformChoice, Student, StudentTest, TeacherAccount } from '../types/grade';
import { API_BASE_URL, API_FALLBACK_URL } from '../utils/config';

type CloudSyncStatus = 'idle' | 'syncing' | 'error';
type LoginResult = 'success' | 'not-found' | 'incorrect-password' | 'error';
type RegistrationResult = 'success' | 'taken' | 'error';

const API_TIMEOUT_MS = 60_000;
const API_RETRY_COUNT = 3;
const RETRY_DELAY_MS = 3_000;
const SYNC_DEBOUNCE_MS = 300;
const SYNC_TIMEOUT_MS = 8000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type GradeState = {
  teacherAccounts: TeacherAccount[];
  currentTeacherId: string | null;
  authToken: string | null;
  selectedPlatform: PlatformChoice | null;
  hasHydrated: boolean;
  cloudSyncStatus: CloudSyncStatus;
  cloudSyncError: string | null;
  syncStatusMessage: string | null;
  cloudConnecting: boolean;
  localRevision: number;
  lastSyncRevision: number;
  setHasHydrated: (value: boolean) => void;
  resetCloudSyncState: () => void;
  setSelectedPlatform: (platform: PlatformChoice) => void;
  loginTeacher: (id: string, password: string) => Promise<LoginResult>;
  registerTeacher: (id: string, password: string, name: string) => Promise<RegistrationResult>;
  setCurrentTeacher: (id: string | null) => void;
  refreshTeacherStudents: (id?: string) => Promise<void>;
  addStudent: (student: Student) => Promise<boolean>;
  addTest: (rollNumber: string, test: StudentTest) => Promise<boolean>;
  updateTest: (rollNumber: string, test: StudentTest) => Promise<boolean>;
};

class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

class ApiTimeoutError extends Error {
  constructor() {
    super('Cloud service timed out while waking up.');
    this.name = 'ApiTimeoutError';
  }
}

function isRetryableRequestError(error: unknown): boolean {
  return !(error instanceof ApiRequestError)
    || error.status === 408
    || error.status === 429
    || error.status >= 500;
}

function normalizeTeacherId(id: string): string {
  return id.trim().toLowerCase();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isStudentArray(value: unknown): value is Student[] {
  return Array.isArray(value) && value.every((student) =>
    isRecord(student)
    && typeof student.name === 'string'
    && typeof student.rollNumber === 'string'
    && Array.isArray(student.tests)
    && student.tests.every((test) =>
      isRecord(test)
      && typeof test.testNumber === 'string'
      && Array.isArray(test.subjects)
      && test.subjects.every((subject) =>
        isRecord(subject)
        && typeof subject.name === 'string'
        && typeof subject.conductedMarks === 'number'
        && typeof subject.obtainedMarks === 'number',
      ),
    ),
  );
}

async function tryFetch(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<{ response: Response; payload: Record<string, unknown> }> {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const text = await response.text();
    let payload: unknown;

    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error(`The cloud service at ${url} returned an invalid response.`);
    }

    if (!isRecord(payload)) {
      throw new Error(`The cloud service at ${url} returned an invalid response.`);
    }
    if (!response.ok) {
      throw new ApiRequestError(
        response.status,
        typeof payload.error === 'string' ? payload.error : `Cloud request to ${url} failed.`,
      );
    }
    return { response, payload };
  } catch (error) {
    if (timedOut) {
      throw new ApiTimeoutError();
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function isFallbackWorthyError(error: unknown): boolean {
  if (error instanceof ApiRequestError) {
    return error.status === 404 || error.status >= 500;
  }
  return true; // Network errors, timeouts, etc. are fallback-worthy
}

function isLocalhost(): boolean {
  return Platform.OS === 'web'
    && typeof window !== 'undefined'
    && typeof window.location !== 'undefined'
    && window.location.hostname === 'localhost';
}

function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes('failed to fetch')
    || message.includes('network')
    || message.includes('fetch')
    || message.includes('connection')
    || message.includes('cors')
  );
}

async function requestJson(
  path: string,
  init: RequestInit,
  timeoutMs: number = API_TIMEOUT_MS,
): Promise<Record<string, unknown>> {
  const primaryUrl = `${API_BASE_URL}${path}`;
  const fallbackUrl = `${API_FALLBACK_URL}${path}`;
  const localhostFallback =
    isLocalhost()
    && API_BASE_URL !== API_FALLBACK_URL
    && !API_BASE_URL.includes('localhost');

  let lastError: unknown = null;

  // Try primary URL first (Render cloud)
  for (let attempt = 0; attempt <= API_RETRY_COUNT; attempt += 1) {
    try {
      const { payload } = await tryFetch(primaryUrl, init, timeoutMs);
      return payload;
    } catch (error) {
      lastError = error;
      console.warn(
        `[GradeScope API] Error on ${primaryUrl} (attempt ${attempt + 1}/${
          API_RETRY_COUNT + 1
        }):`,
        error instanceof Error ? error.message : String(error),
      );

      if (error instanceof ApiTimeoutError) throw error;
      if (error instanceof ApiRequestError && error.status === 401) throw error;
      if (attempt < API_RETRY_COUNT && isRetryableRequestError(error)) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }
      break; // Stop retrying primary, consider fallback
    }
  }

  // Smart localhost fallback: only when running on localhost and primary failed with a network error
  if (localhostFallback && isNetworkError(lastError)) {
    console.warn(`[GradeScope API] Falling back to local backend at ${fallbackUrl}`);
    try {
      const { payload } = await tryFetch(fallbackUrl, init, timeoutMs);
      return payload;
    } catch (error) {
      lastError = error;
      console.warn(
        `[GradeScope API] Error on ${fallbackUrl}:`,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  if (lastError instanceof ApiTimeoutError) throw lastError;
  if (lastError instanceof ApiRequestError) throw lastError;
  throw new Error(
    `Could not reach the cloud service at ${primaryUrl}. Last error: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  );
}

function getCloudError(error: unknown): string {
  if (error instanceof ApiTimeoutError) {
    return 'Server is waking up. Please wait a moment and try again.';
  }
  if (error instanceof ApiRequestError) {
    if (error.status === 401) return 'Your cloud session expired. Log in again to sync your records.';
    if (error.status === 404) return 'Cloud service endpoint not found (404). The server may be suspended.';
    if (error.status >= 500) return `Cloud server error (${error.status}). It may be waking up; please wait...`;
    return error.message;
  }
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (message.includes('cors') || message.includes('cross-origin')) {
      return 'CORS error connecting to the cloud service. Please check your network.';
    }
    if (message.includes('network') || message.includes('fetch') || message.includes('connection')) {
      return 'Network error connecting to the cloud service. Check your internet connection.';
    }
    return error.message;
  }
  return 'Could not reach the cloud service. Your local records are safe.';
}

function mergeStudents(existing: Student[], incoming: Student[]): Student[] {
  const merged = JSON.parse(JSON.stringify(existing)) as Student[];
  for (const student of incoming) {
    const index = merged.findIndex((entry) => entry.rollNumber === student.rollNumber);
    if (index === -1) {
      merged.push(JSON.parse(JSON.stringify(student)) as Student);
      continue;
    }

    const tests = [...merged[index].tests];
    for (const test of student.tests) {
      const testIndex = tests.findIndex((entry) => entry.testNumber === test.testNumber);
      if (testIndex === -1) tests.push(test);
      else tests[testIndex] = test;
    }
    merged[index] = { ...merged[index], ...student, tests };
  }
  return merged;
}

function replaceTeacherStudents(
  accounts: TeacherAccount[],
  teacherKey: string,
  students: Student[],
): TeacherAccount[] {
  return accounts.map((account) =>
    normalizeTeacherId(account.id) === teacherKey ? { ...account, students } : account,
  );
}

export const useGradeStore = create<GradeState>()(
  persist(
    (set, get) => {
      const pendingTasks = new Map<string, Promise<void>>();
      let syncDebounceTimer: ReturnType<typeof setTimeout> | null = null;

      const enqueueTeacherTask = (teacherKey: string, task: () => Promise<void>) => {
        const previous = pendingTasks.get(teacherKey) ?? Promise.resolve();
        const queued = previous
          .catch(() => undefined)
          .then(task)
          .catch((error: unknown) => {
            const state = get();
            if (normalizeTeacherId(state.currentTeacherId ?? '') === teacherKey) {
              set({ cloudSyncStatus: 'error', cloudSyncError: getCloudError(error) });
            }
          });
        pendingTasks.set(teacherKey, queued);
        void queued.then(() => {
          if (pendingTasks.get(teacherKey) === queued) pendingTasks.delete(teacherKey);
        });
        return queued;
      };

      const pushLatestStudents = (teacherId: string) => {
        const teacherKey = normalizeTeacherId(teacherId);

        // Debounce rapid consecutive sync calls
        if (syncDebounceTimer) clearTimeout(syncDebounceTimer);
        syncDebounceTimer = setTimeout(() => {
          syncDebounceTimer = null;
          void enqueueTeacherTask(teacherKey, async () => {
            const snapshot = get();
            const teacher = snapshot.teacherAccounts.find(
              (account) => normalizeTeacherId(account.id) === teacherKey,
            );
            const token = snapshot.authToken;
            if (!teacher || !token || normalizeTeacherId(snapshot.currentTeacherId ?? '') !== teacherKey) return;

            // Skip redundant sync if local state is already in sync with cloud
            if (snapshot.localRevision === snapshot.lastSyncRevision) return;

            const revision = snapshot.localRevision;
            set({ cloudSyncStatus: 'syncing', cloudSyncError: null, syncStatusMessage: null });
            try {
              const result = await requestJson(
                `/api/students/${encodeURIComponent(teacherKey)}/sync`,
                {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({ students: teacher.students }),
                },
                SYNC_TIMEOUT_MS,
              );
              if (result.ok !== true || !isStudentArray(result.students)) {
                throw new Error('Cloud returned invalid student records.');
              }
              const cloudStudents = result.students;
              set((state) => {
                if (
                  state.authToken !== token
                  || normalizeTeacherId(state.currentTeacherId ?? '') !== teacherKey
                  || state.localRevision !== revision
                ) {
                  return {};
                }
                return {
                  teacherAccounts: replaceTeacherStudents(state.teacherAccounts, teacherKey, cloudStudents),
                  lastSyncRevision: state.localRevision,
                  cloudSyncStatus: 'idle',
                  cloudSyncError: null,
                  syncStatusMessage: 'Synced',
                };
              });
              // Clear the "Synced" banner after a few seconds
              setTimeout(() => {
                set((state) => {
                  if (state.syncStatusMessage === 'Synced') return { syncStatusMessage: null };
                  return {};
                });
              }, 3000);
            } catch (error) {
              set((state) => (
                state.authToken === token && normalizeTeacherId(state.currentTeacherId ?? '') === teacherKey
                  ? { cloudSyncStatus: 'error', cloudSyncError: getCloudError(error), syncStatusMessage: null }
                  : {}
              ));
            }
          });
        }, SYNC_DEBOUNCE_MS);
      };

      const initialState = {
        teacherAccounts: [] as TeacherAccount[],
        currentTeacherId: null as string | null,
        authToken: null as string | null,
        selectedPlatform: null as PlatformChoice | null,
        hasHydrated: false,
        cloudSyncStatus: 'idle' as CloudSyncStatus,
        cloudSyncError: null as string | null,
        syncStatusMessage: null as string | null,
        cloudConnecting: false,
        localRevision: 0,
        lastSyncRevision: 0,
      };

      return {
        ...initialState,
        setHasHydrated: (value) => set({ hasHydrated: value }),
        resetCloudSyncState: () => set({ cloudSyncStatus: 'idle', cloudSyncError: null }),
        setSelectedPlatform: (platform) => set({ selectedPlatform: platform }),
        loginTeacher: async (id, password) => {
          const teacherKey = normalizeTeacherId(id);
          set({ cloudSyncStatus: 'syncing', cloudSyncError: null, cloudConnecting: true });

          try {
            const result = await requestJson('/api/auth/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ teacherId: id.trim(), password }),
            });

            const profile = result.profile;
            if (
              !isRecord(profile)
              || typeof profile.teacherId !== 'string'
              || typeof profile.teacherName !== 'string'
              || typeof result.token !== 'string'
              || !isStudentArray(result.students)
            ) {
              throw new Error('Cloud returned an invalid teacher profile.');
            }

            const profileTeacherId = profile.teacherId;
            const profileTeacherName = profile.teacherName;
            const token = result.token;
            const cloudStudents = result.students;
            set((state) => ({
              teacherAccounts: [
                ...state.teacherAccounts.filter((account) => normalizeTeacherId(account.id) !== teacherKey),
                {
                  id: profileTeacherId,
                  name: profileTeacherName,
                  students: cloudStudents,
                },
              ],
              currentTeacherId: profileTeacherId,
              authToken: token,
              cloudSyncStatus: 'idle',
              cloudSyncError: null,
              cloudConnecting: false,
              localRevision: state.localRevision + 1,
            }));
            return 'success';
          } catch (error) {
            set({
              cloudConnecting: false,
              cloudSyncStatus: error instanceof ApiRequestError ? 'idle' : 'error',
              cloudSyncError: error instanceof ApiRequestError ? null : getCloudError(error),
            });
            if (error instanceof ApiRequestError && error.status === 404) return 'not-found';
            if (error instanceof ApiRequestError && error.status === 401) return 'incorrect-password';
            return 'error';
          }
        },
        registerTeacher: async (id, password, name) => {
          const teacherId = id.trim();
          const teacherName = name.trim();
          if (!teacherId || !password || !teacherName) {
            set({
              cloudSyncStatus: 'error',
              cloudSyncError: 'Enter a Teacher ID, Password, and Teacher Name.',
            });
            return 'error';
          }

          set({ cloudSyncStatus: 'syncing', cloudSyncError: null });
          try {
            const result = await requestJson('/api/auth/register', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ teacherId, password, teacherName }),
            });
            if (result.ok !== true) throw new Error('Cloud did not confirm teacher registration.');
            const teacherKey = normalizeTeacherId(teacherId);
            set((state) => {
              const existing = state.teacherAccounts.find(
                (account) => normalizeTeacherId(account.id) === teacherKey,
              );
              return {
                teacherAccounts: [
                  ...state.teacherAccounts.filter((account) => normalizeTeacherId(account.id) !== teacherKey),
                  {
                    id: teacherId,
                    name: teacherName,
                    students: existing?.students ?? [],
                  },
                ],
                currentTeacherId: null,
                authToken: null,
                cloudSyncStatus: 'idle',
                cloudSyncError: null,
              };
            });
            return 'success';
          } catch (error) {
            set({
              cloudSyncStatus: error instanceof ApiRequestError ? 'idle' : 'error',
              cloudSyncError: error instanceof ApiRequestError && error.status === 409
                ? 'Teacher ID already taken.'
                : getCloudError(error),
            });
            return error instanceof ApiRequestError && error.status === 409 ? 'taken' : 'error';
          }
        },
        setCurrentTeacher: (id) => set(
          id
            ? { currentTeacherId: id }
            : {
                currentTeacherId: null,
                authToken: null,
                cloudSyncStatus: 'idle',
                cloudSyncError: null,
              },
        ),
        refreshTeacherStudents: async (id) => {
          const teacherId = id ?? get().currentTeacherId;
          if (!teacherId) return;
          const teacherKey = normalizeTeacherId(teacherId);
          await enqueueTeacherTask(teacherKey, async () => {
            const snapshot = get();
            const token = snapshot.authToken;
            if (
              !token
              || normalizeTeacherId(snapshot.currentTeacherId ?? '') !== teacherKey
              || !snapshot.teacherAccounts.some((account) => normalizeTeacherId(account.id) === teacherKey)
            ) {
              return;
            }

            const revision = snapshot.localRevision;
            set({ cloudSyncStatus: 'syncing', cloudSyncError: null });
            try {
              const result = await requestJson(
                `/api/students/${encodeURIComponent(teacherKey)}`,
                { headers: { Authorization: `Bearer ${token}` } },
              );
              if (result.ok !== true || !isStudentArray(result.students)) {
                throw new Error('Cloud returned invalid student records.');
              }
              const cloudStudents = result.students;
              set((state) => {
                if (
                  state.authToken !== token
                  || normalizeTeacherId(state.currentTeacherId ?? '') !== teacherKey
                  || state.localRevision !== revision
                ) {
                  return {};
                }
                return {
                  teacherAccounts: replaceTeacherStudents(state.teacherAccounts, teacherKey, cloudStudents),
                  cloudSyncStatus: 'idle',
                  cloudSyncError: null,
                };
              });
            } catch (error) {
              set((state) => (
                state.authToken === token && normalizeTeacherId(state.currentTeacherId ?? '') === teacherKey
                  ? { cloudSyncStatus: 'error', cloudSyncError: getCloudError(error) }
                  : {}
              ));
            }
          });
        },
        addStudent: async (student) => {
          const teacherId = get().currentTeacherId;
          if (!teacherId) return false;
          const teacherKey = normalizeTeacherId(teacherId);

          const snapshot = get();
          const teacher = snapshot.teacherAccounts.find(
            (account) => normalizeTeacherId(account.id) === teacherKey,
          );
          if (!teacher || teacher.students.some((entry) => entry.rollNumber === student.rollNumber)) {
            return false;
          }

          set({ cloudSyncStatus: 'syncing', cloudSyncError: null, cloudConnecting: true });
          try {
            const updatedStudents = [...teacher.students, student];
            const result = await requestJson(
              `/api/students/${encodeURIComponent(teacherKey)}/sync`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${snapshot.authToken ?? ''}`,
                },
                body: JSON.stringify({ students: updatedStudents }),
              },
            );
            if (result.ok !== true || !isStudentArray(result.students)) {
              throw new Error('Cloud returned invalid student records.');
            }
            const cloudStudents = result.students;
            set((currentState) => {
              if (
                currentState.authToken !== snapshot.authToken
                || normalizeTeacherId(currentState.currentTeacherId ?? '') !== teacherKey
              ) {
                return {};
              }
              return {
                teacherAccounts: replaceTeacherStudents(currentState.teacherAccounts, teacherKey, cloudStudents),
                cloudSyncStatus: 'idle',
                cloudSyncError: null,
                cloudConnecting: false,
                localRevision: currentState.localRevision + 1,
              };
            });
            return true;
          } catch (error) {
            set((currentState) => {
              if (normalizeTeacherId(currentState.currentTeacherId ?? '') !== teacherKey) return {};
              return {
                cloudSyncStatus: 'error',
                cloudSyncError: getCloudError(error),
                cloudConnecting: false,
              };
            });
            return false;
          }
        },
        addTest: async (rollNumber, test) => {
          const teacherId = get().currentTeacherId;
          if (!teacherId) return false;
          const teacherKey = normalizeTeacherId(teacherId);

          const snapshot = get();
          const teacher = snapshot.teacherAccounts.find(
            (account) => normalizeTeacherId(account.id) === teacherKey,
          );
          const student = teacher?.students.find((entry) => entry.rollNumber === rollNumber);
          if (!teacher || !student || student.tests.some((entry) => entry.testNumber === test.testNumber)) {
            return false;
          }

          set({ cloudSyncStatus: 'syncing', cloudSyncError: null, cloudConnecting: true });
          try {
            const updatedStudents = snapshot.teacherAccounts.map((account) =>
              normalizeTeacherId(account.id) !== teacherKey
                ? account
                : {
                    ...account,
                    students: account.students.map((entry) =>
                      entry.rollNumber === rollNumber
                        ? { ...entry, tests: [...entry.tests, test] }
                        : entry,
                    ),
                  },
            );
            const flatStudents = updatedStudents.flatMap((account) => account.students);
            const result = await requestJson(
              `/api/students/${encodeURIComponent(teacherKey)}/sync`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${snapshot.authToken ?? ''}`,
                },
                body: JSON.stringify({ students: flatStudents }),
              },
            );
            if (result.ok !== true || !isStudentArray(result.students)) {
              throw new Error('Cloud returned invalid student records.');
            }
            const cloudStudents = result.students;
            set((currentState) => {
              if (
                currentState.authToken !== snapshot.authToken
                || normalizeTeacherId(currentState.currentTeacherId ?? '') !== teacherKey
              ) {
                return {};
              }
              return {
                teacherAccounts: replaceTeacherStudents(currentState.teacherAccounts, teacherKey, cloudStudents),
                cloudSyncStatus: 'idle',
                cloudSyncError: null,
                cloudConnecting: false,
                localRevision: currentState.localRevision + 1,
              };
            });
            return true;
          } catch (error) {
            set((currentState) => {
              if (normalizeTeacherId(currentState.currentTeacherId ?? '') !== teacherKey) return {};
              return {
                cloudSyncStatus: 'error',
                cloudSyncError: getCloudError(error),
                cloudConnecting: false,
              };
            });
            return false;
          }
        },
        updateTest: async (rollNumber, test) => {
          const teacherId = get().currentTeacherId;
          if (!teacherId) return false;
          const teacherKey = normalizeTeacherId(teacherId);

          const snapshot = get();
          const teacher = snapshot.teacherAccounts.find(
            (account) => normalizeTeacherId(account.id) === teacherKey,
          );
          const student = teacher?.students.find((entry) => entry.rollNumber === rollNumber);
          if (!teacher || !student || !student.tests.some((entry) => entry.testNumber === test.testNumber)) {
            return false;
          }

          set({ cloudSyncStatus: 'syncing', cloudSyncError: null, cloudConnecting: true });
          try {
            const updatedStudents = snapshot.teacherAccounts.map((account) =>
              normalizeTeacherId(account.id) !== teacherKey
                ? account
                : {
                    ...account,
                    students: account.students.map((entry) =>
                      entry.rollNumber !== rollNumber
                        ? entry
                        : {
                            ...entry,
                            tests: entry.tests.map((existing) =>
                              existing.testNumber === test.testNumber ? test : existing,
                            ),
                          },
                    ),
                  },
            );
            const flatStudents = updatedStudents.flatMap((account) => account.students);
            const result = await requestJson(
              `/api/students/${encodeURIComponent(teacherKey)}/sync`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${snapshot.authToken ?? ''}`,
                },
                body: JSON.stringify({ students: flatStudents }),
              },
            );
            if (result.ok !== true || !isStudentArray(result.students)) {
              throw new Error('Cloud returned invalid student records.');
            }
            const cloudStudents = result.students;
            set((currentState) => {
              if (
                currentState.authToken !== snapshot.authToken
                || normalizeTeacherId(currentState.currentTeacherId ?? '') !== teacherKey
              ) {
                return {};
              }
              return {
                teacherAccounts: replaceTeacherStudents(currentState.teacherAccounts, teacherKey, cloudStudents),
                cloudSyncStatus: 'idle',
                cloudSyncError: null,
                cloudConnecting: false,
                localRevision: currentState.localRevision + 1,
              };
            });
            return true;
          } catch (error) {
            set((currentState) => {
              if (normalizeTeacherId(currentState.currentTeacherId ?? '') !== teacherKey) return {};
              return {
                cloudSyncStatus: 'error',
                cloudSyncError: getCloudError(error),
                cloudConnecting: false,
              };
            });
            return false;
          }
        },
      };
    },
    {
      name: 'gradescope-store',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (state.currentTeacherId && !state.authToken) state.setCurrentTeacher(null);
        state.resetCloudSyncState();
        state.setHasHydrated(true);
      },
    },
  ),
);
