import express from 'express';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { logActivity } from '../utils/activityLogger';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

// GET /api/recon-reports - Get all recon reports for platoon
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);

		const reports = await withPlatoonContext(req, tx =>
			tx.reconReport.findMany({
				where: { platoonId },
				orderBy: { createdAt: 'desc' },
			}),
		);

		res.json(reports);
	} catch (error) {
		console.error('Error fetching recon reports:', error);
		res.status(500).json({ error: 'Failed to fetch recon reports' });
	}
});

// GET /api/recon-reports/:id - Get single recon report
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const report = await withPlatoonContext(req, tx =>
			tx.reconReport.findUnique({ where: { id, platoonId } }),
		);

		if (!report) {
			return res.status(404).json({ error: 'Recon report not found' });
		}

		res.json(report);
	} catch (error) {
		console.error('Error fetching recon report:', error);
		res.status(500).json({ error: 'Failed to fetch recon report' });
	}
});

// POST /api/recon-reports - Create new recon report. Sensitive narrative
// fields are written ciphertext when encVersion >= 1; structured fields
// (booleans, coordinates, image refs) stay plaintext.
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const {
			variantName,
			variantRetained,
			coordinates,
			bprDescription,
			remarks,
			missionReceived,
			baseExplo,
			pcCbtAct,
			pcLogAct,
			poObs,
			relais,
			ptLog,
			autre,
			parBpc,
			liaisons,
			capacityDuration,
			approcheFuite,
			camouflageSurete,
			logistique,
			forces,
			faiblesses,
			divers,
			ownerContact,
			overviewImage,
			detailImage,
			mapImage,
			encPayload,
			encVersion,
			encNonce,
			keyVersion,
		} = req.body;

		const isEncrypted = (encVersion ?? 0) >= 1;
		if (isEncrypted && (!encPayload || !encNonce)) {
			return res
				.status(400)
				.json({ error: 'encPayload and encNonce required when encVersion >= 1' });
		}

		const report = await withPlatoonContext(req, tx => tx.reconReport.create({
			data: {
				platoonId,
				variantName: isEncrypted ? '(encrypted)' : variantName,
				variantRetained: variantRetained || null,
				coordinates: coordinates || '',
				bprDescription: isEncrypted ? '' : bprDescription,
				remarks: isEncrypted ? '' : remarks || '',
				missionReceived: isEncrypted ? '' : missionReceived || '',
				baseExplo: baseExplo ?? false,
				pcCbtAct: pcCbtAct ?? false,
				pcLogAct: pcLogAct ?? false,
				poObs: poObs ?? false,
				relais: relais ?? false,
				ptLog: ptLog ?? false,
				autre: isEncrypted ? '' : autre || '',
				parBpc: parBpc ?? false,
				liaisons: isEncrypted ? '' : liaisons || '',
				capacityDuration: isEncrypted ? '' : capacityDuration || '',
				approcheFuite: isEncrypted ? '' : approcheFuite || '',
				camouflageSurete: isEncrypted ? '' : camouflageSurete || '',
				logistique: isEncrypted ? '' : logistique || '',
				forces: isEncrypted ? '' : forces || '',
				faiblesses: isEncrypted ? '' : faiblesses || '',
				divers: isEncrypted ? '' : divers || '',
				ownerContact: isEncrypted ? '' : ownerContact || '',
				overviewImage,
				detailImage,
				mapImage,
				encPayload: isEncrypted ? encPayload : null,
				encVersion: encVersion ?? 0,
				encNonce: isEncrypted ? encNonce : null,
				keyVersion: (encVersion ?? 0) >= 2 ? keyVersion ?? 0 : 0,
			},
		}));

		await logActivity({
			platoonId,
			userId: req.user?.userId,
			module: 'RECON',
			action: 'CREATE',
			entityType: 'recon-report',
			entityId: report.id,
			entityName: report.variantName,
			description: `Created recon report: ${report.variantName}`,
			details: { variantName: report.variantName },
		});

		res.status(201).json(report);
	} catch (error) {
		console.error('Error creating recon report:', error);
		res.status(500).json({ error: 'Failed to create recon report' });
	}
});

