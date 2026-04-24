import { useState } from 'react';
import type { Vehicle, Trailer } from '../../types/transport';

export type AssignmentType = 'personnel' | 'custom';

export type CustomDriverData = {
	rank: string;
	name: string;
	company: string;
};

export function useDriverAssignment() {
	const [showAssignModal, setShowAssignModal] = useState(false);
	const [assigningItem, setAssigningItem] = useState<{
		type: 'vehicle' | 'trailer';
		item: Vehicle | Trailer;
	} | null>(null);
	const [assignmentType, setAssignmentType] = useState<AssignmentType>('personnel');
	const [selectedPersonnelId, setSelectedPersonnelId] = useState<string>('');
	const [customDriver, setCustomDriver] = useState<CustomDriverData>({
		rank: 'SOLDIER',
		name: '',
		company: '',
	});

	const openAssignModal = (type: 'vehicle' | 'trailer', item: Vehicle | Trailer) => {
		setAssigningItem({ type, item });
		setAssignmentType('personnel');
		setSelectedPersonnelId('');
		setCustomDriver({ rank: 'SOLDIER', name: '', company: '' });
		setShowAssignModal(true);
	};

	const closeAssignModal = () => {
		setShowAssignModal(false);
		setAssigningItem(null);
		setAssignmentType('personnel');
		setSelectedPersonnelId('');
		setCustomDriver({ rank: 'SOLDIER', name: '', company: '' });
	};

	const getAssignmentData = () => {
		if (assignmentType === 'personnel') {
			return {
				assignedToId: selectedPersonnelId || undefined,
				customDriverRank: undefined as string | undefined,
				customDriverName: undefined as string | undefined,
				customDriverCompany: undefined as string | undefined,
			};
		}
		return {
			assignedToId: undefined as string | undefined,
			customDriverRank: customDriver.rank,
			customDriverName: customDriver.name,
			customDriverCompany: customDriver.company,
		};
	};

	const isAssignDisabled = () => {
		if (assignmentType === 'personnel') return !selectedPersonnelId;
		return !customDriver.name.trim();
	};

	return {
		showAssignModal,
		assigningItem,
		assignmentType,
		selectedPersonnelId,
		customDriver,
		setAssignmentType,
		setSelectedPersonnelId,
		setCustomDriver,
		openAssignModal,
		closeAssignModal,
		getAssignmentData,
		isAssignDisabled,
	};
}
