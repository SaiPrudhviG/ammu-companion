// Browser-only voice output (SpeechSynthesis), voice input (SpeechRecognition),
// gentle tasbih chime (Web Audio), and optional personal voice greeting recorder/player.

let currentSpeakingId = null;
let speakQueue = [];
let activeUtterance = null;
let currentGreetingUrl = null;
let currentGreetingAudio = null;
let audioCtx = null;

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function isSpeechRecognitionSupported() {
  return typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
}

export function isMediaRecorderSupported() {
  return typeof window !== 'undefined' && 'MediaRecorder' in window && Boolean(navigator.mediaDevices?.getUserMedia);
}

function rankVoice(voice) {
  const name = (voice.name || '').toLowerCase();
  const lang = (voice.lang || '').toLowerCase();
  let score = 0;

  if (lang.startsWith('en-in')) score += 45;
  else if (lang.startsWith('en-gb')) score += 32;
  else if (lang.startsWith('en-us')) score += 30;
  else if (lang.startsWith('en')) score += 24;
  else if (lang.startsWith('ar')) score += 20;
  else if (lang.startsWith('ur') || lang.startsWith('hi')) score += 15;

  if (/natural|neural|online|premium|enhanced|samantha|aria|jenny|sonia|neerja|veena|rishi|heera|zira/.test(name)) {
    score += 22;
  }
  if (/google/.test(name)) score += 14;
  if (/female|woman|girl/.test(name)) score += 6;
  return score;
}

export function getSortedVoices() {
  if (!isSpeechSynthesisSupported()) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  return [...voices].sort((a, b) => rankVoice(b) - rankVoice(a) || a.name.localeCompare(b.name));
}

export function onVoicesChanged(callback) {
  if (!isSpeechSynthesisSupported()) return () => {};
  const handler = () => callback(getSortedVoices());
  window.speechSynthesis.addEventListener('voiceschanged', handler);
  return () => window.speechSynthesis.removeEventListener('voiceschanged', handler);
}

