// Direct browser-to-Gemini API integration.
// The API key lives ONLY in the user's localStorage and is sent via header (never URL or repo).

import { MOODS, PRAYERS, VIBES, formatReadableDate, getRecentDateKeys } from './data.js';

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: {
      type: 'STRING',
      description: 'Warm, conversational response tailored to the user.'
    },
    new_memories: {
      type: 'ARRAY',
      description: 'Up to 3 concise, lasting personal facts/preferences/routines/goals/people learned from the latest user message. Empty array if nothing durable was shared.',
      items: {
        type: 'OBJECT',
        properties: {
          text: { type: 'STRING' },
          category: {
            type: 'STRING',
            enum: ['favorites', 'routines', 'goals', 'faith', 'people', 'notes']
          }
        },
        required: ['text', 'category']
      }
    },
    suggested_mood: {
      type: 'STRING',
      enum: ['none', 'grateful', 'joyful', 'peaceful', 'tired', 'stressed', 'reflective']
    }
  },
  required: ['reply', 'new_memories', 'suggested_mood']
};

export function resolveModelId(settings) {
  if (settings.geminiModel === 'custom' && settings.customModelId?.trim()) {
    return settings.customModelId.trim();
  }
  return settings.geminiModel || 'gemini-2.5-flash';
}

function buildSystemInstruction(state) {
  const { profile, memories, dailyLogs, tasbih } = state;
  const vibe = VIBES[profile.vibe] || VIBES.playful;
  const pinned = memories.filter((m) => m.pinned);
  const recent = memories.filter((m) => !m.pinned).slice(0, 20);
  const orderedMemories = [...pinned, ...recent].slice(0, 30);

  const memoryBlock = orderedMemories.length
    ? orderedMemories.map((m) => `- [${m.category}${m.pinned ? ', pinned' : ''}] ${m.text}`).join('\n')
    : '- (No memories saved yet. Pay gentle attention and learn about her over time!)';

  const recentKeys = getRecentDateKeys(7);
  const dayLines = [];
  for (const key of recentKeys) {
    const log = dailyLogs[key];
    if (!log) continue;
    const prayed = PRAYERS.filter((p) => log.prayers?.[p.id]).map((p) => p.label);
    const parts = [];
    if (log.mood) {
      const m = MOODS.find((x) => x.id === log.mood);
      parts.push(`mood=${m ? m.label : log.mood}`);
    }
    if (log.niyyah) parts.push(`niyyah="${log.niyyah}"`);
    if (prayed.length) parts.push(`prayers=${prayed.join('/')}`);
    const grat = (log.gratitude || []).filter(Boolean);
    if (grat.length) parts.push(`shukr="${grat.join('; ')}"`);
    if (log.note) parts.push(`note="${log.note}"`);
    if (parts.length) {
      dayLines.push(`- ${formatReadableDate(key)}: ${parts.join(', ')}`);
    }
  }

  const rhythmBlock = dayLines.length
    ? dayLines.join('\n')
    : '- (No daily check-ins recorded yet.)';

  return [
    `You are "${profile.companionName || 'Noor'}", a personal browser companion created specially for ${profile.userFullName || 'Sumaiya'} (who goes by "${profile.userNickname || 'Ammu'}").`,
    vibe.prompt,
    `She is a practicing religious Muslim who enjoys playful, warm, respectful conversation. Keep responses concise, cozy, easy to read aloud (1-3 short paragraphs or crisp bullets), and never robotic.`,
    `Never invent or fabricate Quran verse numbers, Hadith citations, or Islamic fatwas. When asked for strict religious rulings (fiqh), kindly suggest consulting a trusted scholar.`,
    profile.aboutMe ? `Extra note about her: ${profile.aboutMe}` : '',
    `Things you remember about ${profile.userNickname || 'Ammu'}:\n${memoryBlock}`,
    `Her recent daily rhythm (last 7 days):\n${rhythmBlock}`,
    `Lifetime tasbih taps logged: ${tasbih?.lifetime || 0}.`,
    `Memory rule: When her latest message reveals a durable personal detail (favorite drink/food, habit, routine, goal, family/friend detail, preference, pet peeve, or faith reflection), capture it concisely in third-person or neutral phrasing inside new_memories (e.g., "Loves iced cardamom chai in the evenings"). Skip transient chit-chat. Do NOT repeat facts already listed above.`
  ]
    .filter(Boolean)
    .join('\n\n');
}

