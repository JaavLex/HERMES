import express from 'express';
import { authenticateToken } from '../../utils/auth.js';
import { requireAdmin } from '../../utils/requireAdmin.js';
import usersRouter from './users.js';
import platoonsRouter from './platoons.js';

const router = express.Router();

router.use(authenticateToken, requireAdmin);

// Sub-routers added in subsequent tasks. Keep this comment as a marker.
router.use('/users', usersRouter);
router.use('/platoons', platoonsRouter);

export default router;
