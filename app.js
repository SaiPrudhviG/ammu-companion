// Ammu's Companion — local-first personal browser companion (zero build step, GitHub Pages ready).

import {
  DHIKR_PRESETS,
  GEMINI_MODELS,
  MEMORY_CATEGORIES,
  MOODS,
  NAME_PRESETS,
  PRAYERS,
  STARTER_PROMPTS,
  VIBES,
  createWelcomeMessage,
  formatReadableDate,
  formatShortWeekday,
  generateOfflineReply,
  getDailyDua,
  getGregorianDisplay,
  getHijriDisplay,
  getLocalDateKey,
  getRecentDateKeys,
  getTimeGreeting
} from './data.js';
import {
  applyTheme,
  buildSafeExport,
  deleteGreetingClip,
  getDayLog,
  getStoredTheme,
  loadGreetingClip,
  loadState,
  parseImportedState,
  saveGreetingClip,
  saveState
} from './storage.js';
import { askGemini, resolveModelId, testGeminiConnection } from './gemini.js';
import {
  createRecognizer,
  getSortedVoices,
  getSpeakingId,
  isMediaRecorderSupported,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  onVoicesChanged,
  playGentleChime,
  playGreetingBlob,
  recordVoiceClip,
  speakText,
  stopGreetingAudio,
  stopSpeaking
} from './voice.js';

const TASBIH_CIRCUMFERENCE = 2 * Math.PI * 76;

let state = loadState();
let activeView = 'chat';
let activeMemoryFilter = 'all';
let isSending = false;
let recognizer = null;
let isListening = false;
let activeRecorder = null;
let greetingRecord = null;
let pendingConfirmAction = null;

// --- Helpers ---
const $ = (id) => document.getElementById(id);

function uid(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function persist() {
  saveState(state);
  updateSidebarStats();
}

function showToast(message, actionLabel, onAction) {
  const region = $('toast-region');
  if (!region) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  const span = document.createElement('span');
  span.textContent = message;
  toast.appendChild(span);

  if (actionLabel && typeof onAction === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = actionLabel;
    btn.addEventListener('click', () => {
      onAction();
      toast.remove();
    });
    toast.appendChild(btn);
  }

  region.appendChild(toast);
  setTimeout(() => toast.remove(), actionLabel ? 5500 : 3400);
}

// Safe DOM markdown renderer (zero untrusted innerHTML!).
function appendInlineFormatted(parent, text) {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match;
  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      const el = document.createElement('strong');
      el.textContent = token.slice(2, -2);
      parent.appendChild(el);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      const el = document.createElement('em');
      el.textContent = token.slice(1, -1);
      parent.appendChild(el);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const el = document.createElement('code');
      el.textContent = token.slice(1, -1);
      parent.appendChild(el);
    }
    lastIndex = tokenRegex.lastIndex;
  }
  if (lastIndex < text.length) {
    parent.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

function renderFormattedMessage(container, text) {
  container.replaceChildren();
  const blocks = String(text || '').split(/\n{2,}/);
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trimEnd());
    const allBullets = lines.every((l) => /^\s*[-*•]\s+/.test(l));
    if (allBullets) {
      const ul = document.createElement('ul');
      for (const line of lines) {
        const li = document.createElement('li');
        appendInlineFormatted(li, line.replace(/^\s*[-*•]\s+/, ''));
        ul.appendChild(li);
      }
      container.appendChild(ul);
    } else {
      const p = document.createElement('p');
      lines.forEach((line, idx) => {
        if (idx > 0) p.appendChild(document.createElement('br'));
        appendInlineFormatted(p, line);
      });
      container.appendChild(p);
    }
  }
}

function formatMessageTime(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
  } catch {
    return '';
  }
}

// --- Memory helpers ---
function addMemory(text, category = 'notes', source = 'chat', pinned = false) {
  const cleaned = String(text || '').trim();
  if (!cleaned) return null;
  const duplicate = state.memories.find((m) => m.text.toLowerCase() === cleaned.toLowerCase());
  if (duplicate) return null;

  const entry = {
    id: uid('mem'),
    text: cleaned.slice(0, 240),
    category: MEMORY_CATEGORIES.some((c) => c.id === category) ? category : 'notes',
    pinned: Boolean(pinned),
    source,
    createdAt: new Date().toISOString()
  };
  state.memories.unshift(entry);
  persist();
  return entry;
}

// --- Navigation & Shell ---
function updateBrandAndHeader() {
  const bot = state.profile.companionName || 'Noor';
  const nick = state.profile.userNickname || 'Ammu';
  document.title = `${bot} — ${nick}'s Companion`;

  $('sidebar-bot-name').textContent = bot;
  $('sidebar-sub').textContent = `For ${nick}`;

  const greeting = getTimeGreeting(nick, bot);
  $('chat-heading').textContent = greeting.title;
  $('chat-subtitle').textContent = greeting.subtitle;

  $('pill-gregorian').textContent = getGregorianDisplay();
  const hijri = getHijriDisplay(state.profile.hijriOffset || 0);
  const hijriPill = $('pill-hijri');
  if (hijri) {
    hijriPill.textContent = `${hijri} AH`;
    hijriPill.hidden = false;
  } else {
    hijriPill.hidden = true;
  }

  const dua = getDailyDua();
  $('dua-source').textContent = dua.source;
  $('dua-arabic').textContent = dua.arabic;
  $('dua-translit').textContent = dua.transliteration;
  $('dua-translation').textContent = dua.translation;

  const hasKey = Boolean(state.settings.geminiApiKey?.trim());
  const dotClass = hasKey ? 'status-dot is-online' : 'status-dot';
  $('sidebar-status-dot').className = dotClass;
  $('header-status-dot').className = dotClass;
  $('sidebar-status-text').textContent = hasKey ? `Gemini · ${resolveModelId(state.settings)}` : 'Offline Cozy Mode';
  $('header-status-text').textContent = hasKey ? 'Gemini Ready' : 'Add Gemini Key';

  updateAutoSpeakUI();
}