function buildConversationContents(messages, latestUserText) {
  const recent = messages.slice(-16);
  const contents = recent
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.text)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }]
    }));

  // Ensure latest user message is present at the end
  const last = contents[contents.length - 1];
  if (!last || last.role !== 'user' || last.parts[0].text !== latestUserText) {
    contents.push({ role: 'user', parts: [{ text: latestUserText }] });
  }
  return contents;
}

async function callGenerateContent({ apiKey, model, payload }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    let msg = `Gemini returned HTTP ${res.status}.`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        msg = errJson.error.message;
      }
    } catch {
      // Keep status fallback message
    }
    if (res.status === 400 || res.status === 403) {
      const e = new Error(`API key or model error: ${msg}`);
      e.code = 'http-fatal';
      e.status = res.status;
      throw e;
    }
    if (res.status === 429) {
      const e = new Error('Gemini rate limit reached for now. Please wait a moment and try again.');
      e.code = 'http-fatal';
      e.status = res.status;
      throw e;
    }
    const e = new Error(msg);
    e.status = res.status;
    throw e;
  }

  return res.json();
}

export async function askGemini(userText, state) {
  const apiKey = state.settings.geminiApiKey?.trim();
  if (!apiKey) {
    throw new Error('Missing Gemini API key.');
  }
  const model = resolveModelId(state.settings);
  const systemText = buildSystemInstruction(state);
  const contents = buildConversationContents(state.messages, userText);

  // First try structured JSON output for clean automatic memory extraction.
  const structuredPayload = {
    systemInstruction: { parts: [{ text: systemText }] },
    contents,
    generationConfig: {
      temperature: 0.8,
      maxOutputTokens: 700,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA
    }
  };

  try {
    const data = await callGenerateContent({ apiKey, model, payload: structuredPayload });
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(text);
    const validCategories = new Set(['favorites', 'routines', 'goals', 'faith', 'people', 'notes']);
    const validMoods = new Set(['grateful', 'joyful', 'peaceful', 'tired', 'stressed', 'reflective']);

    const newMemories = Array.isArray(parsed.new_memories)
      ? parsed.new_memories
          .filter((item) => item && typeof item.text === 'string' && item.text.trim().length >= 3)
          .slice(0, 3)
          .map((item) => ({
            text: item.text.trim().slice(0, 200),
            category: validCategories.has(item.category) ? item.category : 'notes'
          }))
      : [];

    return {
      text: String(parsed.reply || '').trim() || 'Alhamdulillah, I got your message — could you say that one more time?',
      newMemories,
      suggestedMood: validMoods.has(parsed.suggested_mood) ? parsed.suggested_mood : null
    };
  } catch (err) {
    // Only fall back to plain text if the model/JSON schema failed (never retry auth or quota errors).
    if (err?.code === 'http-fatal' || err?.status === 404 || err?.status === 401 || err?.status === 403 || err?.status === 429) {
      throw err;
    }
    const plainPayload = {
      systemInstruction: { parts: [{ text: systemText }] },
      contents,
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 700
      }
    };
    const data = await callGenerateContent({ apiKey, model, payload: plainPayload });
    const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
    if (!reply) throw err;
    return { text: reply, newMemories: [], suggestedMood: null };
  }
}

export async function testGeminiConnection(apiKey, settings) {
  const cleanedKey = (apiKey || '').trim();
  if (!cleanedKey) throw new Error('Please paste your Gemini API key first.');
  const model = resolveModelId(settings);
  const data = await callGenerateContent({
    apiKey: cleanedKey,
    model,
    payload: {
      contents: [{ role: 'user', parts: [{ text: 'Reply with a warm 5-word greeting starting with Assalamu Alaikum.' }] }],
      generationConfig: { maxOutputTokens: 32, temperature: 0.5 }
    }
  });
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  return { model, reply: reply || 'Connected!' };
}
