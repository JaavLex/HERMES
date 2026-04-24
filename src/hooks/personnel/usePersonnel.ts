import { useEffect, useState, useCallback, useMemo } from 'react';
import { useLookups } from '../../contexts/LookupsContext';
import * as personnelApi from '../../api/personnel';
import type { Personnel, SquadAssignment, PersonnelSortColumn } from '../../types/personnel';

type SortDirection = 'asc' | 'desc';

const MOCK_PERSONNEL: Personnel[] = [
	{
		id: '1',
		firstName: 'Hans',
		lastName: 'Müller',
		rank: 'SERGEANT',
		function: 'LOGISTICS_HANDLER',
		licenses: ['CAR', 'DURO'],
		weaponRestriction: false,
		presence: true,
		medicalExemption: false,
		readiness: 'AVAILABLE',
	},
	{
		id: '2',
		firstName: 'Anna',
		lastName: 'Schmidt',
		rank: 'CORPORAL',
		function: 'HEAVY_VEHICLE_DRIVER',
		licenses: ['CAR', 'DURO', 'TRUCK'],
		weaponRestriction: false,
		presence: true,
		medicalExemption: false,
		readiness: 'AVAILABLE',
	},
	{
		id: '3',
		firstName: 'Peter',
		lastName: 'Weber',
		rank: 'SOLDIER',
		function: 'LOGISTICS_HANDLER',
		licenses: ['CAR'],
		weaponRestriction: true,
		presence: false,
		medicalExemption: true,
		readiness: 'AVAILABLE',
		notes: 'Medical leave until Friday',
	},
];

