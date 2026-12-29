// Curated presets, verified short duas/verses, and offline playful replies for Ammu's Companion.

export const NAME_PRESETS = [
  { name: 'Noor', meaning: 'Light & warmth', vibe: 'Radiant & comforting', glyph: '✦' },
  { name: 'Bisma', meaning: 'Gentle smile', vibe: 'Playful & cheerful', glyph: '❀' },
  { name: 'Safa', meaning: 'Serenity & clarity', vibe: 'Calm & peaceful', glyph: '☽' },
  { name: 'Lulu', meaning: 'Pearl', vibe: 'Sweet & sparkly', glyph: '✧' },
  { name: 'Haya', meaning: 'Grace & kindness', vibe: 'Thoughtful & warm', glyph: '❋' },
  { name: 'Qamar', meaning: 'Moon', vibe: 'Cozy night buddy', glyph: '☾' },
  { name: 'Raya', meaning: 'Refreshing breeze', vibe: 'Bright & upbeat', glyph: '✺' },
  { name: 'Zara', meaning: 'Blossom', vibe: 'Lively & creative', glyph: '✿' }
];

export const VIBES = {
  playful: {
    id: 'playful',
    label: 'Playful Bestie',
    short: 'Witty, joyful & warm',
    description: 'Light teasing, cozy laughter, cheerful emojis, and heartfelt Islamic warmth.',
    prompt:
      'You are warm, playful, witty, and genuinely joyful, like a caring close Muslim friend who loves to make her laugh and brighten her day. Use light wholesome humor, affectionate encouragement, and natural Islamic expressions (Assalamu Alaikum, InshaAllah, MashaAllah, Alhamdulillah, SubhanAllah, Allahumma barik, Bismillah) without ever overdoing them or sounding scripted or preachy.'
  },
  calm: {
    id: 'calm',
    label: 'Calm Sister',
    short: 'Gentle, soothing & grounding',
    description: 'Soft, reassuring reminders, peaceful reflections, and zero-pressure kindness.',
    prompt:
      'You are gentle, peaceful, empathetic, and comforting, like a calm older sister. Offer soft reassurance, thoughtful breathing room, and warm faith-centered comfort (tawakkul, shukr, sabr, mercy of Allah) with kindness and zero guilt or lecturing.'
  },
  focused: {
    id: 'focused',
    label: 'Focused Coach',
    short: 'Practical, encouraging & clear',
    description: 'Breaks down tasks cleanly with barakah, playful pep talks, and gentle follow-through.',
    prompt:
      'You are organized, encouraging, lightly playful, and practical. Help her plan her day with barakah, break overwhelming tasks into tiny doable steps, celebrate small wins (MashaAllah!), and gently keep her grounded.'
  }
};

export const MEMORY_CATEGORIES = [
  { id: 'favorites', label: 'Favorites', icon: '♥' },
  { id: 'routines', label: 'Routines', icon: '◷' },
  { id: 'goals', label: 'Goals', icon: '★' },
  { id: 'faith', label: 'Faith & Duas', icon: '☽' },
  { id: 'people', label: 'People', icon: '☺' },
  { id: 'notes', label: 'Notes', icon: '✎' }
];

export const MOODS = [
  { id: 'grateful', label: 'Grateful', icon: '🤲' },
  { id: 'joyful', label: 'Joyful', icon: '😊' },
  { id: 'peaceful', label: 'Peaceful', icon: '🌙' },
  { id: 'tired', label: 'Tired', icon: '😴' },
  { id: 'stressed', label: 'Stressed', icon: '🌧️' },
  { id: 'reflective', label: 'Reflective', icon: '💭' }
];

export const PRAYERS = [
  { id: 'fajr', label: 'Fajr', arabic: 'الفجر' },
  { id: 'dhuhr', label: 'Dhuhr', arabic: 'الظهر' },
  { id: 'asr', label: 'Asr', arabic: 'العصر' },
  { id: 'maghrib', label: 'Maghrib', arabic: 'المغرب' },
  { id: 'isha', label: 'Isha', arabic: 'العشاء' }
];

