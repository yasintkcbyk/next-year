# Synchronized Midnight Cinema — Static Media & Deployment Guide

A fully static, account-free synchronized cinematic experience built with **Vite + React + TypeScript + Framer Motion + Canvas 2D + HTML5 Audio/Video**.

No Supabase, Firebase, PostgreSQL, Redis, login system, WebSockets, or backend API is required.

---

## Global Timeline Schedule

Both participants open the same public URL on their own devices. Each browser calibrates its clock against the same-origin static hosting server's HTTP `Date` header using median offset + RTT compensation and locks onto `performance.now()`.

All scenes derive deterministically from `elapsedTime = calibratedCurrentTime - START_AT_UTC`:

| Window (from `START_AT_UTC`) | Scene | Interaction Model |
| :--- | :--- | :--- |
| `< 0s` | Pre-start Countdown | Synchronized live countdown + audio unlock button |
| `0 – 30s` | Fireworks (Canvas 2D) | Deterministic seeded bursts identical on both devices |
| `30 – 45s` | Interactive Egg | 3 independent local taps; auto-breaks before 45s |
| `45 – 225s` | Twelve Memory Cards | Independent flip order & lightbox; remaining cards auto-reveal by 225s |
| `225s – (225s + videoDuration)` | Personal Video | Synced HTML5 playback with rate nudging & late-join seeking |
| `≥ 225s + videoDuration` | Character & Kazakh Love Letter | Character reveal → unfolding letter (ҚАЗ / TR / EN toggle) |

---

## Central Configuration

Edit [`src/config/experienceConfig.ts`](./src/config/experienceConfig.ts) to customize:

- `START_AT_UTC` — Shared absolute UTC start time (e.g. `"2026-12-31T20:59:30.000Z"`)
- `durations` — Scene durations and fallback video duration
- `memories` — Month names, captions, poetic notes, and image paths
- `media.audio` — MP3 tracks, volumes, loops, and crossfade timings
- `finalLetter` — Authentic Kazakh love letter + Turkish/English translations

> **QA / Preview Testing:** Append `?start=2026-12-31T04:15:00.000Z` (any ISO-8601 UTC string) to the URL to preview any timeline offset without editing source files.

---

## Replacing Media Files

Replace files directly inside `public/media/` using the exact filenames below:

```text
public/
  media/
    memories/
      january.webp
      february.webp
      march.webp
      april.webp
      may.webp
      june.webp
      july.webp
      august.webp
      september.webp
      october.webp
      november.webp
      december.webp
    video/
      our-story.mp4        # H.264 (yuv420p) + AAC with faststart recommended
    audio/
      fireworks.mp3
      egg.mp3
      memories.mp3
      video-theme.mp3
      character.mp3
      letter.mp3
    character/
      character-assets/
        character-main.webp
        character-accent.webp
```

### Encoding Recommendations
- **Memory photos:** 900×1200 px (3:4 portrait), `.webp` quality 82–86 (~80–160 KB each).
- **Video:** 1280×720 or 1920×1080, H.264 (`yuv420p`), AAC audio, `-movflags +faststart` for instant mobile seeking:
  ```bash
  ffmpeg -i input.mov -c:v libx264 -pix_fmt yuv420p -crf 23 -c:a aac -b:a 128k -movflags +faststart public/media/video/our-story.mp4
  ```
- **Audio:** Stereo or mono `.mp3`, 96–128 kbps.

---

## Deploying to Vercel

1. Push this directory to a GitHub/GitLab repository (or use the Vercel CLI).
2. Import the project in Vercel:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Deploy — `vercel.json` is already included to keep `/` uncached so same-origin HTTP `Date` headers stay fresh while caching `/media/*`.
4. Share the single public URL with both participants. No accounts are required to view the experience.

---

## Local Development & Verification

```bash
npm install
npm run dev      # local development server
npm run build    # TypeScript check + production bundle
npm run preview  # serve production dist/ locally
```
