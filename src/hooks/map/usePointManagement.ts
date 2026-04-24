import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { swissToWgs84 } from '../../utils/swissCoordinates';
import type { MapPoint, MapPointType } from '../../types/route';

export interface UsePointManagementProps {
	points: MapPoint[];
	addPoint: (data: Partial<MapPoint>) => Promise<MapPoint>;
	removePoint: (id: string) => Promise<void>;
}

export interface UsePointManagementReturn {
	// Form state
	isAddingPoint: boolean;
	newPointType: MapPointType;
	newPointName: string;
	useSwissCoords: boolean;
	swissEast: string;
	swissNorth: string;
	setIsAddingPoint: (v: boolean) => void;
	setNewPointType: (v: MapPointType) => void;
	setNewPointName: (v: string) => void;
	setUseSwissCoords: (v: boolean) => void;
	setSwissEast: (v: string) => void;
	setSwissNorth: (v: string) => void;
	// Handlers
	handleMapClick: (lat: number, lng: number) => Promise<void>;
	handleAddSwissPoint: () => Promise<void>;
	handleSwissCoordPaste: (e: React.ClipboardEvent<HTMLInputElement>) => void;
	handleDeletePoint: (id: string) => Promise<void>;
}

export function usePointManagement({
	points,
	addPoint,
	removePoint,
}: UsePointManagementProps): UsePointManagementReturn {
	const { t } = useTranslation();

	const [isAddingPoint, setIsAddingPoint] = useState(false);
	const [newPointType, setNewPointType] = useState<MapPointType>('LOG_POINT');
	const [newPointName, setNewPointName] = useState('');
	const [useSwissCoords, setUseSwissCoords] = useState(false);
	const [swissEast, setSwissEast] = useState('');
	const [swissNorth, setSwissNorth] = useState('');

	const addNewPoint = useCallback(
		async (lat: number, lng: number) => {
			if (!newPointName.trim()) {
				alert(t('map.enterPointName'));
				return;
			}

			// EARL restriction: only one EARL can exist
			if (newPointType === 'EARL') {
				const existingEARL = points.find(p => p.type === 'EARL');
				if (existingEARL) {
					const replace = confirm(
						`${t('map.earlExists')} (${existingEARL.name}).\n\n${t('map.replaceEarl')}`
					);
					if (!replace) return;
					await removePoint(existingEARL.id);
				}
			}

			await addPoint({ name: newPointName, type: newPointType, lat, lng });
			setNewPointName('');
			setIsAddingPoint(false);
		},
		[newPointName, newPointType, points, addPoint, removePoint, t]
	);

	const handleMapClick = useCallback(
		async (lat: number, lng: number) => {
			if (!isAddingPoint) return;
			if (!newPointName.trim()) {
				alert(t('map.enterPointNameFirst'));
				return;
			}
			await addNewPoint(lat, lng);
		},
		[isAddingPoint, newPointName, addNewPoint, t]
	);

	const handleAddSwissPoint = useCallback(async () => {
		if (!newPointName.trim() || !swissEast.trim() || !swissNorth.trim()) {
			alert(t('map.enterPointAndCoords'));
			return;
		}

		const parseSwissCoord = (str: string): number => {
			const cleaned = str.replace(/['\s]/g, '');
			return parseFloat(cleaned);
		};

		const east = parseSwissCoord(swissEast);
		const north = parseSwissCoord(swissNorth);

		if (isNaN(east) || isNaN(north)) {
			alert(t('map.enterValidCoords'));
			return;
		}

		const { lat, lng } = swissToWgs84(east, north);
		await addNewPoint(lat, lng);

		setSwissEast('');
		setSwissNorth('');
	}, [newPointName, swissEast, swissNorth, addNewPoint, t]);

	const handleSwissCoordPaste = useCallback(
		(e: React.ClipboardEvent<HTMLInputElement>) => {
			const pastedText = e.clipboardData.getData('text').trim();

			if (pastedText.includes(',') || pastedText.includes(';')) {
				e.preventDefault();
				const parts = pastedText.split(/[,;]/).map(s => s.trim());
				if (parts.length >= 2) {
					const cleanCoord = (str: string) => str.replace(/['\s]/g, '');
					setSwissEast(cleanCoord(parts[0]));
					setSwissNorth(cleanCoord(parts[1]));
				}
			}
		},
		[]
	);

	const handleDeletePoint = useCallback(
		async (id: string) => {
			if (!confirm(t('map.confirmDeletePoint'))) return;
			await removePoint(id);
		},
		[removePoint, t]
	);

	return {
		isAddingPoint,
		newPointType,
		newPointName,
		useSwissCoords,
		swissEast,
		swissNorth,
		setIsAddingPoint,
		setNewPointType,
		setNewPointName,
		setUseSwissCoords,
		setSwissEast,
		setSwissNorth,
		handleMapClick,
		handleAddSwissPoint,
		handleSwissCoordPaste,
		handleDeletePoint,
	};
}
