import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type LogModule =
	| 'MAP'
	| 'ROUTES'
	| 'CONVOY'
	| 'PERSONNEL'
	| 'ORGANIGRAM'
	| 'TRANSPORT'
	| 'ORDERS'
	| 'SUPPLIES'
	| 'JOURNAL'
	| 'CALENDAR';
type LogAction =
	| 'CREATE'
	| 'UPDATE'
	| 'DELETE'
	| 'ASSIGN'
	| 'RELEASE'
	| 'REPAIR_START'
	| 'REPAIR_END'
	| 'GENERATE'
	| 'SAVE'
	| 'BOOK'
	| 'CANCEL_BOOKING';

interface LogParams {
	platoonId: string;
	userId?: string;
	module: LogModule;
	action: LogAction;
	entityType?: string;
	entityId?: string;
	entityName?: string;
	description: string;
	details?: Record<string, unknown>;
}

export async function logActivity(params: LogParams): Promise<void> {
	try {
		await prisma.activityLog.create({
			data: {
				platoonId: params.platoonId,
				userId: params.userId,
				module: params.module,
				action: params.action,
				entityType: params.entityType,
				entityId: params.entityId,
				entityName: params.entityName,
				description: params.description,
				details: params.details ? JSON.stringify(params.details) : null,
			},
		});
	} catch (error) {
		console.error('Failed to log activity:', error);
		// Don't throw - logging failures shouldn't break the main operation
	}
}
export default logActivity;
