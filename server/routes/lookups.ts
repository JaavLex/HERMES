import express from 'express';
import { authenticateToken } from '../utils/auth.js';
import { LOOKUP_TYPES, LOOKUP_CONFIGS } from './admin/lookupConfigs.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', async (_req, res) => {
	const result: Record<string, unknown> = {};
	await Promise.all(
		LOOKUP_TYPES.map(async (type) => {
			const config = LOOKUP_CONFIGS[type];
			const rows = await config.model.findMany({
				where: { archived: false },
				select: {
					id: true,
					key: true,
					label: true,
					labelFr: true,
					labelDe: true,
					labelIt: true,
					order: true,
				},
				orderBy: [{ order: 'asc' }, { key: 'asc' }],
			});
			result[config.responseKey] = rows;
		})
	);
	res.json(result);
});

export default router;
