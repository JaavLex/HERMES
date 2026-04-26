import express from 'express';
import { logActivity } from '../utils/activityLogger';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

// GET /api/personnel - Get all personnel.
// Soft-deleted rows (deletedAt != null) are excluded — right-to-erasure
// requests set deletedAt and the retention purge job hard-deletes later.
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const personnel = await withPlatoonContext(req, tx => tx.personnel.findMany({
			where: { platoonId, deletedAt: null },
			orderBy: { lastName: 'asc' },
		}));

		// Parse licenses from JSON string
		const parsedPersonnel = personnel.map(person => ({
			...person,
			licenses: JSON.parse(person.licenses || '[]'),
		}));

		res.json(parsedPersonnel);
	} catch (error) {
		console.error('Error fetching personnel:', error);
		res.status(500).json({ error: 'Failed to fetch personnel' });
	}
});

// POST /api/personnel - Create new personnel
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const {
			firstName,
			lastName,
			rank,
			function: personnelFunction,
			licenses,
			weaponRestriction,
			presence,
			medicalExemption,
			readiness,
			notes,
		} = req.body;

		// PII retention. Defaults to 5 years; override via env. Operators
		// running under a stricter regime (e.g. the Swiss MND retention
		// schedules) should set PERSONNEL_RETENTION_DAYS explicitly.
		const retentionDays = parseInt(
			process.env.PERSONNEL_RETENTION_DAYS || '1825',
			10,
		);
		const retentionUntil = new Date(
			Date.now() + retentionDays * 24 * 60 * 60 * 1000,
		);

		const person = await withPlatoonContext(req, tx => tx.personnel.create({
			data: {
				platoonId,
				firstName,
				lastName,
				rank,
				function: personnelFunction,
				licenses: JSON.stringify(licenses || []),
				weaponRestriction: Boolean(weaponRestriction),
				presence: Boolean(presence ?? true),
				medicalExemption: Boolean(medicalExemption),
				readiness: readiness || 'AVAILABLE',
				notes,
				consentAt: new Date(),
				retentionUntil,
			},
		}));

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'PERSONNEL',
			action: 'CREATE',
			entityType: 'Personnel',
			entityId: person.id,
			entityName: `${firstName} ${lastName}`,
			description: `Added new personnel: ${rank} ${firstName} ${lastName}`,
			details: { rank, function: personnelFunction },
		});

		res.status(201).json({
			...person,
			licenses: JSON.parse(person.licenses),
		});
	} catch (error) {
		console.error('Error creating personnel:', error);
		res.status(500).json({ error: 'Failed to create personnel' });
	}
});

// PUT /api/personnel/:id - Update personnel
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const {
			firstName,
			lastName,
			rank,
			function: personnelFunction,
			licenses,
			weaponRestriction,
			presence,
			medicalExemption,
			readiness,
			notes,
		} = req.body;

		const person = await withPlatoonContext(req, tx => tx.personnel.update({
			where: { platoonId, id },
			data: {
				firstName,
				lastName,
				rank,
				function: personnelFunction,
				licenses: licenses ? JSON.stringify(licenses) : undefined,
				weaponRestriction:
					weaponRestriction !== undefined ? Boolean(weaponRestriction) : undefined,
				presence: presence !== undefined ? Boolean(presence) : undefined,
				medicalExemption:
					medicalExemption !== undefined ? Boolean(medicalExemption) : undefined,
				readiness: readiness || undefined,
				notes,
			},
		}));

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'PERSONNEL',
			action: 'UPDATE',
			entityType: 'Personnel',
			entityId: id,
			entityName: `${firstName} ${lastName}`,
			description: `Updated personnel: ${rank} ${firstName} ${lastName}`,
		});

		res.json({
			...person,
			licenses: JSON.parse(person.licenses),
		});
	} catch (error) {
		console.error('Error updating personnel:', error);
		res.status(500).json({ error: 'Failed to update personnel' });
	}
});

