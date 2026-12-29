# Noor — Ammu's Personal Browser Companion

A warm, faith-friendly, playful personal browser companion built for **Sumaiya (Ammu)**. Runs completely in the browser as a static Progressive Web App (PWA) with zero build step — ready to host on **GitHub Pages**.

## Features
- **Pick her companion's name & vibe:** First-run welcome picker with Muslim-friendly presets (**Noor, Bisma, Safa, Lulu, Haya, Qamar, Raya, Zara**) or any custom name, plus 3 vibes (**Playful Bestie**, **Calm Sister**, **Focused Coach**).
- **Warm faith & daily rhythm:**
  - Time-aware Salaam greetings with **Gregorian + Hijri (Islamic) date** (includes a `-1 / 0 / +1` local moon-sighting offset in Settings).
  - Rotating daily verified Quranic reflection/dua banner.
  - **Salah Check-in** (Fajr, Dhuhr, Asr, Maghrib, Isha) with gentle encouragement & 7-day strip.
  - **Digital Tasbih** (SubhanAllah, Alhamdulillah, Allahu Akbar, Astaghfirullah, La ilaha illallah, Salawat) with animated progress ring, optional soft chime, and lifetime count.
  - Morning *Niyyah*, top 3 small priorities, mood tracker, and evening *Shukr* (gratitude) notes.
- **Learns from day-to-day life (local-first):**
  - Stores memories, routines, goals, favorites, faith notes, and daily check-ins privately inside her browser.
  - Automatically learns new durable facts during Gemini chats (and captures `"Remember..."` notes even offline!).
  - Full control in **Memories**: search, filter, pin, edit, delete with undo, and export/import JSON backup.
- **Browser-only voice (today) + personal greeting clip:**
  - Voice picker listing all voices available in her browser, with speed & pitch sliders, **Test Voice**, and auto-speak toggle.
  - Optional **Voice Input** microphone button (Web Speech API).
  - Optional **Personal Voice Greeting Clip** — record or upload a short welcome audio (saved locally in IndexedDB, up to 20s / 5 MB).
- **Light & dark themes:** Morning Courtyard (light) & Midnight Lantern (dark), following system preference by default with a 3-state override in Settings.

## Important Security Note (Gemini API Key)
**Never paste your Gemini API key into any file or commit it to GitHub.**
GitHub Pages sites are public — any key hardcoded in JavaScript can be scraped and abused.

Instead:
1. Deploy this folder to GitHub Pages with **no key inside the code**.
2. Send Ammu the link (plus the Gemini API key privately, or have her create a free key in Google AI Studio).
3. She opens **Settings → AI Brain**, pastes the key **once**, and clicks **Save & Test Key**.
4. The key stays *only* in her browser's local storage and is sent straight to Google's Gemini API (`x-goog-api-key` header). Exported backups automatically strip the key.

*(Even before adding a key, the app works right away in **Cozy Offline Mode** with quick replies, mini Islamic quizzes, Salah/dhikr tracking, and local memory!)*

## Host on GitHub Pages (2 minutes)
1. Create a new GitHub repository (e.g., `ammu-companion`).
2. Upload all files from this folder to the repo root (or push via Git).
3. Go to **Settings → Pages → Build and deployment**.
4. Under **Source**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.
5. After ~1 minute, GitHub gives you a link like `https://<your-username>.github.io/ammu-companion/`.
6. Share that link with Ammu — on Chrome/Safari mobile she can tap **Add to Home Screen** to install it like an app!

## Local Testing
Because the app uses ES modules and a service worker, open it through a tiny local web server rather than double-clicking `index.html`:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Upgrading to Your Cloned Voice Later
When you're ready to swap browser voices for your own cloned AI voice:
- **Option A — Local VoiceStudio (free, PC-based):** Point a voice adapter in `voice.js` to a running VoiceStudio backend (`http://localhost:3900/v1/audio/speech`).
- **Option B — ElevenLabs via a small proxy (works anywhere):** Host a tiny serverless proxy (e.g., Cloudflare Worker) that holds your ElevenLabs API key securely as a server secret and returns audio bytes to this frontend.
