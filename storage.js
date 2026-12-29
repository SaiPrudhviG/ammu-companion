// Local-first persistence for Ammu's Companion (localStorage + IndexedDB for optional voice greeting audio).

import { createWelcomeMessage, getLocalDateKey } from './data.js';

const STORAGE_KEY = 'ammu-companion-state-v1';
const THEME_KEY = 'color-scheme';
const IDB_NAME = 'ammu-companion-media';
const IDB_STORE = 'audio';
const GREETING_CLIP_KEY = 'greeting-clip';

export function createDefaultState() {
  const profile = {
    companionName: 'Noor',
    userFullName: 'Sumaiya',
    userNickname: 'Ammu',
    vibe: 'playful',
    aboutMe: 'Practicing Muslim, loves warm and playful chats.',
    hijriOffset: 0,
    onboarded: false
  };

  return {
    version: 1,
    profile,
    settings: {
      geminiApiKey: '',
      geminiModel: 'gemini-2.5-flash',
      customModelId: '',
      voiceURI: '',
      voiceRate: 1,
      voicePitch: 1.03,
      autoSpeak: false,
      tasbihSound: true
    },
    messages: [createWelcomeMessage(profile)],
    memories: [
      {
        id: 'mem-seed-1',
        text: 'Name is Sumaiya, loves to be called Ammu.',
        category: 'favorites',
        pinned: true,
        source: 'setup',
        createdAt: new Date().toISOString()
      },
      {
        id: 'mem-seed-2',
        text: 'Values Islamic faith warmly alongside playful, lighthearted chats.',
        category: 'faith',
        pinned: true,
        source: 'setup',
        createdAt: new Date().toISOString()
      }
    ],
    dailyLogs: {},
    tasbih: {
      presetId: 'subhanallah',
      count: 0,
      target: 33,
      lifetime: 0
    }
  };
}

export function createEmptyDayLog(dateKey = getLocalDateKey()) {
  return {
    dateKey,
    mood: '',
    niyyah: '',
    priorities: [],
    gratitude: ['', '', ''],
    note: '',
    prayers: {
      fajr: false,
      dhuhr: false,
      asr: false,
      maghrib: false,
      isha: false
    },
    updatedAt: new Date().toISOString()
  };
}

export function loadState() {
  const fallback = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    const merged = {
      ...fallback,
      ...parsed,
      profile: { ...fallback.profile, ...(parsed.profile || {}) },
      settings: { ...fallback.settings, ...(parsed.settings || {}) },
      tasbih: { ...fallback.tasbih, ...(parsed.tasbih || {}) },
      messages: Array.isArray(parsed.messages) && parsed.messages.length ? parsed.messages : fallback.messages,
      memories: Array.isArray(parsed.memories) ? parsed.memories : fallback.memories,
      dailyLogs: parsed.dailyLogs && typeof parsed.dailyLogs === 'object' ? parsed.dailyLogs : {}
    };
    return merged;
  } catch {
    return fallback;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function getDayLog(state, dateKey = getLocalDateKey()) {
  let existing = state.dailyLogs[dateKey];
  if (!existing || typeof existing !== 'object') {
    existing = createEmptyDayLog(dateKey);
    state.dailyLogs[dateKey] = existing;
    return existing;
  }
  if (!existing.dateKey) existing.dateKey = dateKey;
  if (typeof existing.mood !== 'string') existing.mood = '';
  if (typeof existing.niyyah !== 'string') existing.niyyah = '';
  if (typeof existing.note !== 'string') existing.note = '';
  if (!Array.isArray(existing.priorities)) existing.priorities = [];
  if (!Array.isArray(existing.gratitude)) {
    existing.gratitude = ['', '', ''];
  } else {
    while (existing.gratitude.length < 3) existing.gratitude.push('');
  }
  if (!existing.prayers || typeof existing.prayers !== 'object') {
    existing.prayers = createEmptyDayLog(dateKey).prayers;
  } else {
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
      existing.prayers[p] = Boolean(existing.prayers[p]);
    }
  }
  return existing;
}

// Theme preference follows the exact 3-state model: absent = system, 'light' or 'dark' = override.
export function getStoredTheme() {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === 'light' || val === 'dark' ? val : 'system';
  } catch {
    return 'system';
  }
}

export function applyTheme(mode) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = mode === 'light' || mode === 'dark' ? mode : 'light dark';
  if (meta) meta.content = content;
  try {
    if (mode === 'light' || mode === 'dark') {
      localStorage.setItem(THEME_KEY, mode);
    } else {
      localStorage.removeItem(THEME_KEY);
    }
  } catch {
    // Ignore storage denial while keeping DOM theme applied
  }
}

// Safe export excludes API keys so backups are safe to save/share.
export function buildSafeExport(state) {
  const clone = typeof structuredClone === 'function' ? structuredClone(state) : JSON.parse(JSON.stringify(state));
  if (clone.settings) {
    clone.settings.geminiApiKey = '';
  }
  return clone;
}

export function parseImportedState(jsonText, currentState) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file is not a valid JSON object.');
  }
  const defaults = createDefaultState();
  return {
    ...defaults,
    profile: { ...defaults.profile, ...(parsed.profile || {}) },
    settings: {
      ...defaults.settings,
      ...(parsed.settings || {}),
      // Preserve existing browser-local API key rather than overwriting with blank export
      geminiApiKey: currentState.settings.geminiApiKey || ''
    },
    messages: Array.isArray(parsed.messages) && parsed.messages.length ? parsed.messages : defaults.messages,
    memories: Array.isArray(parsed.memories) ? parsed.memories : [],
    dailyLogs: parsed.dailyLogs && typeof parsed.dailyLogs === 'object' ? parsed.dailyLogs : {},
    tasbih: { ...defaults.tasbih, ...(parsed.tasbih || {}) }
  };
}

// IndexedDB for optional personal voice greeting audio clip (recorded or uploaded locally).
function openMediaDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable in this browser.'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Could not open local audio storage.'));
  });
}

export async function saveGreetingClip(blob, label = 'Custom voice greeting') {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put({ blob, label, savedAt: new Date().toISOString() }, GREETING_CLIP_KEY);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error('Could not save greeting clip.'));
  });
}

export async function loadGreetingClip() {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(GREETING_CLIP_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error('Could not read greeting clip.'));
  });
}

export async function deleteGreetingClip() {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(GREETING_CLIP_KEY);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error('Could not delete greeting clip.'));
  });
}
