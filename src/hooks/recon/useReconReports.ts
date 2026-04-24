import { useEffect, useState, useCallback } from 'react';
import * as reconApi from '../../api/reconReports';
import type { ReconReport } from '../../types/recon';

export function useReconReports() {
	const [reports, setReports] = useState<ReconReport[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const load = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const data = await reconApi.listReconReports();
			setReports(data);
		} catch (e) {
			setError(e instanceof Error ? e.message : String(e));
			console.error('Error fetching recon reports:', e);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const create = useCallback(async (data: Partial<ReconReport>) => {
		const created = await reconApi.createReconReport(data);
		setReports(prev => [...prev, created]);
		return created;
	}, []);

	const update = useCallback(async (id: string, data: Partial<ReconReport>) => {
		const updated = await reconApi.updateReconReport(id, data);
		setReports(prev => prev.map(r => (r.id === id ? updated : r)));
		return updated;
	}, []);

	const remove = useCallback(async (id: string) => {
		await reconApi.deleteReconReport(id);
		setReports(prev => prev.filter(r => r.id !== id));
	}, []);

	return {
		reports,
		loading,
		error,
		reload: load,
		create,
		update,
		remove,
	};
}
