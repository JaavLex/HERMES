import { useState } from 'react';
import { listActivityForEntity } from '../../api/activityLog';
import type { Vehicle, Trailer } from '../../types/transport';
import type { ActivityLog } from '../../types/activityLog';

export function useActivityHistory() {
	const [showHistoryModal, setShowHistoryModal] = useState(false);
	const [historyItem, setHistoryItem] = useState<{
		type: 'vehicle' | 'trailer';
		item: Vehicle | Trailer;
	} | null>(null);
	const [historyLogs, setHistoryLogs] = useState<ActivityLog[]>([]);
	const [historyLoading, setHistoryLoading] = useState(false);

	const openHistoryModal = async (
		type: 'vehicle' | 'trailer',
		item: Vehicle | Trailer
	) => {
		setHistoryItem({ type, item });
		setShowHistoryModal(true);
		setHistoryLoading(true);

		try {
			// Pass action filter as a param. The API supports ?action=ASSIGN,RELEASE via the entity endpoint.
			const data = await listActivityForEntity(item.id, {});
			// Filter to ASSIGN/RELEASE only
			const filtered = data.filter(
				(log: ActivityLog) => log.action === 'ASSIGN' || log.action === 'RELEASE'
			);
			setHistoryLogs(filtered);
		} catch (error) {
			console.error('Error fetching history:', error);
			setHistoryLogs([]);
		} finally {
			setHistoryLoading(false);
		}
	};

	const closeHistoryModal = () => {
		setShowHistoryModal(false);
		setHistoryItem(null);
		setHistoryLogs([]);
	};

	return {
		showHistoryModal,
		historyItem,
		historyLogs,
		historyLoading,
		openHistoryModal,
		closeHistoryModal,
	};
}