function updateAutoSpeakUI() {
  const on = Boolean(state.settings.autoSpeak);
  const btn = $('auto-speak-toggle');
  btn.setAttribute('aria-pressed', String(on));
  $('auto-speak-label').textContent = on ? 'Voice On' : 'Voice Off';
  $('setting-auto-speak').checked = on;
}

function updateSidebarStats() {
  const today = getDayLog(state, getLocalDateKey());
  const prayersDone = PRAYERS.filter((p) => today.prayers[p.id]).length;
  $('stat-memories').textContent = String(state.memories.length);
  $('stat-prayers').textContent = `${prayersDone}/5`;
  $('stat-dhikr').textContent = String(state.tasbih.lifetime || 0);
}

function switchView(viewName) {
  activeView = viewName;
  for (const id of ['chat', 'today', 'memories', 'settings']) {
    const section = $(`view-${id}`);
    section.hidden = id !== viewName;
  }
  document.querySelectorAll('[data-view]').forEach((btn) => {
    const isCurrent = btn.dataset.view === viewName;
    btn.classList.toggle('is-active', isCurrent);
    if (isCurrent) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  if (viewName === 'today') renderTodayView();
  if (viewName === 'memories') renderMemoriesView();
  if (viewName === 'settings') renderSettingsView();
  if (viewName === 'chat') scrollChatToBottom();

  const heading = $(`${viewName}-heading`);
  if (heading) heading.focus({ preventScroll: true });
}

// --- Chat View ---
function scrollChatToBottom() {
  const feed = $('chat-feed');
  if (!feed) return;
  requestAnimationFrame(() => {
    feed.scrollTop = feed.scrollHeight;
  });
}

function renderStarterChips() {
  const row = $('starter-row');
  row.replaceChildren();
  for (const prompt of STARTER_PROMPTS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'starter-chip';
    btn.textContent = prompt;
    btn.addEventListener('click', () => {
      $('chat-input').value = prompt;
      submitChatMessage(prompt);
    });
    row.appendChild(btn);
  }
}

function renderChatMessages() {
  const feed = $('chat-feed');
  feed.replaceChildren();
  const speakingId = getSpeakingId();

  for (const msg of state.messages) {
    const row = document.createElement('div');
    row.className = `msg-row ${msg.role === 'user' ? 'is-user' : 'is-assistant'}`;

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    if (msg.role === 'user') {
      bubble.textContent = msg.text;
    } else {
      renderFormattedMessage(bubble, msg.text);
    }
    row.appendChild(bubble);

    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const time = document.createElement('span');
    time.textContent = formatMessageTime(msg.createdAt);
    meta.appendChild(time);

    if (msg.role === 'assistant') {
      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'msg-action-btn';
      const active = speakingId === msg.id;
      speakBtn.textContent = active ? 'Stop' : 'Speak';
      speakBtn.setAttribute('aria-label', active ? 'Stop reading aloud' : 'Read this reply aloud');
      speakBtn.addEventListener('click', () => {
        if (getSpeakingId() === msg.id) {
          stopSpeaking(() => renderChatMessages());
        } else {
          speakText(msg.text, {
            id: msg.id,
            voiceURI: state.settings.voiceURI,
            rate: state.settings.voiceRate,
            pitch: state.settings.voicePitch,
            onStateChange: (_, errMsg) => {
              if (errMsg) showToast(errMsg);
              renderChatMessages();
            }
          });
        }
      });
      meta.appendChild(speakBtn);

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'msg-action-btn';
      saveBtn.textContent = 'Save note';
      saveBtn.addEventListener('click', () => {
        const snippet = msg.text.replace(/\s+/g, ' ').slice(0, 180);
        openMemoryDialog({ text: snippet, category: 'notes', pinned: false });
      });
      meta.appendChild(saveBtn);
    } else {
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'msg-action-btn';
      saveBtn.textContent = 'Remember';
      saveBtn.addEventListener('click', () => {
        const created = addMemory(msg.text, 'notes', 'chat', false);
        if (created) showToast('Saved to Memories!');
        else showToast('Already in your Memories.');
      });
      meta.appendChild(saveBtn);
    }

    row.appendChild(meta);
    feed.appendChild(row);
  }

  if (isSending) {
    const typing = document.createElement('div');
    typing.className = 'msg-row is-assistant';
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    const dots = document.createElement('div');
    dots.className = 'typing-dots';
    dots.setAttribute('aria-label', `${state.profile.companionName} is thinking`);
    dots.append(document.createElement('span'), document.createElement('span'), document.createElement('span'));
    bubble.appendChild(dots);
    typing.appendChild(bubble);
    feed.appendChild(typing);
  }

  scrollChatToBottom();
}

function autoResizeTextarea(el) {
  el.style.height = 'auto';
  const nextHeight = Math.min(el.scrollHeight, 140);
  el.style.height = `${nextHeight}px`;
  el.style.overflowY = el.scrollHeight > 140 ? 'auto' : 'hidden';
}

async function submitChatMessage(rawText) {
  const text = String(rawText ?? $('chat-input').value).trim();
  if (!text || isSending) return;

  const input = $('chat-input');
  input.value = '';
  autoResizeTextarea(input);

  const userMsg = {
    id: uid('msg'),
    role: 'user',
    text,
    createdAt: new Date().toISOString()
  };
  state.messages.push(userMsg);
  isSending = true;
  $('send-btn').disabled = true;
  persist();
  renderChatMessages();

  try {
    let result;
    if (state.settings.geminiApiKey?.trim()) {
      result = await askGemini(text, state);
    } else {
      await new Promise((r) => setTimeout(r, 320));
      result = generateOfflineReply(text, state);
    }

    const assistantMsg = {
      id: uid('msg'),
      role: 'assistant',
      text: result.text,
      createdAt: new Date().toISOString()
    };
    state.messages.push(assistantMsg);

    const addedMemories = [];
    for (const mem of result.newMemories || []) {
      const saved = addMemory(mem.text, mem.category, 'chat', false);
      if (saved) addedMemories.push(saved);
    }

    if (result.suggestedMood) {
      const today = getDayLog(state, getLocalDateKey());
      if (!today.mood) {
        today.mood = result.suggestedMood;
        today.updatedAt = new Date().toISOString();
      }
    }

    persist();

    if (addedMemories.length > 0) {
      const first = addedMemories[0];
      showToast(
        `${state.profile.companionName} remembered: "${first.text}"`,
        'Undo',
        () => {
          state.memories = state.memories.filter((m) => !addedMemories.some((a) => a.id === m.id));
          persist();
          if (activeView === 'memories') renderMemoriesView();
        }
      );
    }

    if (state.settings.autoSpeak) {
      speakText(assistantMsg.text, {
        id: assistantMsg.id,
        voiceURI: state.settings.voiceURI,
        rate: state.settings.voiceRate,
        pitch: state.settings.voicePitch,
        onStateChange: () => renderChatMessages()
      });
    }
  } catch (err) {
    state.messages.push({
      id: uid('msg'),
      role: 'assistant',
      text: `Oops — I ran into a hiccup reaching Gemini: **${err?.message || 'Network error'}**\n\nCheck your key or model in **Settings → AI Brain** and try again.`,
      createdAt: new Date().toISOString()
    });
    persist();
  } finally {
    isSending = false;
    $('send-btn').disabled = false;
    renderChatMessages();
  }
}

// --- Today View ---
function renderTodayView() {
  const todayKey = getLocalDateKey();
  const log = getDayLog(state, todayKey);
  const hijri = getHijriDisplay(state.profile.hijriOffset || 0);
  $('today-date-sub').textContent = `${getGregorianDisplay()}${hijri ? ` · ${hijri} AH` : ''}`;

  // Mood
  const moodGrid = $('mood-grid');
  moodGrid.replaceChildren();
  const selectedMoodObj = MOODS.find((m) => m.id === log.mood);
  $('mood-saved-label').textContent = selectedMoodObj ? `${selectedMoodObj.icon} ${selectedMoodObj.label}` : 'Pick a mood';

  for (const mood of MOODS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mood-btn${log.mood === mood.id ? ' is-selected' : ''}`;
    btn.setAttribute('aria-pressed', String(log.mood === mood.id));
    const em = document.createElement('span');
    em.className = 'mood-emoji';
    em.textContent = mood.icon;
    const lbl = document.createElement('span');
    lbl.textContent = mood.label;
    btn.append(em, lbl);
    btn.addEventListener('click', () => {
      log.mood = log.mood === mood.id ? '' : mood.id;
      log.updatedAt = new Date().toISOString();
      persist();
      renderTodayView();
    });
    moodGrid.appendChild(btn);
  }

  $('niyyah-input').value = log.niyyah || '';
  renderPriorities(log);

  // Salah tracker
  const prayerList = $('prayer-list');
  prayerList.replaceChildren();
  const updateSalahSummary = () => {
    const prayedCount = PRAYERS.filter((p) => log.prayers[p.id]).length;
    $('salah-count-badge').textContent = `${prayedCount} / 5`;
    $('prayer-celebration').hidden = prayedCount !== 5;
    const weekStrip = $('prayer-week-strip');
    weekStrip.replaceChildren();
    for (const key of getRecentDateKeys(7)) {
      const dLog = state.dailyLogs[key];
      const count = dLog ? PRAYERS.filter((p) => dLog.prayers?.[p.id]).length : 0;
      const col = document.createElement('div');
      col.className = 'day-col';
      const lbl = document.createElement('div');
      lbl.textContent = formatShortWeekday(key);
      const dot = document.createElement('div');
      dot.className = `day-dot${count === 5 ? ' is-full' : count > 0 ? ' is-some' : ''}`;
      dot.textContent = String(count);
      dot.title = `${formatReadableDate(key)}: ${count}/5 prayers`;
      col.append(lbl, dot);
      weekStrip.appendChild(col);
    }
  };

  for (const prayer of PRAYERS) {
    const done = Boolean(log.prayers[prayer.id]);

    const row = document.createElement('label');
    row.className = `prayer-row${done ? ' is-done' : ''}`;
    const left = document.createElement('span');
    left.className = 'prayer-left';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = done;
    cb.addEventListener('change', () => {
      log.prayers[prayer.id] = cb.checked;
      log.updatedAt = new Date().toISOString();
      row.classList.toggle('is-done', cb.checked);
      persist();
      if (cb.checked && state.settings.tasbihSound) playGentleChime(false);
      updateSalahSummary();
      if (PRAYERS.every((p) => log.prayers[p.id])) {
        showToast('MashaAllah! All 5 prayers checked in today.');
      }
    });
    const name = document.createElement('span');
    name.className = 'prayer-name';
    name.textContent = prayer.label;
    left.append(cb, name);

    const ar = document.createElement('span');
    ar.className = 'prayer-arabic';
    ar.lang = 'ar';
    ar.textContent = prayer.arabic;

    row.append(left, ar);
    prayerList.appendChild(row);
  }

  updateSalahSummary();

  // Tasbih
  renderTasbih();

  // Gratitude & Note
  $('shukr-1').value = log.gratitude[0] || '';
  $('shukr-2').value = log.gratitude[1] || '';
  $('shukr-3').value = log.gratitude[2] || '';
  $('day-note-input').value = log.note || '';

  // History
  const hist = $('history-list');
  hist.replaceChildren();
  const keys = Object.keys(state.dailyLogs)
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 10)
    .filter((k) => {
      const item = state.dailyLogs[k];
      return item && (item.mood || item.niyyah || item.note || (item.gratitude || []).some(Boolean) || Object.values(item.prayers || {}).some(Boolean));
    });

  if (!keys.length) {
    const empty = document.createElement('p');
    empty.className = 'muted small';
    empty.textContent = 'Your daily reflections will gently gather here as you check in.';
    hist.appendChild(empty);
  } else {
    for (const key of keys) {
      const item = state.dailyLogs[key];
      const row = document.createElement('div');
      row.className = 'history-row';
      const head = document.createElement('div');
      head.className = 'history-head';
      const dateSpan = document.createElement('span');
      dateSpan.textContent = formatReadableDate(key);
      const count = PRAYERS.filter((p) => item.prayers?.[p.id]).length;
      const m = MOODS.find((x) => x.id === item.mood);
      const right = document.createElement('span');
      right.className = 'muted small';
      right.textContent = `${m ? `${m.icon} ${m.label} · ` : ''}${count}/5 Salah`;
      head.append(dateSpan, right);
      row.appendChild(head);

      const parts = [];
      if (item.niyyah) parts.push(`Niyyah: ${item.niyyah}`);
      const grats = (item.gratitude || []).filter(Boolean);
      if (grats.length) parts.push(`Shukr: ${grats.join(' · ')}`);
      if (item.note) parts.push(`Note: ${item.note}`);
      if (parts.length) {
        const det = document.createElement('p');
        det.className = 'history-detail';
        det.textContent = parts.join(' — ');
        row.appendChild(det);
      }
      hist.appendChild(row);
    }
  }
}

function renderPriorities(log) {
  const list = $('priority-list');
  list.replaceChildren();
  for (const item of log.priorities || []) {
    const li = document.createElement('li');
    li.className = `priority-item${item.done ? ' is-done' : ''}`;
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = Boolean(item.done);
    cb.setAttribute('aria-label', `Mark "${item.text}" done`);
    cb.addEventListener('change', () => {
      item.done = cb.checked;
      log.updatedAt = new Date().toISOString();
      persist();
      renderPriorities(log);
    });
    const span = document.createElement('span');
    span.textContent = item.text;
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'msg-action-btn';
    del.textContent = 'Remove';
    del.addEventListener('click', () => {
      log.priorities = log.priorities.filter((p) => p.id !== item.id);
      log.updatedAt = new Date().toISOString();
      persist();
      renderPriorities(log);
    });
    li.append(cb, span, del);
    list.appendChild(li);
  }
}

function renderTasbih() {
  const select = $('dhikr-select');
  if (!select.options.length) {
    for (const preset of DHIKR_PRESETS) {
      const opt = document.createElement('option');
      opt.value = preset.id;
      opt.textContent = `${preset.label} (${preset.target})`;
      select.appendChild(opt);
    }
  }
  const preset = DHIKR_PRESETS.find((p) => p.id === state.tasbih.presetId) || DHIKR_PRESETS[0];
  select.value = preset.id;
  state.tasbih.target = preset.target;

  $('tasbih-arabic').textContent = preset.arabic;
  $('tasbih-meaning').textContent = preset.meaning;
  $('tasbih-count').textContent = String(state.tasbih.count || 0);
  $('tasbih-target').textContent = `/ ${preset.target}`;
  $('tasbih-lifetime').textContent = String(state.tasbih.lifetime || 0);

  const ratio = Math.min(1, (state.tasbih.count || 0) / preset.target);
  const offset = TASBIH_CIRCUMFERENCE * (1 - ratio);
  $('tasbih-ring-progress').style.strokeDashoffset = String(offset);

  const soundOn = Boolean(state.settings.tasbihSound);
  const sBtn = $('tasbih-sound-btn');
  sBtn.setAttribute('aria-pressed', String(soundOn));
  sBtn.textContent = soundOn ? 'Chime On' : 'Muted';
}

// --- Memories View ---
function renderMemoriesView() {
  const stats = $('learning-stats');
  stats.replaceChildren();
  const daysLogged = Object.values(state.dailyLogs).filter(
    (d) => d && (d.mood || d.niyyah || d.note || Object.values(d.prayers || {}).some(Boolean))
  ).length;
  const statItems = [
    { val: state.memories.length, label: 'Memories Learned' },
    { val: state.memories.filter((m) => m.pinned).length, label: 'Pinned Favorites' },
    { val: daysLogged, label: 'Days Checked In' },
    { val: state.messages.filter((m) => m.role === 'user').length, label: 'Messages Shared' }
  ];
  for (const s of statItems) {
    const card = document.createElement('div');
    card.className = 'stat-card';
    const strong = document.createElement('strong');
    strong.textContent = String(s.val);
    const span = document.createElement('span');
    span.textContent = s.label;
    card.append(strong, span);
    stats.appendChild(card);
  }

  const filterRow = $('memory-filters');
  filterRow.replaceChildren();
  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = `filter-pill${activeMemoryFilter === 'all' ? ' is-active' : ''}`;
  allBtn.textContent = `All (${state.memories.length})`;
  allBtn.addEventListener('click', () => {
    activeMemoryFilter = 'all';
    renderMemoriesView();
  });
  filterRow.appendChild(allBtn);

  for (const cat of MEMORY_CATEGORIES) {
    const count = state.memories.filter((m) => m.category === cat.id).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-pill${activeMemoryFilter === cat.id ? ' is-active' : ''}`;
    btn.textContent = `${cat.icon} ${cat.label} (${count})`;
    btn.addEventListener('click', () => {
      activeMemoryFilter = cat.id;
      renderMemoriesView();
    });
    filterRow.appendChild(btn);
  }

  const query = ($('memory-search').value || '').trim().toLowerCase();
  const filtered = [...state.memories]
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.createdAt || '').localeCompare(a.createdAt || ''))
    .filter((m) => activeMemoryFilter === 'all' || m.category === activeMemoryFilter)
    .filter((m) => !query || m.text.toLowerCase().includes(query));

  const grid = $('memory-grid');
  grid.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = query
      ? 'No memories match that search yet.'
      : 'Nothing saved here yet — chat naturally or tap "+ Add Memory" to teach your buddy!';
    grid.appendChild(empty);
    return;
  }

  for (const mem of filtered) {
    const cat = MEMORY_CATEGORIES.find((c) => c.id === mem.category) || MEMORY_CATEGORIES[5];
    const card = document.createElement('article');
    card.className = `memory-card${mem.pinned ? ' is-pinned' : ''}`;

    const top = document.createElement('div');
    top.className = 'memory-card-top';
    const badge = document.createElement('span');
    badge.className = mem.pinned ? 'badge-gold' : 'badge-soft';
    badge.textContent = `${cat.icon} ${cat.label}`;

    const pinBtn = document.createElement('button');
    pinBtn.type = 'button';
    pinBtn.className = 'msg-action-btn';
    pinBtn.textContent = mem.pinned ? 'Unpin' : 'Pin';
    pinBtn.addEventListener('click', () => {
      mem.pinned = !mem.pinned;
      persist();
      renderMemoriesView();
    });
    top.append(badge, pinBtn);

    const text = document.createElement('p');
    text.className = 'memory-text';
    text.textContent = mem.text;

    const foot = document.createElement('div');
    foot.className = 'memory-footer';
    const src = document.createElement('span');
    src.textContent = mem.source === 'chat' ? 'Learned from chat' : mem.source === 'setup' ? 'Starter note' : 'Added by you';

    const actions = document.createElement('div');
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'msg-action-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openMemoryDialog(mem));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'msg-action-btn danger-text';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => {
      const removed = mem;
      state.memories = state.memories.filter((m) => m.id !== mem.id);
      persist();
      renderMemoriesView();
      showToast('Memory removed.', 'Undo', () => {
        state.memories.unshift(removed);
        persist();
        renderMemoriesView();
      });
    });

    actions.append(editBtn, delBtn);
    foot.append(src, actions);
    card.append(top, text, foot);
    grid.appendChild(card);
  }
}

