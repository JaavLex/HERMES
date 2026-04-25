import { useMemo } from 'react';
import { format } from 'date-fns';
import type { ConvoyItinerary } from '../../types/convoy';

export interface ConvoyViewerDerived {
	createdDate: string;
	phaseLineCount: number;
}

export function useConvoyViewer(convoy: ConvoyItinerary | null): ConvoyViewerDerived {
	return useMemo((): ConvoyViewerDerived => {
		if (!convoy) {
			return { createdDate: '', phaseLineCount: 0 };
		}

		const createdDate =
			typeof convoy.createdAt === 'string'
				? format(new Date(convoy.createdAt), 'dd MMM yyyy HH:mm')
				: convoy.createdAt
				? format(convoy.createdAt, 'dd MMM yyyy HH:mm')
				: '';

		const phaseLineCount = (convoy.phaseLines || []).length;

		return { createdDate, phaseLineCount };
	}, [convoy]);
}
