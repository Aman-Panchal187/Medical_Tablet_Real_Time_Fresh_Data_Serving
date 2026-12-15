import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { migrate, pool } from './db.js';
import authRoutes from './auth/routes.js';
import tabletRoutes from './tablets/routes.js';
import feedbackRoutes from './feedback/routes.js';

const app = express();

app.disable('x-powered-by');
// Behind the host's proxy in production, so rate limiting sees real client IPs.
if (config.isProd) app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(config.geminiApiKey),
      searchConfigured: Boolean(config.tavilyApiKey),
    });
  } catch {
    res.status(503).json({ status: 'database unavailable' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/tablets', tabletRoutes);
app.use('/api/feedback', feedbackRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// In production the same server also serves the built React app, so the
// frontend and API share one origin (and the login cookie just works).
if (config.isProd) {
  const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

try {
  await migrate();
  app.listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
    if (!config.geminiApiKey) {
      console.warn('WARNING: GEMINI_API_KEY is not set - tablet search will return an error.');
    }
  });
} catch (err) {
  console.error('Failed to start server:', err.message);
  console.error('Is Postgres running? Try: docker compose up -d');
  process.exit(1);
}
