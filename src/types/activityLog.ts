export interface ActivityLog {
	id: string;
	module: string;
	action: string;
	entityType: string;
	entityId: string;
	entityName: string;
	description: string;
	details: Record<string, unknown> | string | null;
	timestamp: string;
	user?: {
		id: string;
		firstName: string;
		lastName: string;
		email: string;
	} | null;
}