export function usePersonnel() {
	const { rank: rankDefs, function: functionDefs, getLabel } = useLookups();

	const [personnel, setPersonnel] = useState<Personnel[]>([]);
	const [squadAssignments, setSquadAssignments] = useState<Record<string, SquadAssignment>>({});
	const [filter, setFilter] = useState('all');
	const [sortColumn, setSortColumn] = useState<PersonnelSortColumn>('rank');
	const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
	const [updatingReadiness, setUpdatingReadiness] = useState(false);

	// Rank order for sorting (higher = more senior)
	const rankOrder = useMemo(() => {
		const m: Record<string, number> = {};
		rankDefs.forEach((r) => { m[r.key] = r.order; });
		return m;
	}, [rankDefs]);

	// Display dictionaries from lookups
	const RANKS = useMemo<Record<string, string>>(
		() => Object.fromEntries(rankDefs.map((r) => [r.key, getLabel('rank', r.key)])),
		[rankDefs, getLabel]
	);

	const FUNCTIONS = useMemo<Record<string, string>>(
		() => Object.fromEntries(functionDefs.map((f) => [f.key, getLabel('function', f.key)])),
		[functionDefs, getLabel]
	);

	const load = useCallback(async () => {
		try {
			const data = await personnelApi.listPersonnel();
			setPersonnel(data);
		} catch {
			setPersonnel(MOCK_PERSONNEL);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	// Fetch squad assignments when personnel list changes
	useEffect(() => {
		if (personnel.length === 0) return;
		const fetchSquadAssignments = async () => {
			const assignments: Record<string, SquadAssignment> = {};
			for (const person of personnel) {
				try {
					assignments[person.id] = await personnelApi.getPersonnelSquad(person.id);
				} catch (error) {
					console.error(`Error fetching squad for ${person.id}:`, error);
				}
			}
			setSquadAssignments(assignments);
		};
		fetchSquadAssignments();
	}, [personnel]);

	const create = useCallback(async (data: Partial<Personnel>) => {
		try {
			const created = await personnelApi.createPersonnel(data);
			setPersonnel((prev) => [...prev, created]);
			return created;
		} catch {
			// Dev fallback
			const created = { id: Date.now().toString(), ...data } as Personnel;
			setPersonnel((prev) => [...prev, created]);
			return created;
		}
	}, []);

	const update = useCallback(async (id: string, data: Partial<Personnel>) => {
		try {
			const updated = await personnelApi.updatePersonnel(id, data);
			setPersonnel((prev) => prev.map((p) => (p.id === id ? updated : p)));
			return updated;
		} catch {
			// Dev fallback
			setPersonnel((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
			return { id, ...data } as Personnel;
		}
	}, []);

	const remove = useCallback(async (id: string) => {
		await personnelApi.deletePersonnel(id);
		setPersonnel((prev) => prev.filter((p) => p.id !== id));
	}, []);

	const toggleReadiness = useCallback(async (id: string, readiness: 'AVAILABLE' | 'BUSY') => {
		// Optimistic update
		setPersonnel((prev) => prev.map((p) => (p.id === id ? { ...p, readiness } : p)));
		try {
			await personnelApi.updatePersonnel(id, { readiness });
		} catch (error) {
			console.error('Error updating readiness:', error);
		}
	}, []);

	const togglePresence = useCallback(async (id: string, presence: boolean) => {
		// Optimistic update
		setPersonnel((prev) => prev.map((p) => (p.id === id ? { ...p, presence } : p)));
		try {
			await personnelApi.updatePersonnel(id, { presence });
		} catch (error) {
			console.error('Error updating presence:', error);
		}
	}, []);

	const syncAllReadiness = useCallback(async () => {
		setUpdatingReadiness(true);
		try {
			await personnelApi.updatePersonnelReadiness();
			await load();
		} catch (error) {
			console.error('Error updating readiness:', error);
		} finally {
			setUpdatingReadiness(false);
		}
	}, [load]);

	const handleSort = useCallback((column: PersonnelSortColumn) => {
		setSortColumn((prev) => {
			if (prev === column) {
				setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
				return column;
			}
			setSortDirection(column === 'rank' ? 'desc' : 'asc');
			return column;
		});
	}, []);

	const filteredPersonnel = useMemo(() => personnel.filter((person) => {
		switch (filter) {
			case 'present': return person.presence;
			case 'absent': return !person.presence;
			case 'available': return person.readiness === 'AVAILABLE';
			case 'busy': return person.readiness === 'BUSY';
			case 'medical': return person.medicalExemption;
			case 'weapon_restriction': return person.weaponRestriction;
			default: return true;
		}
	}), [personnel, filter]);

	const sortedPersonnel = useMemo(() => [...filteredPersonnel].sort((a, b) => {
		let comparison = 0;
		switch (sortColumn) {
			case 'name':
				comparison = `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`);
				break;
			case 'rank':
				comparison = (rankOrder[a.rank] ?? 0) - (rankOrder[b.rank] ?? 0);
				break;
			case 'function':
				comparison = (FUNCTIONS[a.function] ?? '').localeCompare(FUNCTIONS[b.function] ?? '');
				break;
			case 'licenses':
				comparison = (a.licenses?.length ?? 0) - (b.licenses?.length ?? 0);
				break;
			case 'squad': {
				const squadA = squadAssignments[a.id]?.squadName ?? '';
				const squadB = squadAssignments[b.id]?.squadName ?? '';
				comparison = squadA.localeCompare(squadB);
				break;
			}
			case 'status':
				comparison = (a.presence ? 1 : 0) - (b.presence ? 1 : 0);
				break;
			case 'readiness':
				comparison = (a.readiness ?? '').localeCompare(b.readiness ?? '');
				break;
			case 'restrictions': {
				const restrictionsA = (a.weaponRestriction ? 1 : 0) + (a.medicalExemption ? 1 : 0);
				const restrictionsB = (b.weaponRestriction ? 1 : 0) + (b.medicalExemption ? 1 : 0);
				comparison = restrictionsA - restrictionsB;
				break;
			}
		}
		return sortDirection === 'asc' ? comparison : -comparison;
	}), [filteredPersonnel, sortColumn, sortDirection, rankOrder, FUNCTIONS, squadAssignments]);

	return {
		personnel,
		squadAssignments,
		filteredPersonnel,
		sortedPersonnel,
		filter,
		setFilter,
		sortColumn,
		sortDirection,
		handleSort,
		updatingReadiness,
		RANKS,
		FUNCTIONS,
		reload: load,
		create,
		update,
		remove,
		toggleReadiness,
		togglePresence,
		syncAllReadiness,
	};
}
