import express from 'express';
import { authenticateToken } from '../../utils/auth.js';
import { requireAdmin } from '../../utils/requireAdmin.js';

const router = express.Router();

router.use(authenticateToken, requireAdmin);

// Sub-routers added in subsequent tasks. Keep this comment as a marker.

export default router;
