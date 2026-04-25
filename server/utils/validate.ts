import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export function validateBody<T>(schema: ZodSchema<T>) {
	return (req: Request, res: Response, next: NextFunction) => {
		const result = schema.safeParse(req.body);
		if (!result.success) {
			return res.status(400).json({
				error: 'Invalid request body',
				issues: formatIssues(result.error),
			});
		}
		req.body = result.data;
		next();
	};
}

export function validateParams<T>(schema: ZodSchema<T>) {
	return (req: Request, res: Response, next: NextFunction) => {
		const result = schema.safeParse(req.params);
		if (!result.success) {
			return res.status(400).json({
				error: 'Invalid request params',
				issues: formatIssues(result.error),
			});
		}
		next();
	};
}

function formatIssues(err: ZodError) {
	return err.issues.map(i => ({
		path: i.path.join('.'),
		code: i.code,
		message: i.message,
	}));
}
