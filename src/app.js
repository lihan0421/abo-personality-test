'use strict';

const path = require('node:path');
const express = require('express');
const { initDb } = require('./db/database');
const { createAuthMiddleware } = require('./services/auth');
const { createPublicRouter } = require('./routes/public');
const { createTestRouter } = require('./routes/test');
const { createAuthRouter } = require('./routes/auth');
const { createAdminRouter } = require('./routes/admin');

function createApp({ dbPath } = {}) {
  const resolvedDbPath = dbPath || path.join(__dirname, '..', 'data', 'abo.db');
  const db = initDb(resolvedDbPath);
  const auth = createAuthMiddleware(db);

  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(auth.attachUser);

  // Local Bootstrap 5 assets for fast, offline-safe loading
  const bootstrapDist = path.join(__dirname, '..', 'node_modules', 'bootstrap', 'dist');
  app.use('/vendor/bootstrap', express.static(bootstrapDist, { maxAge: '7d' }));

  // Static frontend assets
  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir, { index: false }));

  // REST API routes
  app.use('/api', createPublicRouter(db));
  app.use('/api', createAuthRouter(db, auth));
  app.use('/api/test', createTestRouter(db, auth));
  app.use('/api/admin', createAdminRouter(db, auth));

  // Unmatched API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: '接口不存在' });
  });

  // SPA fallback
  app.get('*', (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  app.locals.db = db;
  return app;
}

module.exports = { createApp };