export const DHIKR_PRESETS = [
  { id: 'subhanallah', label: 'SubhanAllah', arabic: 'سُبْحَانَ اللَّهِ', meaning: 'Glory be to Allah', target: 33 },
  { id: 'alhamdulillah', label: 'Alhamdulillah', arabic: 'الْحَمْدُ لِلَّهِ', meaning: 'All praise is due to Allah', target: 33 },
  { id: 'allahuakbar', label: 'Allahu Akbar', arabic: 'اللَّهُ أَكْبَرُ', meaning: 'Allah is the Greatest', target: 34 },
  { id: 'astaghfirullah', label: 'Astaghfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ', meaning: 'I seek forgiveness from Allah', target: 100 },
  { id: 'lailahaillallah', label: 'La ilaha illallah', arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ', meaning: 'There is no deity worthy of worship except Allah', target: 33 },
  { id: 'salawat', label: 'Salawat', arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', meaning: 'O Allah, send peace & blessings upon Muhammad', target: 10 }
];

// Verified short Quranic verses and classic everyday invocations.
export const DAILY_DUAS = [
  {
    arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    transliteration: "Inna ma'al 'usri yusra",
    translation: 'Indeed, with hardship comes ease.',
    source: 'Quran 94:6'
  },
  {
    arabic: 'رَّبِّ زِدْنِي عِلْمًا',
    transliteration: "Rabbi zidni 'ilma",
    translation: 'My Lord, increase me in knowledge.',
    source: 'Quran 20:114'
  },
  {
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    transliteration: "Hasbunallahu wa ni'mal wakeel",
    translation: 'Allah is sufficient for us, and He is the best Disposer of affairs.',
    source: 'Quran 3:173'
  },
  {
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    transliteration: "Ala bi-dhikrillahi tatma'innul quloob",
    translation: 'Verily, in the remembrance of Allah do hearts find rest.',
    source: 'Quran 13:28'
  },
  {
    arabic: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    transliteration: "La'in shakartum la'azeedannakum",
    translation: 'If you are grateful, I will surely increase you in favor.',
    source: 'Quran 14:7'
  },
  {
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar",
    translation: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
    source: 'Quran 2:201'
  },
  {
    arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    transliteration: 'Bismillahir-Rahmanir-Rahim',
    translation: 'In the name of Allah, the Most Gracious, the Most Merciful.',
    source: 'Opening phrase (Bismillah)'
  }
];

export const STARTER_PROMPTS = [
  'Plan my day with barakah',
  "Make me smile, I'm tired",
  'Quick dua for peace of mind',
  'What do you remember about me?',
  'Give me a fun Islamic quiz'
];

export const PLAYFUL_QUIZ = [
  {
    question: 'Which Surah is known as the opening chapter of the Quran and recited in every unit of Salah?',
    answer: 'Surah Al-Fatihah (Chapter 1) — "The Opening". MashaAllah, easy warm-up point for you!'
  },
  {
    question: 'How many pillars of Islam are there?',
    answer: 'Five: Shahadah, Salah, Zakah, Sawm, and Hajj.'
  },
  {
    question: 'Which month in the Islamic (Hijri) calendar is the month of fasting?',
    answer: 'Ramadan — the ninth month of the Hijri calendar.'
  },
  {
    question: 'Which phrase means "If Allah wills" when talking about future plans?',
    answer: 'InshaAllah (إِنْ شَاءَ اللَّهُ).'
  },
  {
    question: 'Which Surah contains the comforting words "Inna ma\'al \'usri yusra" (Indeed, with hardship comes ease)?',
    answer: 'Surah Ash-Sharh (Chapter 94, verses 5–6).'
  }
];

export const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended)' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (Fastest)' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  { id: 'custom', label: 'Custom model ID...' }
];

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRecentDateKeys(count = 7) {
  const keys = [];
  const base = new Date();
  for (let i = count - 1; i >= 0; i -= 1) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    keys.push(getLocalDateKey(dt));
  }
  return keys;
}

export function formatReadableDate(dateKey) {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(dt);
}

export function formatShortWeekday(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(dt);
}

export function getGregorianDisplay(date = new Date()) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

