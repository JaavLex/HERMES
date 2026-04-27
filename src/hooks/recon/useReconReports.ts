import { useEffect, useState, useCallback } from 'react';
import * as reconApi from '../../api/reconReports';
import type { ReconReport } from '../../types/recon';
import { useMemberVault } from '../../contexts/MemberVaultContext';
import {
	encryptReconFields,
	decryptReconReport,
} from '../../utils/reconCrypto';

interface ReconReportLocal extends ReconReport {
	__locked?: boolean;
}

/**
 * Recon reports hook with E2EE awareness.
 *
 * On load: each row is decrypted client-side using the active platoon
 * master key (vault v2). Rows the caller cannot decrypt (vault locked,
 * pre-rotation key not held) are flagged `__locked` and the structured
 * fields stay accessible.
 *
 * On create/update: if the active vault is unlocked, the sensitive
 * narrative fields are encrypted client-side and the row is written
 * with encVersion=2. Otherwise the call falls through to legacy
 * plaintext storage — caller is expected to gate this in the UI.
 */
export function useReconReports() {
	const vault = useMemberVault();
	const [reports, setReports] = useState<ReconReportLocal[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const decryptList = useCallback(
		async (raw: ReconReport[]): Promise<ReconReportLocal[]> => {
			const out: ReconReportLocal[] = [];
			for (const r of raw) {
				const { viewable, locked } = await decryptReconReport(
					r as unknown as Parameters<typeof decryptReconReport>[0],
					vault.platoonKey,
				);
				out.push({ ...(viewable as ReconReport), __locked: locked });
			}
			return out;
		},
		[vault.platoonKey],
	);

	const load = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const data = await reconApi.listReconReports();
			setReports(await decryptList(data));
		} catch (e) {
			setError(e instanceof Error ? e.message : String(e));
			console.error('Error fetching recon reports:', e);
		} finally {
			setLoading(false);
		}
	}, [decryptList]);

	useEffect(() => {
		load();
	}, [load]);

	const wrapForWrite = useCallback(
		async (data: Partial<ReconReport>): Promise<Partial<ReconReport>> => {
			if (!vault.platoonKey) return data;
			const enc = await encryptReconFields(
				{
					variantName: data.variantName,
					bprDescription: data.bprDescription,
					remarks: data.remarks,
					missionReceived: data.missionReceived,
					autre: data.autre,
					liaisons: data.liaisons,
					capacityDuration: data.capacityDuration,
					approcheFuite: data.approcheFuite,
					camouflageSurete: data.camouflageSurete,
					logistique: data.logistique,
					forces: data.forces,
					faiblesses: data.faiblesses,
					divers: data.divers,
					ownerContact: data.ownerContact,
				},
				vault.platoonKey,
				vault.keyVersion,
			);
			return { ...data, ...enc } as unknown as Partial<ReconReport>;
		},
		[vault.platoonKey, vault.keyVersion],
	);

	const create = useCallback(
		async (data: Partial<ReconReport>) => {
			const payload = await wrapForWrite(data);
			const created = await reconApi.createReconReport(payload);
			const [decrypted] = await decryptList([created]);
			setReports(prev => [...prev, decrypted]);
			return decrypted;
		},
		[wrapForWrite, decryptList],
	);

	const update = useCallback(
		async (id: string, data: Partial<ReconReport>) => {
			const payload = await wrapForWrite(data);
			const updated = await reconApi.updateReconReport(id, payload);
			const [decrypted] = await decryptList([updated]);
			setReports(prev => prev.map(r => (r.id === id ? decrypted : r)));
			return decrypted;
		},
		[wrapForWrite, decryptList],
	);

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
