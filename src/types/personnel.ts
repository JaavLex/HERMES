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
	readiness?: 'READY' | 'PARTIAL' | 'UNAVAILABLE' | null;
	// Additional fields used by PersonnelManager
	weaponRestriction?: boolean;
	presence?: boolean;
	medicalExemption?: boolean;
}