// DELETE /api/personnel/:id — soft-delete (sets deletedAt). The row is
// excluded from every read path immediately. The retention-purge job
// (scripts/purge-personnel.ts) hard-deletes rows whose retentionUntil has
// elapsed OR which were soft-deleted more than the grace period ago.
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const person = await withPlatoonContext(req, async tx => {
			const found = await tx.personnel.findUnique({ where: { platoonId, id } });
			if (!found || found.deletedAt) return found;
			await tx.personnel.update({
				where: { platoonId, id },
				data: { deletedAt: new Date() },
			});
			return found;
		});

		if (person) {
			await logActivity({
				userId: req.user?.userId,
				platoonId,
				module: 'PERSONNEL',
				action: 'DELETE',
				entityType: 'Personnel',
				entityId: id,
				entityName: `${person.firstName} ${person.lastName}`,
				description: `Soft-deleted personnel: ${person.rank} ${person.firstName} ${person.lastName}`,
			});
		}

		res.status(204).send();
	} catch (error) {
		console.error('Error deleting personnel:', error);
		res.status(500).json({ error: 'Failed to delete personnel' });
	}
});

// GET /api/personnel/:id/export — returns every column we hold about a
// single person, in a portable JSON shape. Supports the data-subject
// access request flow under DSG / GDPR. Same platoon-scoping as the rest
// of the resource; an audit row is emitted for the request itself so the
// operator can prove who exported what and when.
router.get('/:id/export', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const person = await withPlatoonContext(req, tx =>
			tx.personnel.findUnique({ where: { platoonId, id } }),
		);
		if (!person) return res.status(404).json({ error: 'Personnel not found' });
		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'PERSONNEL',
			action: 'GENERATE',
			entityType: 'Personnel',
			entityId: id,
			entityName: `${person.firstName} ${person.lastName}`,
			description: `Subject access export for ${person.firstName} ${person.lastName}`,
		});
		res.json({
			...person,
			licenses: JSON.parse(person.licenses || '[]'),
			exportedAt: new Date().toISOString(),
			exportedBy: req.user?.email,
		});
	} catch (error) {
		console.error('Error exporting personnel:', error);
		res.status(500).json({ error: 'Failed to export personnel' });
	}
});

// GET /api/personnel/:id/squad - Get personnel's squad assignment
router.get('/:id/squad', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		// Check if in a regular squad
		const squadMember = await prisma.squadMember.findUnique({
			where: { personnelId: id },
			include: { squad: true },
		});

		if (squadMember) {
			return res.json({
				type: 'squad',
				squadId: squadMember.squadId,
				squadName: squadMember.squad.name,
				isActingSquadLeader: squadMember.isActingSquadLeader,
			});
		}

		// Check if squad leader of any squad
		const squadAsLeader = await prisma.squad.findFirst({
			where: { squadLeaderId: id },
		});

		if (squadAsLeader) {
			return res.json({
				type: 'squad',
				squadId: squadAsLeader.id,
				squadName: squadAsLeader.name,
				isSquadLeader: true,
			});
		}

		// Check if in command squad (platoon leader or helper)
		const commandSquad = await prisma.commandSquad.findFirst();
		if (commandSquad) {
			if (commandSquad.platoonLeaderId === id) {
				return res.json({
					type: 'command',
					squadId: commandSquad.id,
					squadName: commandSquad.name,
					isPlatoonLeader: true,
				});
			}

			const helperIds = commandSquad.helperIds
				? JSON.parse(commandSquad.helperIds)
				: [];
			if (helperIds.includes(id)) {
				return res.json({
					type: 'command',
					squadId: commandSquad.id,
					squadName: commandSquad.name,
					isHelper: true,
				});
			}
		}

		res.json({ type: 'none' });
	} catch (error) {
		console.error('Error fetching personnel squad:', error);
		res.status(500).json({ error: 'Failed to fetch personnel squad' });
	}
});

