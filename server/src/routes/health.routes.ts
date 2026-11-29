/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { getDatabaseStatus } from '../db/index.js';

const router = Router();

router.get('/', (_req, res) => {
  const dbConnected = getDatabaseStatus();
  res.status(200).json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: dbConnected ? 'connected (SQLite)' : 'disconnected',
    uptime: process.uptime(),
  });
});

export default router;
