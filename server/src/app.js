import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import mongoose from 'mongoose';

import { CLIENT_ORIGIN } from './config.js';
import { checkOrigin } from './middleware/auth.js';
import { errorHandler } from './middleware/errors.js';
import { judgeStatus } from './judge/index.js';
import authRoutes from './routes/auth.js';
import questionRoutes from './routes/questions.js';
import sessionRoutes from './routes/sessions.js';
import submissionRoutes from './routes/submissions.js';
import resultRoutes from './routes/result.js';
import progressRoutes from './routes/progress.js';
import moduleRoutes from './routes/modules.js';
import puzzleRoutes from './routes/puzzle.js';
import adminRoutes from './routes/admin.js';
import pathRoutes from './routes/paths.js';

// Factory without listen() so tests can build an app per suite.
export function createApp() {
  const app = express();

  app.use(helmet());
  // credentials: the browser only sends the auth cookies cross-origin to an allowed origin.
  app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
  app.use(cookieParser());
  app.use(checkOrigin);
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', async (req, res) =>
    res.json({ ok: true, storage: 'mongodb', db: mongoose.connection.readyState, judge: await judgeStatus() }));

  app.use(authRoutes);
  app.use(questionRoutes);
  app.use(sessionRoutes);
  app.use(submissionRoutes);
  app.use(resultRoutes);
  app.use(progressRoutes);
  app.use(moduleRoutes);
  app.use(puzzleRoutes);
  app.use(adminRoutes);
  app.use(pathRoutes);

  // reason keeps the { error, reason } shape every other error has; path helps spot a typo in the URL.
  app.use((req, res) => res.status(404).json({ error: 'Not Found', reason: 'not_found', path: req.path }));
  app.use(errorHandler);

  return app;
}