export function getHijriDisplay(offsetDays = 0, date = new Date()) {
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + Number(offsetDays || 0));
  const normalize = (str) => String(str || '').replace(/\s+AH\b/gi, '').trim();

  // Prefer Temporal when natively available and Islamic Umm al-Qura calendar is supported
  try {
    if (typeof globalThis.Temporal !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      const supported = Intl.supportedValuesOf('calendar');
      const calId = supported.includes('islamic-umalqura')
        ? 'islamic-umalqura'
        : supported.includes('islamic-civil')
          ? 'islamic-civil'
          : supported.includes('islamic')
            ? 'islamic'
            : null;
      if (calId) {
        const plain = globalThis.Temporal.PlainDate.from({
          year: shifted.getFullYear(),
          month: shifted.getMonth() + 1,
          day: shifted.getDate()
        }).withCalendar(calId);
        return normalize(
          plain.toLocaleString(`en-u-ca-${calId}`, {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          })
        );
      }
    }
  } catch {
    // Fall through to Intl.DateTimeFormat
  }

  for (const cal of ['islamic-umalqura', 'islamic-civil', 'islamic']) {
    try {
      const formatted = new Intl.DateTimeFormat(`en-u-ca-${cal}`, {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(shifted);
      if (formatted && !formatted.includes('undefined')) return normalize(formatted);
    } catch {
      // Try next calendar variant
    }
  }
  return '';
}

export function getDailyDua(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  return DAILY_DUAS[Math.abs(dayOfYear) % DAILY_DUAS.length];
}

export function getTimeGreeting(nickname = 'Ammu', companionName = 'Noor') {
  const hour = new Date().getHours();
  if (hour < 5) {
    return {
      title: `Assalamu Alaikum, ${nickname}`,
      subtitle: `Up late? ${companionName} is right here with cozy quiet vibes.`
    };
  }
  if (hour < 12) {
    return {
      title: `Assalamu Alaikum, ${nickname}!`,
      subtitle: `Sabah al-khair — Bismillah for a bright, barakah-filled morning.`
    };
  }
  if (hour < 17) {
    return {
      title: `Assalamu Alaikum, ${nickname}`,
      subtitle: `Hope your afternoon is flowing gently. Pause, sip water, say Alhamdulillah.`
    };
  }
  if (hour < 21) {
    return {
      title: `Assalamu Alaikum, ${nickname}`,
      subtitle: `Golden evening check-in with ${companionName}. How did today feel?`
    };
  }
  return {
    title: `Assalamu Alaikum, ${nickname}`,
    subtitle: `Time to unwind and hand tomorrow over to Allah.`
  };
}

export function createWelcomeMessage(profile) {
  const name = profile.companionName || 'Noor';
  const nick = profile.userNickname || 'Ammu';
  return {
    id: `welcome-${Date.now()}`,
    role: 'assistant',
    createdAt: new Date().toISOString(),
    text:
      `Assalamu Alaikum, **${nick}**! I'm **${name}**, your cozy little browser buddy. 🌙\n\n` +
      `I'm here to chat, make you smile, help plan your day with barakah, track your Salah & dhikr, and **remember the little things** that matter to you.\n\n` +
      `Tip: Try telling me something like *"Remember I love iced chai"* or tap **Today** to set your morning niyyah. Ready whenever you are — Bismillah!`
  };
}

// Offline playful fallback so the app works joyfully even before a Gemini API key is added.
export function generateOfflineReply(userText, state) {
  const raw = userText.trim();
  const lower = raw.toLowerCase();
  const nick = state.profile.userNickname || 'Ammu';
  const bot = state.profile.companionName || 'Noor';
  const extracted = [];

  // Lightweight memory capture for explicit phrases
  const rememberPatterns = [
    /(?:remember|don't forget|dont forget|note that|keep in mind)(?:\s+that)?\s+(.+)/i,
    /^my favorite (.+)/i,
    /^i really (love|like|enjoy|prefer)\s+(.+)/i,
    /^my goal is\s+(.+)/i
  ];

  for (const regex of rememberPatterns) {
    const match = raw.match(regex);
    if (match) {
      let memText = raw
        .replace(/^(?:hey\s+\w+,?\s*)?(?:please\s+)?(?:remember|don't forget|dont forget|note that|keep in mind)(?:\s+that)?\s+/i, '')
        .trim();
      if (memText.length >= 4 && memText.length <= 180) {
        let category = 'notes';
        if (/love|like|enjoy|prefer|favorite|chai|tea|coffee|color|food|book/i.test(memText)) {
          category = 'favorites';
        } else if (/goal|want to|trying to|dream|plan to/i.test(memText)) {
          category = 'goals';
        } else if (/fajr|prayer|salah|quran|dua|dhikr|surah|mosque|fast/i.test(memText)) {
          category = 'faith';
        } else if (/every day|morning|night|routine|usually|always/i.test(memText)) {
          category = 'routines';
        } else if (/mom|dad|amma|abba|sister|brother|friend|colleague|family/i.test(memText)) {
          category = 'people';
        }
        memText = memText.charAt(0).toUpperCase() + memText.slice(1);
        extracted.push({ text: memText, category });
        break;
      }
    }
  }

  if (extracted.length > 0) {
    return {
      text:
        `Got it locked in my little notebook, **${nick}**! 📝✨\n\n` +
        `I saved: **"${extracted[0].text}"**\n\n` +
        `You can peek at, pin, or edit it anytime in the **Memories** tab. *(Connect your Gemini API key in Settings whenever you want full AI chats!)*`,
      newMemories: extracted,
      suggestedMood: null
    };
  }

  if (/what do you remember|know about me|my memories/i.test(lower)) {
    const list = state.memories.slice(0, 6);
    if (!list.length) {
      return {
        text: `My notebook is still fresh and waiting, **${nick}**! Tell me something like *"Remember I love rainy evenings and cardamom chai"* or tap **Memories** to add one. 🌸`,
        newMemories: [],
        suggestedMood: null
      };
    }
    const bullets = list.map((m) => `- ${m.text}`).join('\n');
    return {
      text:
        `Here's what **${bot}** remembers about you so far, **${nick}** (${state.memories.length} total):\n\n` +
        `${bullets}\n\n` +
        `MashaAllah, we're building a lovely little archive together!`,
      newMemories: [],
      suggestedMood: null
    };
  }

  if (/assalam|salam|salaam|hello|hi\b|hey\b/i.test(lower)) {
    return {
      text:
        `Wa alaikum assalam wa rahmatullahi wa barakatuh, **${nick}**! 🌙\n\n` +
        `How's your heart doing today? Tell me one thing you need help with, or drop a *"Remember..."* note so I can learn your vibe.`,
      newMemories: [],
      suggestedMood: null
    };
  }

  if (/quiz|trivia|game|riddle/i.test(lower)) {
    const item = PLAYFUL_QUIZ[Math.floor(Math.random() * PLAYFUL_QUIZ.length)];
    return {
      text:
        `Ooh quiz time, **${nick}**! Let's see how sharp you are today 😄\n\n` +
        `**Question:** ${item.question}\n\n` +
        `*Ready? Answer:* ${item.answer}`,
      newMemories: [],
      suggestedMood: 'joyful'
    };
  }

  if (/dua|stress|anxious|worried|sad|overwhelm|peace/i.test(lower)) {
    const dua = DAILY_DUAS[0];
    const dua2 = DAILY_DUAS[3];
    return {
      text:
        `Take one slow breath with me, **${nick}**. You don't have to carry everything at once. 🤍\n\n` +
        `- **${dua.transliteration}** — *${dua.translation}* (${dua.source})\n` +
        `- **${dua2.transliteration}** — *${dua2.translation}* (${dua2.source})\n\n` +
        `Say a quiet *Hasbunallahu wa ni'mal wakeel*, sip a little water, and take just the next tiny step. I'm cheering for you.`,
      newMemories: [],
      suggestedMood: 'stressed'
    };
  }

  if (/tired|sleepy|smile|laugh|joke|cheer|bored/i.test(lower)) {
    const jokes = [
      `Okay **${nick}**, quick smile mission: if your brain had tabs open right now, how many would be playing mystery music? Probably three — close one, say *Bismillah*, and take a 5-minute stretch! 😄`,
      `Official **${bot}** prescription for **${nick}**: one big sip of water, one honest stretch, three *Alhamdulillah*s, and zero guilt for resting. Sunnah-approved cozy break! ☕`,
      `Wait — did someone just summon a tiny pep talk? MashaAllah you've survived 100% of your busy days so far, **${nick}**. Give yourself a proud high-five (and maybe a snack).`
    ];
    return {
      text: jokes[Math.floor(Math.random() * jokes.length)],
      newMemories: [],
      suggestedMood: 'tired'
    };
  }

  if (/plan my day|barakah|schedule|todo|to-do|productive/i.test(lower)) {
    return {
      text:
        `Let's plan a light, barakah-filled day, **${nick}**! ✨\n\n` +
        `- **Start with niyyah:** Open the **Today** tab and jot down your top 3 priorities.\n` +
        `- **Anchor around Salah:** Tuck your focus sprints gently between prayers so breaks stay meaningful.\n` +
        `- **One tiny joy:** Save 15 guilt-free minutes for something that genuinely makes you smile.\n\n` +
        `*(Add your Gemini API key in **Settings** whenever you want me to build custom plans from your chats!)*`,
      newMemories: [],
      suggestedMood: null
    };
  }

  if (/thank|jazak|barak|sweet|cute/i.test(lower)) {
    return {
      text: `Wa iyyaki, **${nick}**! May Allah put barakah in your day and keep that lovely smile shining. 🌸`,
      newMemories: [],
      suggestedMood: 'grateful'
    };
  }

  return {
    text:
      `Aww I heard you, **${nick}**! Right now I'm in **Cozy Offline Mode** (no Gemini API key added yet), so I can chat with quick replies, play mini quizzes, track your Salah & dhikr, and save anything starting with **"Remember..."**.\n\n` +
      `Whenever you'd like full smart conversations with **${bot}**, head to **Settings → AI Brain** and paste your Gemini API key locally in this browser (it never leaves your device except to talk to Google's Gemini API). 🌙`,
    newMemories: [],
    suggestedMood: null
  };
}