// --- Settings View ---
function renderVibeRadios(container, groupName, selectedId, onChange) {
  container.replaceChildren();
  for (const vibe of Object.values(VIBES)) {
    const label = document.createElement('label');
    label.className = 'vibe-card';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = groupName;
    input.value = vibe.id;
    input.checked = vibe.id === selectedId;
    input.addEventListener('change', () => {
      if (input.checked) onChange(vibe.id);
    });
    const strong = document.createElement('strong');
    strong.textContent = vibe.label;
    const span = document.createElement('span');
    span.textContent = vibe.short;
    label.append(input, strong, span);
    container.appendChild(label);
  }
}

function populateVoiceSelect() {
  const select = $('setting-voice-select');
  select.replaceChildren();
  if (!isSpeechSynthesisSupported()) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = 'Browser voices unavailable here';
    select.appendChild(opt);
    return;
  }

  const voices = getSortedVoices();
  const autoOpt = document.createElement('option');
  autoOpt.value = '';
  autoOpt.textContent = voices.length ? 'Best available English voice (Auto)' : 'Loading browser voices...';
  select.appendChild(autoOpt);

  for (const voice of voices) {
    const opt = document.createElement('option');
    opt.value = voice.voiceURI;
    opt.textContent = `${voice.name} (${voice.lang})`;
    select.appendChild(opt);
  }
  select.value = state.settings.voiceURI || '';
}