// Strip markdown tokens and emojis so browser voices sound warm and natural.
export function cleanTextForSpeech(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/#+\s+/g, '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[✦✧❀☽☾❋✺✿♥◷★☺✎]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoChunks(text, maxLen = 190) {
  if (text.length <= maxLen) return [text];
  const parts = text.match(/[^.!?;\n]+[.!?;\n]*/g) || [text];
  const chunks = [];
  let buf = '';

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if ((buf + ' ' + trimmed).trim().length <= maxLen) {
      buf = (buf + ' ' + trimmed).trim();
    } else {
      if (buf) chunks.push(buf);
      if (trimmed.length <= maxLen) {
        buf = trimmed;
      } else {
        for (let i = 0; i < trimmed.length; i += maxLen) {
          chunks.push(trimmed.slice(i, i + maxLen));
        }
        buf = '';
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function stopSpeaking(onStateChange) {
  speakQueue = [];
  activeUtterance = null;
  currentSpeakingId = null;
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
  if (onStateChange) onStateChange(null);
}

export function speakText(text, options = {}) {
  const {
    id = 'preview',
    voiceURI = '',
    rate = 1,
    pitch = 1.03,
    onStateChange
  } = options;

  if (!isSpeechSynthesisSupported()) {
    if (onStateChange) onStateChange(null, 'Voice playback is not supported in this browser.');
    return false;
  }

  stopSpeaking();
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return false;

  const voices = getSortedVoices();
  const selectedVoice =
    voices.find((v) => v.voiceURI === voiceURI) ||
    voices.find((v) => (v.lang || '').toLowerCase().startsWith('en')) ||
    voices[0] ||
    null;

  speakQueue = splitIntoChunks(cleaned);
  currentSpeakingId = id;
  if (onStateChange) onStateChange(id);

  const playNext = () => {
    if (currentSpeakingId !== id || speakQueue.length === 0) {
      currentSpeakingId = null;
      activeUtterance = null;
      if (onStateChange) onStateChange(null);
      return;
    }

    const chunk = speakQueue.shift();
    const utter = new SpeechSynthesisUtterance(chunk);
    if (selectedVoice) {
      utter.voice = selectedVoice;
      utter.lang = selectedVoice.lang;
    }
    utter.rate = Math.min(1.5, Math.max(0.7, Number(rate) || 1));
    utter.pitch = Math.min(1.4, Math.max(0.7, Number(pitch) || 1));

    utter.onend = () => {
      if (currentSpeakingId === id) playNext();
    };
    utter.onerror = () => {
      currentSpeakingId = null;
      activeUtterance = null;
      if (onStateChange) onStateChange(null);
    };

    activeUtterance = utter;
    window.speechSynthesis.speak(utter);
  };

  playNext();
  return true;
}

export function getSpeakingId() {
  return currentSpeakingId;
}

export function createRecognizer({ onResult, onStateChange, onError }) {
  if (!isSpeechRecognitionSupported()) return null;
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const rec = new SpeechRec();
  rec.lang = 'en-IN';
  rec.interimResults = true;
  rec.continuous = false;

  rec.onstart = () => onStateChange?.(true);
  rec.onend = () => onStateChange?.(false);
  rec.onerror = (event) => {
    onStateChange?.(false);
    const code = event?.error || 'unknown';
    if (code === 'not-allowed') {
      onError?.('Microphone permission was blocked. Enable it in browser settings to talk.');
    } else if (code !== 'aborted' && code !== 'no-speech') {
      onError?.('Could not hear clearly. Please try again.');
    }
  };
  rec.onresult = (event) => {
    let transcript = '';
    for (let i = 0; i < event.results.length; i += 1) {
      transcript += event.results[i][0].transcript;
    }
    const isFinal = Boolean(event.results[event.results.length - 1]?.isFinal);
    onResult?.(transcript.trim(), isFinal);
  };

  return rec;
}

// Gentle synthesized chime for tasbih tap / completion (zero external files).
export function playGentleChime(isComplete = false) {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isComplete ? 659.25 : 523.25, now);
    if (isComplete) {
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(isComplete ? 0.08 : 0.035, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isComplete ? 0.45 : 0.14));

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + (isComplete ? 0.48 : 0.16));
  } catch {
    // Audio feedback is optional; ignore autoplay restrictions silently.
  }
}

export function playGreetingBlob(blob, onEnded) {
  stopGreetingAudio();
  currentGreetingUrl = URL.createObjectURL(blob);
  const audio = new Audio(currentGreetingUrl);
  currentGreetingAudio = audio;
  audio.onended = () => {
    stopGreetingAudio();
    onEnded?.();
  };
  audio.onerror = () => {
    stopGreetingAudio();
    onEnded?.();
  };
  return audio.play();
}

export function stopGreetingAudio() {
  if (currentGreetingAudio) {
    currentGreetingAudio.pause();
    currentGreetingAudio.currentTime = 0;
    currentGreetingAudio = null;
  }
  if (currentGreetingUrl) {
    URL.revokeObjectURL(currentGreetingUrl);
    currentGreetingUrl = null;
  }
}

export async function recordVoiceClip(maxMs = 20000) {
  if (!isMediaRecorderSupported()) {
    throw new Error('Voice recording is not supported in this browser.');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || '';
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  let timer;
  const done = new Promise((resolve, reject) => {
    recorder.onstop = () => {
      clearTimeout(timer);
      stream.getTracks().forEach((track) => track.stop());
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      resolve(blob);
    };
    recorder.onerror = () => {
      clearTimeout(timer);
      stream.getTracks().forEach((track) => track.stop());
      reject(new Error('Recording failed. Please check microphone permissions.'));
    };
  });

  recorder.start();
  timer = setTimeout(() => {
    if (recorder.state === 'recording') recorder.stop();
  }, maxMs);

  return {
    stop: () => {
      if (recorder.state === 'recording') recorder.stop();
    },
    done
  };
}
