# Process Reel

Enter any machine or process and generate an accurate, **58–60 second** explainer video (1080×1920 vertical for Shorts/Reels or 1920×1080 landscape) with a plain-language summary, labeled step-by-step diagrams, key numbers, voiceover narration, burned-in captions, and a downloadable MP4.

## How it works

1. **Researching the process** — Validates that the prompt is a real machine or process (otherwise returns plain-language feedback and similar machine suggestions).
2. **Writing a 60-second script split into 4 to 6 steps** — Produces a structured script with one-word action labels (e.g., *Suck. Squeeze. Burn. Blow.*), captions, and accurate key stats.
3. **Creating visuals for each step** — Generates high-contrast engineering SVG schematics (plus pre-built cutaway artwork for the six flagship examples) and rasterizes exact 1080×1920 or 1920×1080 PNG frames via `@resvg/resvg-js`.
4. **Adding voiceover and captions** — Synthesizes clear narration audio per scene with Gemini TTS and locks pacing proportionally inside 59 seconds.
5. **Rendering the video** — Assembles H.264/AAC MP4 segments with smooth fades, two-beat burned-in captions, and a live bottom progress bar using `ffmpeg`.

All generation and rendering happen on the backend (`server.ts`). No accounts are created, and temporary MP4 files in `/tmp/process-reel-jobs` are automatically cleaned up after 2 hours.

## Requirements

- **Node.js** 20+
- **FFmpeg & FFprobe** installed on your `PATH` (used server-side to encode and measure MP4 video and voiceover audio)

## API keys needed

Create a `.env` file (or configure Secrets in your host environment) using `.env.example`:

| Variable | Service | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Google Gemini API (`@google/genai`) | **Text & Script:** `gemini-helium` for factual research, validation, script, and schematic callouts.<br>**Voiceover:** `gemini-3.8-flash-lite-tts` (`v1beta`) for spoken WAV narration.<br>**Visuals & Video:** Built-in server-side vector schematic renderer (`@resvg/resvg-js`) + `ffmpeg` MP4 encoder (no separate paid video/image key required!). |
| `APP_URL` | Optional host URL | Self-referential links if deployed behind a public domain. |

> *Optional upgrade:* If you ever want generated raster stills or AI motion clips per step, you can add a paid-tier Gemini key and swap in `gemini-3.1-flash-lite-image` (images) or `gemini-omni-1.2-flash` (short video clips) inside `server/ai.ts`.

## Run locally

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm run dev
```

Open `http://localhost:3000`.

## Publish to GitHub Pages (free static webpage link)

GitHub Pages hosts static HTML/CSS/JS files only (no Node server or secret keys). This repo includes a ready-made workflow at `.github/workflows/deploy-pages.yml` and a static mode (`npm run build:pages`) with all 6 flagship machines, interactive animated canvas playback, browser voiceover, and video download.

1. Push this project to a GitHub repository (branch `main`).
2. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Wait about 1 minute for the **Deploy Process Reel to GitHub Pages** action to finish—your live link will appear at `https://<your-username>.github.io/<repo-name>/`.

## Production build (full-stack with live AI + FFmpeg MP4)

```bash
npm run build
npm start
```