function updateThemeLabels() {
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  $('theme-system-label').textContent = `System (${systemDark ? 'dark' : 'light'})`;
  const current = getStoredTheme();
  document.querySelectorAll('input[name="theme-mode"]').forEach((r) => {
    r.checked = r.value === current;
  });
}

function renderSettingsView() {
  $('setting-bot-name').value = state.profile.companionName || '';
  $('setting-full-name').value = state.profile.userFullName || '';
  $('setting-nickname').value = state.profile.userNickname || '';
  $('setting-about-me').value = state.profile.aboutMe || '';
  $('setting-hijri-offset').value = String(state.profile.hijriOffset || 0);

  const nameChips = $('settings-name-chips');
  nameChips.replaceChildren();
  for (const preset of NAME_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `name-chip${state.profile.companionName === preset.name ? ' is-active' : ''}`;
    btn.textContent = preset.name;
    btn.addEventListener('click', () => {
      state.profile.companionName = preset.name;
      $('setting-bot-name').value = preset.name;
      persist();
      updateBrandAndHeader();
      renderSettingsView();
    });
    nameChips.appendChild(btn);
  }

  renderVibeRadios($('settings-vibe-options'), 'settings-vibe', state.profile.vibe, (vibeId) => {
    state.profile.vibe = vibeId;
    persist();
    showToast(`Switched to ${VIBES[vibeId].label} vibe!`);
  });

  // Gemini
  $('setting-gemini-key').value = state.settings.geminiApiKey || '';
  const modelSel = $('setting-gemini-model');
  if (!modelSel.options.length) {
    for (const m of GEMINI_MODELS) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label;
      modelSel.appendChild(opt);
    }
  }
  modelSel.value = state.settings.geminiModel || 'gemini-2.5-flash';
  $('custom-model-wrap').hidden = modelSel.value !== 'custom';
  $('setting-custom-model').value = state.settings.customModelId || '';

  // Voice
  populateVoiceSelect();
  $('setting-voice-rate').value = String(state.settings.voiceRate || 1);
  $('voice-rate-val').textContent = Number(state.settings.voiceRate || 1).toFixed(2);
  $('setting-voice-pitch').value = String(state.settings.voicePitch || 1.03);
  $('voice-pitch-val').textContent = Number(state.settings.voicePitch || 1.03).toFixed(2);
  $('setting-auto-speak').checked = Boolean(state.settings.autoSpeak);
  refreshGreetingUI();

  // Theme
  updateThemeLabels();
}

