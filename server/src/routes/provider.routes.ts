/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { authenticateSession } from '../middleware/auth.middleware.js';
import {
  getProviderCatalog,
  getUserProviders,
  saveUserProvider,
  deleteUserProvider,
  testProviderConnection,
} from '../controllers/provider.controller.js';

const router = Router();

router.get('/catalog', getProviderCatalog);
router.get('/', authenticateSession, getUserProviders);
router.post('/', authenticateSession, saveUserProvider);
router.delete('/:id', authenticateSession, deleteUserProvider);
router.post('/:id/test', authenticateSession, testProviderConnection);

export default router;
