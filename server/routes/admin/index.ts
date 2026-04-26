import express from 'express';
import { authenticateToken } from '../../utils/auth.js';
import { requireAdmin } from '../../utils/requireAdmin.js';
import usersRouter from './users.js';
import platoonsRouter from './platoons.js';
import personnelRouter from './personnel.js';
import vehiclesRouter from './vehicles.js';
import trailersRouter from './trailers.js';
import suppliesRouter from './supplies.js';
import ordersRouter from './orders.js';
import activityRouter from './activity.js';
import statsRouter from './stats.js';
import lookupsRouter from './lookups.js';
import sessionsRouter from './sessions.js';

const router = express.Router();

router.use(authenticateToken, requireAdmin);

// Sub-routers added in subsequent tasks. Keep this comment as a marker.
router.use('/users', usersRouter);
router.use('/platoons', platoonsRouter);
router.use('/personnel', personnelRouter);
router.use('/vehicles', vehiclesRouter);
router.use('/trailers', trailersRouter);
router.use('/supplies', suppliesRouter);
router.use('/orders', ordersRouter);
router.use('/activity', activityRouter);
router.use('/stats', statsRouter);
router.use('/lookups', lookupsRouter);
router.use('/sessions', sessionsRouter);

export default router;