async function refreshGreetingUI() {
  try {
    greetingRecord = await loadGreetingClip();
  } catch {
    greetingRecord = null;
  }
  const hasClip = Boolean(greetingRecord?.blob);
  $('play-greeting-btn').hidden = !hasClip;
  $('delete-greeting-btn').hidden = !hasClip;
  $('open-greeting-btn').hidden = !hasClip;
  $('greeting-status').textContent = hasClip ? `Saved locally: ${greetingRecord.label || 'Voice greeting'}` : '';
}

// --- Dialogs ---
function openOnboardingDialog() {
  const dialog = $('onboarding-dialog');
  let pickedName = state.profile.companionName || 'Noor';
  let pickedVibe = state.profile.vibe || 'playful';

  const grid = $('onboarding-name-grid');
  const customInput = $('onboarding-custom-name');
  const renderGrid = () => {
    grid.replaceChildren();
    for (const preset of NAME_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `preset-name-btn${pickedName === preset.name ? ' is-selected' : ''}`;
      const strong = document.createElement('strong');
      strong.textContent = `${preset.glyph} ${preset.name}`;
      const span = document.createElement('span');
      span.textContent = preset.meaning;
      btn.append(strong, span);
      btn.addEventListener('click', () => {
        pickedName = preset.name;
        customInput.value = '';
        renderGrid();
      });
      grid.appendChild(btn);
    }
  };
  renderGrid();
  customInput.value = NAME_PRESETS.some((p) => p.name === pickedName) ? '' : pickedName;
  customInput.oninput = () => {
    if (customInput.value.trim()) {
      pickedName = customInput.value.trim();
      grid.querySelectorAll('.preset-name-btn').forEach((b) => b.classList.remove('is-selected'));
    }
  };

  $('onboarding-nickname').value = state.profile.userNickname || 'Ammu';
  renderVibeRadios($('onboarding-vibe-options'), 'onboarding-vibe', pickedVibe, (v) => {
    pickedVibe = v;
  });

  dialog.dataset.pickedName = pickedName;
  dialog.dataset.pickedVibe = pickedVibe;
  dialog._getSelection = () => ({
    name: customInput.value.trim() || pickedName || 'Noor',
    nickname: $('onboarding-nickname').value.trim() || 'Ammu',
    vibe: pickedVibe
  });

  dialog.showModal();
}

