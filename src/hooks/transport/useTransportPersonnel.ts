import { useState, useEffect, useCallback } from 'react';
import { listPersonnel } from '../../api/personnel';
import type { Personnel } from '../../types/personnel';

export function useTransportPersonnel() {
	const [personnel, setPersonnel] = useState<Personnel[]>([]);
	const [loading, setLoading] = useState(false);

	const fetchPersonnel = useCallback(async () => {
		setLoading(true);
		try {
			const data = await listPersonnel();
			setPersonnel(data);
		} catch (error) {
			console.error('Error fetching personnel:', error);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		fetchPersonnel();
	}, [fetchPersonnel]);

	return { personnel, loading, fetchPersonnel };
}
