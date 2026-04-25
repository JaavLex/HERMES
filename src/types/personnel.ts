export interface Personnel {
	id: string;
	firstName: string;
	lastName: string;
	rank: string;
	function: string;
	// Optional fields used by PersonnelManager / Organigram / ReconReports.
	email?: string | null;
	phone?: string | null;
	squadId?: string | null;
	platoonId?: string | null;
	isDriver?: boolean;
	licenses?: string[];
	notes?: string | null;
	readiness?: 'AVAILABLE' | 'BUSY' | null;
	// Additional fields used by PersonnelManager
	weaponRestriction?: boolean;
	presence?: boolean;
	medicalExemption?: boolean;
}

/** Shape returned by GET /api/personnel/:id/squad */
export interface SquadAssignment {
	type: 'squad' | 'command' | 'none';
	squadId?: string;
	squadName?: string;
	isSquadLeader?: boolean;
	isActingSquadLeader?: boolean;
	isPlatoonLeader?: boolean;
	isHelper?: boolean;
}

export type PersonnelSortColumn =
	| 'name'
	| 'rank'
	| 'function'
	| 'licenses'
	| 'squad'
	| 'status'
	| 'readiness'
	| 'restrictions';
