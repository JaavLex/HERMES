import type { Personnel } from './personnel';

/** A member of a regular squad */
export interface SquadMember {
	id: string;
	personnelId: string;
	isActingSquadLeader: boolean;
	personnel?: Personnel;
}

/** A regular squad belonging to the command squad */
export interface Squad {
	id: string;
	name: string;
	order: number;
	squadLeaderId: string | null;
	squadLeaderActing: boolean;
	squadLeader?: Personnel;
	members: SquadMember[];
}

/** The top-level command squad — platoon-scoped singleton */
export interface CommandSquad {
	id: string;
	name: string;
	platoonLeaderId: string | null;
	helperIds: string[];
	platoonLeader?: Personnel;
	helpers: Personnel[];
	squads: Squad[];
}

/** Payload for updating the command squad */
export interface CommandSquadUpdate {
	platoonLeaderId?: string;
	helperIds?: string[];
	name?: string;
}

/** Payload for updating a squad */
export type SquadUpdate = Partial<Pick<Squad, 'name' | 'squadLeaderId' | 'squadLeaderActing' | 'order'>>;
