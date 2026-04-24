import { useEffect, useState, useCallback } from 'react';
import * as squadsApi from '../../api/squads';
import type { CommandSquad, CommandSquadUpdate, SquadUpdate } from '../../types/org';
import type { Personnel } from '../../types/personnel';

export function useOrgTree() {
	const [organigram, setOrganigram] = useState<CommandSquad | null>(null);
	const [availablePersonnel, setAvailablePersonnel] = useState<Personnel[]>([]);
	const [loading, setLoading] = useState(true);

	const loadOrganigram = useCallback(async () => {
		try {
			const data = await squadsApi.getOrganigram();
			setOrganigram(data);
		} catch (error) {
			console.error('Error fetching organigram:', error);
		}
	}, []);

	const loadAvailablePersonnel = useCallback(async () => {
		try {
			const data = await squadsApi.getAvailablePersonnel();
			setAvailablePersonnel(data);
		} catch (error) {
			console.error('Error fetching available personnel:', error);
		}
	}, []);

	const reload = useCallback(async () => {
		await Promise.all([loadOrganigram(), loadAvailablePersonnel()]);
	}, [loadOrganigram, loadAvailablePersonnel]);

	useEffect(() => {
		const init = async () => {
			setLoading(true);
			await reload();
			setLoading(false);
		};
		init();
	}, [reload]);

	const updateCommandSquad = useCallback(
		async (updates: CommandSquadUpdate) => {
			if (!organigram) return;
			try {
				await squadsApi.updateCommandSquad(organigram.id, updates);
				await reload();
			} catch (error) {
				console.error('Error updating command squad:', error);
			}
		},
		[organigram, reload]
	);

	const createSquad = useCallback(
		async (name: string) => {
			if (!organigram || !name.trim()) return;
			try {
				await squadsApi.createSquad({ name, commandSquadId: organigram.id });
				await reload();
			} catch (error) {
				console.error('Error creating squad:', error);
			}
		},
		[organigram, reload]
	);

	const updateSquad = useCallback(
		async (squadId: string, updates: SquadUpdate) => {
			try {
				await squadsApi.updateSquad(squadId, updates);
				await reload();
			} catch (error) {
				console.error('Error updating squad:', error);
			}
		},
		[reload]
	);

	const deleteSquad = useCallback(
		async (squadId: string) => {
			try {
				await squadsApi.deleteSquad(squadId);
				await reload();
			} catch (error) {
				console.error('Error deleting squad:', error);
			}
		},
		[reload]
	);

	const addMemberToSquad = useCallback(
		async (squadId: string, personnelId: string) => {
			try {
				await squadsApi.addSquadMember(squadId, personnelId);
				await reload();
			} catch (error) {
				console.error('Error adding member:', error);
			}
		},
		[reload]
	);

	const updateMember = useCallback(
		async (memberId: string, updates: { isActingSquadLeader: boolean }) => {
			try {
				await squadsApi.updateSquadMember(memberId, updates);
				await loadOrganigram();
			} catch (error) {
				console.error('Error updating member:', error);
			}
		},
		[loadOrganigram]
	);

	const removeMember = useCallback(
		async (memberId: string) => {
			try {
				await squadsApi.removeSquadMember(memberId);
				await reload();
			} catch (error) {
				console.error('Error removing member:', error);
			}
		},
		[reload]
	);

	const addHelper = useCallback(
		async (personnelId: string) => {
			if (!organigram) return;
			const newHelperIds = [...organigram.helperIds, personnelId];
			await updateCommandSquad({ helperIds: newHelperIds });
		},
		[organigram, updateCommandSquad]
	);

	const removeHelper = useCallback(
		async (helperId: string) => {
			if (!organigram) return;
			const newHelperIds = organigram.helperIds.filter(id => id !== helperId);
			await updateCommandSquad({ helperIds: newHelperIds });
		},
		[organigram, updateCommandSquad]
	);

	return {
		organigram,
		availablePersonnel,
		loading,
		reload,
		updateCommandSquad,
		createSquad,
		updateSquad,
		deleteSquad,
		addMemberToSquad,
		updateMember,
		removeMember,
		addHelper,
		removeHelper,
	};
}