function openMemoryDialog(existing = null) {
  const catSel = $('memory-category-input');
  if (!catSel.options.length) {
    for (const cat of MEMORY_CATEGORIES) {
      const opt = document.createElement('option');
      opt.value = cat.id;
      opt.textContent = `${cat.icon} ${cat.label}`;
      catSel.appendChild(opt);
    }
  }
  const isExisting = Boolean(existing && existing.id);
  $('memory-dialog-title').textContent = isExisting ? 'Edit Memory' : 'Add Memory';
  $('memory-edit-id').value = isExisting ? existing.id : '';
  $('memory-text-input').value = existing?.text || '';
  catSel.value = existing?.category || 'notes';
  $('memory-pin-input').checked = Boolean(existing?.pinned);
  $('memory-dialog').showModal();
}

function openConfirmDialog({ title, message, okLabel = 'Confirm', onConfirm }) {
  $('confirm-dialog-title').textContent = title;
  $('confirm-dialog-message').textContent = message;
  $('confirm-dialog-ok').textContent = okLabel;
  pendingConfirmAction = onConfirm;
  $('confirm-dialog').showModal();
}

// Fallback light-dismiss for browsers without <dialog closedby="any"> (per Modern Web Guidance).
function installDialogLightDismissFallback() {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const isOutside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, dialog)) dialog.close();
    });
  }
}