// PUT /api/recon-reports/:id - Update recon report
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		// Verify the report exists and belongs to this platoon. Reads
		// inside withPlatoonContext so RLS rejects cross-platoon access.
		const existing = await withPlatoonContext(req, tx =>
			tx.reconReport.findUnique({ where: { id, platoonId } }),
		);

		if (!existing) {
			return res.status(404).json({ error: 'Recon report not found' });
		}

		const {
			variantName,
			variantRetained,
			coordinates,
			bprDescription,
			remarks,
			missionReceived,
			baseExplo,
			pcCbtAct,
			pcLogAct,
			poObs,
			relais,
			ptLog,
			autre,
			parBpc,
			liaisons,
			capacityDuration,
			approcheFuite,
			camouflageSurete,
			logistique,
			forces,
			faiblesses,
			divers,
			ownerContact,
			overviewImage,
			detailImage,
			mapImage,
			encPayload,
			encVersion,
			encNonce,
			keyVersion,
		} = req.body;

		const isEncrypted = (encVersion ?? 0) >= 1;
		if (isEncrypted && (!encPayload || !encNonce)) {
			return res
				.status(400)
				.json({ error: 'encPayload and encNonce required when encVersion >= 1' });
		}

		const report = await withPlatoonContext(req, tx => tx.reconReport.update({
			where: { id },
			data: {
				variantName: isEncrypted ? '(encrypted)' : variantName,
				variantRetained: variantRetained || null,
				coordinates,
				bprDescription: isEncrypted ? '' : bprDescription,
				remarks: isEncrypted ? '' : remarks,
				missionReceived: isEncrypted ? '' : missionReceived,
				baseExplo,
				pcCbtAct,
				pcLogAct,
				poObs,
				relais,
				ptLog,
				autre: isEncrypted ? '' : autre,
				parBpc,
				liaisons: isEncrypted ? '' : liaisons,
				capacityDuration: isEncrypted ? '' : capacityDuration,
				approcheFuite: isEncrypted ? '' : approcheFuite,
				camouflageSurete: isEncrypted ? '' : camouflageSurete,
				logistique: isEncrypted ? '' : logistique,
				forces: isEncrypted ? '' : forces,
				faiblesses: isEncrypted ? '' : faiblesses,
				divers: isEncrypted ? '' : divers,
				ownerContact: isEncrypted ? '' : ownerContact,
				overviewImage,
				detailImage,
				mapImage,
				encPayload: isEncrypted ? encPayload : null,
				encVersion: encVersion ?? 0,
				encNonce: isEncrypted ? encNonce : null,
				keyVersion: (encVersion ?? 0) >= 2 ? keyVersion ?? 0 : 0,
			},
		}));

		await logActivity({
			platoonId,
			userId: req.user?.userId,
			module: 'RECON',
			action: 'UPDATE',
			entityType: 'recon-report',
			entityId: report.id,
			entityName: report.variantName,
			description: `Updated recon report: ${report.variantName}`,
			details: { variantName: report.variantName },
		});

		res.json(report);
	} catch (error) {
		console.error('Error updating recon report:', error);
		res.status(500).json({ error: 'Failed to update recon report' });
	}
});

// DELETE /api/recon-reports/:id - Delete recon report
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		// Verify the report exists and belongs to this platoon. Reads
		// inside withPlatoonContext so RLS rejects cross-platoon access.
		const existing = await withPlatoonContext(req, tx =>
			tx.reconReport.findUnique({ where: { id, platoonId } }),
		);

		if (!existing) {
			return res.status(404).json({ error: 'Recon report not found' });
		}

		await withPlatoonContext(req, tx => tx.reconReport.delete({ where: { id } }));

		await logActivity({
			platoonId,
			userId: req.user?.userId,
			module: 'RECON',
			action: 'DELETE',
			entityType: 'recon-report',
			entityId: id,
			entityName: existing.variantName,
			description: `Deleted recon report: ${existing.variantName}`,
			details: { variantName: existing.variantName },
		});

		res.json({ success: true });
	} catch (error) {
		console.error('Error deleting recon report:', error);
		res.status(500).json({ error: 'Failed to delete recon report' });
	}
});

export default router;