// POST /api/personnel/update-readiness - Update all personnel readiness based on current events
router.post(
	'/update-readiness',
	authenticateToken,
	async (req: AuthRequest, res) => {
		try {
			const platoonId = getPlatoonId(req);
			const now = new Date();
			const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now
				.getMinutes()
				.toString()
				.padStart(2, '0')}`;
			const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
			const todayEnd = new Date(
				now.getFullYear(),
				now.getMonth(),
				now.getDate() + 1
			);

			// Get all events for today
			const events = await prisma.calendarEvent.findMany({
				where: {
					platoonId,
					date: {
						gte: todayStart,
						lt: todayEnd,
					},
				},
			});

			// Get all personnel (skip soft-deleted)
			const allPersonnel = await prisma.personnel.findMany({
				where: { platoonId, deletedAt: null },
			});

			// Get all squads with their members
			const squads = await prisma.squad.findMany({
				include: { members: true },
			});

			// Get command squad
			const commandSquad = await prisma.commandSquad.findFirst();

			// Build a map of personnel to their squad IDs
			const personnelToSquadMap: Record<string, string[]> = {};

			for (const squad of squads) {
				// Add squad leader
				if (squad.squadLeaderId) {
					if (!personnelToSquadMap[squad.squadLeaderId])
						personnelToSquadMap[squad.squadLeaderId] = [];
					personnelToSquadMap[squad.squadLeaderId].push(squad.id);
				}
				// Add members
				for (const member of squad.members) {
					if (!personnelToSquadMap[member.personnelId])
						personnelToSquadMap[member.personnelId] = [];
					personnelToSquadMap[member.personnelId].push(squad.id);
				}
			}

			// Add command squad members
			if (commandSquad) {
				if (commandSquad.platoonLeaderId) {
					if (!personnelToSquadMap[commandSquad.platoonLeaderId])
						personnelToSquadMap[commandSquad.platoonLeaderId] = [];
					personnelToSquadMap[commandSquad.platoonLeaderId].push(commandSquad.id);
				}
				const helperIds = commandSquad.helperIds
					? JSON.parse(commandSquad.helperIds)
					: [];
				for (const hid of helperIds) {
					if (!personnelToSquadMap[hid]) personnelToSquadMap[hid] = [];
					personnelToSquadMap[hid].push(commandSquad.id);
				}
			}

			// Determine which personnel are currently busy
			const busyPersonnelIds = new Set<string>();

			for (const event of events) {
				const eventStart = event.startTime;
				const eventEnd = event.endTime || event.startTime;

				// Check if current time is within event time
				if (currentTime >= eventStart && currentTime <= eventEnd) {
					// Get directly assigned personnel
					const linkedPersonnelIds = event.linkedPersonnelIds
						? JSON.parse(event.linkedPersonnelIds)
						: [];
					for (const pid of linkedPersonnelIds) {
						busyPersonnelIds.add(pid);
					}

					// Get personnel from assigned squads
					const linkedSquadIds = event.linkedSquadIds
						? JSON.parse(event.linkedSquadIds)
						: [];
					for (const squadId of linkedSquadIds) {
						const squad = squads.find(s => s.id === squadId);
						if (squad) {
							if (squad.squadLeaderId) busyPersonnelIds.add(squad.squadLeaderId);
							for (const member of squad.members) {
								busyPersonnelIds.add(member.personnelId);
							}
						}

						// Check if it's the command squad
						if (commandSquad && commandSquad.id === squadId) {
							if (commandSquad.platoonLeaderId)
								busyPersonnelIds.add(commandSquad.platoonLeaderId);
							const helperIds = commandSquad.helperIds
								? JSON.parse(commandSquad.helperIds)
								: [];
							for (const hid of helperIds) {
								busyPersonnelIds.add(hid);
							}
						}
					}
				}
			}

			// Update all personnel readiness
			const updates = [];
			for (const person of allPersonnel) {
				const shouldBeBusy = busyPersonnelIds.has(person.id);
				const currentReadiness = person.readiness;
				const newReadiness = shouldBeBusy ? 'BUSY' : 'AVAILABLE';

				if (currentReadiness !== newReadiness) {
					updates.push(
						prisma.personnel.update({
							where: { id: person.id },
							data: { readiness: newReadiness },
						})
					);
				}
			}

			await Promise.all(updates);

			res.json({
				updated: updates.length,
				busyCount: busyPersonnelIds.size,
				availableCount: allPersonnel.length - busyPersonnelIds.size,
			});
		} catch (error) {
			console.error('Error updating readiness:', error);
			res.status(500).json({ error: 'Failed to update readiness' });
		}
	}
);

export default router;