// --- Event Wiring ---
function bindEvents() {
  // Navigation
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  $('mode-badge-btn').addEventListener('click', () => {
    switchView('settings');
    setTimeout(() => $('setting-gemini-key')?.focus(), 80);
  });

  $('auto-speak-toggle').addEventListener('click', () => {
    state.settings.autoSpeak = !state.settings.autoSpeak;
    if (!state.settings.autoSpeak) stopSpeaking(() => renderChatMessages());
    persist();
    updateAutoSpeakUI();
    showToast(state.settings.autoSpeak ? 'Replies will be read aloud.' : 'Auto-voice turned off.');
  });

  // Chat composer
  const chatInput = $('chat-input');
  chatInput.addEventListener('input', () => autoResizeTextarea(chatInput));
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      submitChatMessage();
    }
  });
  $('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    submitChatMessage();
  });

  // Voice Input (Mic)
  const micBtn = $('mic-btn');
  if (!isSpeechRecognitionSupported()) {
    micBtn.title = 'Voice input unavailable in this browser';
  }
  micBtn.addEventListener('click', () => {
    if (!isSpeechRecognitionSupported()) {
      showToast('Voice input needs Chrome, Edge, or a browser with SpeechRecognition.');
      return;
    }
    if (isListening && recognizer) {
      recognizer.stop();
      return;
    }
    recognizer = createRecognizer({
      onStateChange: (listening) => {
        isListening = listening;
        micBtn.classList.toggle('is-listening', listening);
        micBtn.setAttribute('aria-pressed', String(listening));
        $('composer-hint').textContent = listening
          ? 'Listening... speak warmly and pause when done.'
          : 'Press Enter to send · Shift+Enter for a new line · Browser voice stays private on your device.';
      },
      onResult: (transcript) => {
        chatInput.value = transcript;
        autoResizeTextarea(chatInput);
      },
      onError: (msg) => showToast(msg)
    });
    try {
      recognizer.start();
    } catch {
      showToast('Could not start microphone right now.');
    }
  });

  // Today view inputs
  $('niyyah-input').addEventListener('input', (e) => {
    const log = getDayLog(state, getLocalDateKey());
    log.niyyah = e.target.value;
    log.updatedAt = new Date().toISOString();
    persist();
  });

  const addPriority = () => {
    const input = $('priority-input');
    const txt = input.value.trim();
    if (!txt) return;
    const log = getDayLog(state, getLocalDateKey());
    log.priorities.push({ id: uid('prio'), text: txt.slice(0, 140), done: false });
    log.updatedAt = new Date().toISOString();
    input.value = '';
    persist();
    renderPriorities(log);
  };
  $('add-priority-btn').addEventListener('click', addPriority);
  $('priority-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addPriority();
    }
  });

  ['shukr-1', 'shukr-2', 'shukr-3'].forEach((id, idx) => {
    $(id).addEventListener('input', (e) => {
      const log = getDayLog(state, getLocalDateKey());
      log.gratitude[idx] = e.target.value;
      log.updatedAt = new Date().toISOString();
      persist();
    });
  });

  $('day-note-input').addEventListener('input', (e) => {
    const log = getDayLog(state, getLocalDateKey());
    log.note = e.target.value;
    log.updatedAt = new Date().toISOString();
    persist();
  });

  // Tasbih
  $('dhikr-select').addEventListener('change', (e) => {
    const preset = DHIKR_PRESETS.find((p) => p.id === e.target.value) || DHIKR_PRESETS[0];
    state.tasbih.presetId = preset.id;
    state.tasbih.target = preset.target;
    state.tasbih.count = 0;
    persist();
    renderTasbih();
  });

  $('tasbih-tap-btn').addEventListener('click', () => {
    const preset = DHIKR_PRESETS.find((p) => p.id === state.tasbih.presetId) || DHIKR_PRESETS[0];
    state.tasbih.count = (state.tasbih.count || 0) + 1;
    state.tasbih.lifetime = (state.tasbih.lifetime || 0) + 1;
    const hitTarget = state.tasbih.count === preset.target;
    if (state.settings.tasbihSound) playGentleChime(hitTarget);
    if (hitTarget) {
      showToast(`MashaAllah! Completed ${preset.target} × ${preset.label}!`);
    }
    persist();
    renderTasbih();
  });

  $('tasbih-reset-btn').addEventListener('click', () => {
    state.tasbih.count = 0;
    persist();
    renderTasbih();
  });

  $('tasbih-sound-btn').addEventListener('click', () => {
    state.settings.tasbihSound = !state.settings.tasbihSound;
    persist();
    renderTasbih();
  });

  // Memories
  $('add-memory-btn').addEventListener('click', () => openMemoryDialog());
  $('memory-search').addEventListener('input', () => renderMemoriesView());

  // Settings — identity
  $('setting-bot-name').addEventListener('input', (e) => {
    state.profile.companionName = e.target.value.trim() || 'Noor';
    persist();
    updateBrandAndHeader();
  });
  $('setting-full-name').addEventListener('input', (e) => {
    state.profile.userFullName = e.target.value.trim() || 'Sumaiya';
    persist();
  });
  $('setting-nickname').addEventListener('input', (e) => {
    state.profile.userNickname = e.target.value.trim() || 'Ammu';
    persist();
    updateBrandAndHeader();
  });
  $('setting-about-me').addEventListener('input', (e) => {
    state.profile.aboutMe = e.target.value;
    persist();
  });
  $('setting-hijri-offset').addEventListener('change', (e) => {
    state.profile.hijriOffset = Number(e.target.value) || 0;
    persist();
    updateBrandAndHeader();
  });

  $('rerun-onboarding-btn').addEventListener('click', openOnboardingDialog);

  // Settings — Gemini key
  $('toggle-key-vis-btn').addEventListener('click', () => {
    const inp = $('setting-gemini-key');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    $('toggle-key-vis-btn').textContent = show ? 'Hide' : 'Show';
  });

  $('setting-gemini-model').addEventListener('change', (e) => {
    state.settings.geminiModel = e.target.value;
    $('custom-model-wrap').hidden = e.target.value !== 'custom';
    persist();
    updateBrandAndHeader();
  });

  $('setting-custom-model').addEventListener('input', (e) => {
    state.settings.customModelId = e.target.value.trim();
    persist();
    updateBrandAndHeader();
  });

  $('save-test-key-btn').addEventListener('click', async () => {
    const key = $('setting-gemini-key').value.trim();
    const fb = $('gemini-test-feedback');
    fb.className = 'status-feedback';
    if (!key) {
      fb.textContent = 'Paste a Gemini API key first (never commit it to GitHub).';
      fb.classList.add('is-error');
      return;
    }
    state.settings.geminiApiKey = key;
    persist();
    updateBrandAndHeader();
    fb.textContent = 'Testing connection to Gemini...';
    try {
      const res = await testGeminiConnection(key, state.settings);
      fb.textContent = `Connected (${res.model}) — "${res.reply}"`;
      showToast('Gemini AI connected! Ready to chat.');
    } catch (err) {
      fb.textContent = err?.message || 'Connection failed.';
      fb.classList.add('is-error');
    }
  });

  $('remove-key-btn').addEventListener('click', () => {
    state.settings.geminiApiKey = '';
    $('setting-gemini-key').value = '';
    $('gemini-test-feedback').textContent = 'Key removed from this browser. Back in Cozy Offline Mode.';
    $('gemini-test-feedback').className = 'status-feedback';
    persist();
    updateBrandAndHeader();
  });

  // Settings — Voice
  $('setting-voice-select').addEventListener('change', (e) => {
    state.settings.voiceURI = e.target.value;
    persist();
  });
  $('setting-voice-rate').addEventListener('input', (e) => {
    state.settings.voiceRate = Number(e.target.value);
    $('voice-rate-val').textContent = state.settings.voiceRate.toFixed(2);
    persist();
  });
  $('setting-voice-pitch').addEventListener('input', (e) => {
    state.settings.voicePitch = Number(e.target.value);
    $('voice-pitch-val').textContent = state.settings.voicePitch.toFixed(2);
    persist();
  });
  $('setting-auto-speak').addEventListener('change', (e) => {
    state.settings.autoSpeak = e.target.checked;
    persist();
    updateAutoSpeakUI();
  });
  $('test-voice-btn').addEventListener('click', () => {
    speakText(
      `Assalamu Alaikum ${state.profile.userNickname || 'Ammu'}! I'm ${state.profile.companionName || 'Noor'}. Hope your day is filled with barakah and big smiles.`,
      {
        id: 'voice-test',
        voiceURI: state.settings.voiceURI,
        rate: state.settings.voiceRate,
        pitch: state.settings.voicePitch,
        onStateChange: (_, errMsg) => {
          if (errMsg) showToast(errMsg);
        }
      }
    );
  });
  $('stop-voice-btn').addEventListener('click', () => stopSpeaking(() => renderChatMessages()));

  // Greeting clip record / upload / play / delete
  const recBtn = $('record-greeting-btn');
  recBtn.addEventListener('click', async () => {
    if (activeRecorder) {
      activeRecorder.stop();
      return;
    }
    if (!isMediaRecorderSupported()) {
      showToast('Recording is not supported here — try uploading an audio file instead.');
      return;
    }
    try {
      recBtn.textContent = 'Stop Recording';
      $('greeting-status').textContent = 'Recording (up to 20s)... speak your warm salaam!';
      activeRecorder = await recordVoiceClip(20000);
      const blob = await activeRecorder.done;
      activeRecorder = null;
      recBtn.textContent = 'Record Clip';
      if (blob.size > 0) {
        await saveGreetingClip(blob, 'Recorded voice greeting');
        await refreshGreetingUI();
        showToast('Personal voice greeting saved locally!');
      }
    } catch (err) {
      activeRecorder = null;
      recBtn.textContent = 'Record Clip';
      $('greeting-status').textContent = err?.message || 'Could not record audio.';
    }
  });

  $('upload-greeting-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Please pick an audio clip under 5 MB.');
      return;
    }
    try {
      await saveGreetingClip(file, file.name);
      await refreshGreetingUI();
      showToast('Personal voice greeting uploaded locally!');
    } catch {
      showToast('Could not save that audio file in this browser.');
    }
  });

  const playGreeting = () => {
    if (!greetingRecord?.blob) return;
    stopSpeaking();
    stopGreetingAudio();
    playGreetingBlob(greetingRecord.blob).catch(() => showToast('Tap again to play audio.'));
  };
  $('play-greeting-btn').addEventListener('click', playGreeting);
  $('open-greeting-btn').addEventListener('click', playGreeting);

  $('delete-greeting-btn').addEventListener('click', async () => {
    stopGreetingAudio();
    await deleteGreetingClip();
    await refreshGreetingUI();
    showToast('Greeting clip removed.');
  });

  // Theme tri-state selector
  document.querySelectorAll('input[name="theme-mode"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (radio.checked) applyTheme(radio.value);
    });
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateThemeLabels);
  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') {
      const val = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark';
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) meta.content = val;
      updateThemeLabels();
    }
  });

  // Export / Import / Reset
  $('export-data-btn').addEventListener('click', () => {
    const safe = buildSafeExport(state);
    const blob = new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ammu-companion-backup-${getLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup downloaded (API key excluded for safety).');
  });

  $('import-data-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      state = parseImportedState(text, state);
      persist();
      updateBrandAndHeader();
      renderChatMessages();
      renderSettingsView();
      showToast('Backup restored! Welcome back.');
    } catch (err) {
      showToast(err?.message || 'Could not read that backup file.');
    }
  });

  $('clear-chat-btn').addEventListener('click', () => {
    openConfirmDialog({
      title: 'Clear chat history?',
      message: 'Your memories and daily Salah/dhikr logs will stay safe. Only messages are cleared.',
      okLabel: 'Clear chat',
      onConfirm: () => {
        state.messages = [createWelcomeMessage(state.profile)];
        persist();
        renderChatMessages();
        showToast('Fresh chat started — Bismillah!');
      }
    });
  });

  $('reset-all-btn').addEventListener('click', () => {
    openConfirmDialog({
      title: 'Reset everything?',
      message: 'This deletes all local memories, chats, daily logs, and your saved API key from this browser.',
      okLabel: 'Reset all',
      onConfirm: async () => {
        localStorage.removeItem('ammu-companion-state-v1');
        try { await deleteGreetingClip(); } catch {}
        state = loadState();
        persist();
        updateBrandAndHeader();
        renderChatMessages();
        renderSettingsView();
        await refreshGreetingUI();
        showToast('Everything reset to fresh defaults.');
      }
    });
  });

  // Dialog close handlers (always reset returnValue per Modern Web Guidance!)
  const onboardingDialog = $('onboarding-dialog');
  onboardingDialog.addEventListener('close', () => {
    const action = onboardingDialog.returnValue;
    onboardingDialog.returnValue = '';
    const sel = onboardingDialog._getSelection?.();
    if (action === 'save' && sel) {
      state.profile.companionName = sel.name;
      state.profile.userNickname = sel.nickname;
      state.profile.vibe = sel.vibe;
      // Update initial welcome message if it's still the only message
      if (state.messages.length === 1 && state.messages[0].id.startsWith('welcome-')) {
        state.messages[0] = createWelcomeMessage(state.profile);
      }
    }
    state.profile.onboarded = true;
    persist();
    updateBrandAndHeader();
    renderChatMessages();
    if (activeView === 'settings') renderSettingsView();
    if (action === 'save') {
      showToast(`Assalamu Alaikum ${state.profile.userNickname}! Say hi to ${state.profile.companionName}.`);
    }
  });

  const memoryDialog = $('memory-dialog');
  memoryDialog.addEventListener('close', () => {
    const action = memoryDialog.returnValue;
    memoryDialog.returnValue = '';
    if (action !== 'save') return;

    const editId = $('memory-edit-id').value;
    const text = $('memory-text-input').value.trim();
    const category = $('memory-category-input').value;
    const pinned = $('memory-pin-input').checked;
    if (!text) return;

    if (editId) {
      const target = state.memories.find((m) => m.id === editId);
      if (target) {
        target.text = text;
        target.category = category;
        target.pinned = pinned;
        persist();
        showToast('Memory updated!');
      }
    } else {
      const added = addMemory(text, category, 'manual', pinned);
      showToast(added ? 'Memory saved!' : 'That memory is already saved.');
    }
    if (activeView === 'memories') renderMemoriesView();
  });

  const confirmDialog = $('confirm-dialog');
  confirmDialog.addEventListener('close', () => {
    const action = confirmDialog.returnValue;
    confirmDialog.returnValue = '';
    const fn = pendingConfirmAction;
    pendingConfirmAction = null;
    if (action === 'confirm' && typeof fn === 'function') {
      fn();
    }
  });
}

// --- Boot ---
function init() {
  installDialogLightDismissFallback();
  bindEvents();
  updateBrandAndHeader();
  updateSidebarStats();
  renderStarterChips();
  renderChatMessages();
  refreshGreetingUI();

  if (isSpeechSynthesisSupported()) {
    onVoicesChanged(() => {
      if (activeView === 'settings') populateVoiceSelect();
    });
  }

  // Register offline app-shell service worker when served over http(s)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  }

  if (!state.profile.onboarded) {
    openOnboardingDialog();
  }
}

init();
