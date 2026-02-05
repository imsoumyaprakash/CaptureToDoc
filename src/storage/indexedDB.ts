import type { WorkflowSession, CapturedStep } from '../utils/types';

const DB_NAME = 'WorkflowWikiDB';
const DB_VERSION = 1;
const SESSIONS_STORE = 'sessions';
const SCREENSHOTS_STORE = 'screenshots';

let db: IDBDatabase | null = null;

export async function initDB(): Promise<IDBDatabase> {
  if (db) return db;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;

      if (!database.objectStoreNames.contains(SESSIONS_STORE)) {
        const sessionsStore = database.createObjectStore(SESSIONS_STORE, { keyPath: 'id' });
        sessionsStore.createIndex('createdAt', 'createdAt', { unique: false });
        sessionsStore.createIndex('status', 'status', { unique: false });
      }

      if (!database.objectStoreNames.contains(SCREENSHOTS_STORE)) {
        database.createObjectStore(SCREENSHOTS_STORE, { keyPath: 'stepId' });
      }
    };
  });
}

export async function createSession(session: WorkflowSession): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SESSIONS_STORE, 'readwrite');
    const store = transaction.objectStore(SESSIONS_STORE);
    const request = store.add(session);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function updateSession(session: WorkflowSession): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SESSIONS_STORE, 'readwrite');
    const store = transaction.objectStore(SESSIONS_STORE);
    const request = store.put(session);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getSession(id: string): Promise<WorkflowSession | null> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SESSIONS_STORE, 'readonly');
    const store = transaction.objectStore(SESSIONS_STORE);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllSessions(): Promise<WorkflowSession[]> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SESSIONS_STORE, 'readonly');
    const store = transaction.objectStore(SESSIONS_STORE);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteSession(id: string): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SESSIONS_STORE, 'readwrite');
    const store = transaction.objectStore(SESSIONS_STORE);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function addStepToSession(sessionId: string, step: CapturedStep): Promise<void> {
  const session = await getSession(sessionId);
  if (!session) throw new Error('Session not found');

  session.steps.push(step);
  session.updatedAt = Date.now();
  await updateSession(session);
}

export async function saveScreenshot(stepId: string, dataUrl: string): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SCREENSHOTS_STORE, 'readwrite');
    const store = transaction.objectStore(SCREENSHOTS_STORE);
    const request = store.put({ stepId, dataUrl });
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getScreenshot(stepId: string): Promise<string | null> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SCREENSHOTS_STORE, 'readonly');
    const store = transaction.objectStore(SCREENSHOTS_STORE);
    const request = store.get(stepId);
    request.onsuccess = () => resolve(request.result?.dataUrl || null);
    request.onerror = () => reject(request.error);
  });
}
