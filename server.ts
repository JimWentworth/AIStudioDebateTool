import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  generateDebateTurn,
  setupDebateTopic,
  synthesizeSpeechWav,
} from './src/server/geminiDebateService.ts';
import type { GenerateTurnInput } from './src/server/geminiDebateService.ts';
import type { SpeakerId } from './src/types/debate.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Allow GitHub Pages or other hosted frontends to call /api/* when ALLOWED_ORIGIN is set
  const allowedOrigin = process.env.ALLOWED_ORIGIN?.trim();
  if (allowedOrigin) {
    app.use('/api', (req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/debate/setup', async (req, res) => {
    try {
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
      if (topic.length < 4 || topic.length > 300) {
        res.status(400).json({
          error: 'Please enter a debate topic between 4 and 300 characters.',
        });
        return;
      }
      const result = await setupDebateTopic(topic);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to frame debate topic.';
      console.error('[api/debate/setup]', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/debate/turn', async (req, res) => {
    try {
      const body = req.body as Partial<GenerateTurnInput>;
      if (!body?.topic || !body?.speakers || !body?.speaker || typeof body?.round !== 'number') {
        res.status(400).json({ error: 'Missing required debate turn fields.' });
        return;
      }

      const turn = await generateDebateTurn({
        topic: String(body.topic),
        shortTitle: String(body.shortTitle || 'THE DEBATE'),
        speakers: body.speakers,
        history: Array.isArray(body.history) ? body.history : [],
        round: body.round,
        totalRounds: typeof body.totalRounds === 'number' ? body.totalRounds : 5,
        speaker: body.speaker,
        phaseLabel: String(body.phaseLabel || `Round ${body.round}`),
        isVerdict: Boolean(body.isVerdict),
      });

      res.json({ turn });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to research and generate turn.';
      console.error('[api/debate/turn]', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/debate/tts', async (req, res) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const speaker: SpeakerId =
        req.body?.speaker === 'A' || req.body?.speaker === 'B' || req.body?.speaker === 'MODERATOR'
          ? req.body.speaker
          : 'B';

      if (!text || text.length > 3000) {
        res.status(400).json({ error: 'Text must be between 1 and 3000 characters.' });
        return;
      }

      const result = await synthesizeSpeechWav(text, speaker);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Speech synthesis failed.';
      console.error('[api/debate/tts]', message);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`The Debate Pavilion server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
