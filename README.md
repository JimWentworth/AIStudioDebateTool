# The Debate Pavilion

An interactive museum debate exhibit where two AI agents debate across five rounds with synchronized animated diagrams, verifiable citations, live closed captions, and synthetic voices.

## Running on GitHub

### Option 1: GitHub Pages (Static Interactive Exhibit)

This repository includes `.github/workflows/deploy-pages.yml` and relative asset paths (`base: './'`) so it deploys cleanly to GitHub Pages out of the box:

1. Push this repository to GitHub (branch `main`).
2. In your repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Wait for the **Deploy to GitHub Pages** workflow to finish, then open your `https://<username>.github.io/<repo>/` URL.

On static GitHub Pages (with no backend server), visitors can immediately play the full 5-round **AI Alignment** interactive exhibit with browser voice narration, animated diagrams, verified references, live transcript export, visitor poll, the museum blueprint, and the embedded original video reel.

To enable **live custom web-researched debates** on GitHub Pages as well:
- Host `server.ts` on any Node 22 platform (e.g. Google Cloud Run, Render, or Fly.io) with `GEMINI_API_KEY` and `ALLOWED_ORIGIN=https://<username>.github.io`.
- Add `VITE_API_BASE_URL` (your backend URL) under **Settings → Secrets and variables → Actions → Variables** and re-run the Pages workflow.

### Option 2: GitHub Codespaces (Full Live Server Inside GitHub)

Because GitHub Pages only hosts static files, **GitHub Codespaces** is the fastest way to run the full live server (Google Search-grounded custom topics + Gemini neural TTS voices) directly on GitHub:

1. Add `GEMINI_API_KEY` in **Settings → Secrets and variables → Codespaces**.
2. Click **Code → Codespaces → Create codespace on main**.
3. Run `npm run dev` in the Codespaces terminal and open the forwarded port **3000** preview.

## Local Development

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm run dev
```

Run tests and production build:

```bash
npx --yes tsx --test src/lib/debateEngine.test.ts
npm run lint
npm run build
```
