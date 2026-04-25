import { apiFetch } from '../hooks/useApi';
import type { CommandSquad, CommandSquadUpdate, Squad, SquadMember, SquadUpdate } from '../types/org';
import type { Personnel } from '../types/personnel';

// ── Organigram ──────────────────────────────────────────────────────────────

export const getOrganigram = () =>
	apiFetch<CommandSquad>('/api/squads/organigram');

export const getAvailablePersonnel = () =>
	apiFetch<Personnel[]>('/api/squads/available-personnel');

// ── Command Squad ───────────────────────────────────────────────────────────

export const updateCommandSquad = (id: string, data: CommandSquadUpdate) =>
	apiFetch<CommandSquad>(`/api/squads/command-squad/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

// ── Squads ──────────────────────────────────────────────────────────────────

export const createSquad = (data: { name: string; commandSquadId: string }) =>
	apiFetch<Squad>('/api/squads/squads', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateSquad = (id: string, data: SquadUpdate) =>
	apiFetch<Squad>(`/api/squads/squads/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteSquad = (id: string) =>
	apiFetch<void>(`/api/squads/squads/${id}`, { method: 'DELETE' });

// ── Squad Members ───────────────────────────────────────────────────────────

export const addSquadMember = (squadId: string, personnelId: string) =>
	apiFetch<SquadMember>(`/api/squads/squads/${squadId}/members`, {
		method: 'POST',
		body: JSON.stringify({ personnelId }),
	});

export const updateSquadMember = (
	memberId: string,
	data: { isActingSquadLeader: boolean }
) =>
	apiFetch<SquadMember>(`/api/squads/squad-members/${memberId}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const removeSquadMember = (memberId: string) =>
	apiFetch<void>(`/api/squads/squad-members/${memberId}`, { method: 'DELETE' });
