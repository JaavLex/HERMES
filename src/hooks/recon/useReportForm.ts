import { useState, useCallback } from 'react';
import type { ReconReport } from '../../types/recon';

export type ReconFormData = Omit<ReconReport, 'id' | 'createdAt' | 'updatedAt'>;

const emptyForm: ReconFormData = {
	variantName: '',
	variantRetained: null,
	coordinates: '',
	bprDescription: '',
	remarks: '',
	missionReceived: '',
	baseExplo: false,
	pcCbtAct: false,
	pcLogAct: false,
	poObs: false,
	relais: false,
	ptLog: false,
	autre: '',
	parBpc: false,
	liaisons: '',
	capacityDuration: '',
	approcheFuite: '',
	camouflageSurete: '',
	logistique: '',
	forces: '',
	faiblesses: '',
	divers: '',
	ownerContact: '',
	overviewImage: null,
	detailImage: null,
	mapImage: null,
};

export function useReportForm() {
	const [editingReport, setEditingReport] = useState<ReconReport | null>(null);
	const [formData, setFormData] = useState<ReconFormData>(emptyForm);
	const [showForm, setShowForm] = useState(false);

	const openCreate = useCallback(() => {
		setEditingReport(null);
		setFormData(emptyForm);
		setShowForm(true);
	}, []);

	const openEdit = useCallback((report: ReconReport) => {
		setEditingReport(report);
		setFormData({
			variantName: report.variantName,
			variantRetained: report.variantRetained,
			coordinates: report.coordinates,
			bprDescription: report.bprDescription,
			remarks: report.remarks,
			missionReceived: report.missionReceived,
			baseExplo: report.baseExplo,
			pcCbtAct: report.pcCbtAct,
			pcLogAct: report.pcLogAct,
			poObs: report.poObs,
			relais: report.relais,
			ptLog: report.ptLog,
			autre: report.autre,
			parBpc: report.parBpc,
			liaisons: report.liaisons,
			capacityDuration: report.capacityDuration,
			approcheFuite: report.approcheFuite,
			camouflageSurete: report.camouflageSurete,
			logistique: report.logistique,
			forces: report.forces,
			faiblesses: report.faiblesses,
			divers: report.divers,
			ownerContact: report.ownerContact,
			overviewImage: report.overviewImage,
			detailImage: report.detailImage,
			mapImage: report.mapImage,
		});
		setShowForm(true);
	}, []);

	const close = useCallback(() => {
		setShowForm(false);
		setEditingReport(null);
		setFormData(emptyForm);
	}, []);

	const updateField = useCallback((patch: Partial<ReconFormData>) => {
		setFormData(prev => ({ ...prev, ...patch }));
	}, []);

	const handleImageUpload = useCallback(
		(
			field: 'overviewImage' | 'detailImage' | 'mapImage',
			isMobile: boolean,
			t: (key: string) => string
		) => {
			if (isMobile) {
				alert(t('recon.imageUploadDisabled'));
				return;
			}
			const input = document.createElement('input');
			input.type = 'file';
			input.accept = 'image/jpeg,image/png,image/webp';
			input.onchange = async e => {
				const file = (e.target as HTMLInputElement).files?.[0];
				if (!file) return;
				try {
					const { readSafeImage } = await import('../../utils/imageGuard');
					const safe = await readSafeImage(file);
					setFormData(prev => ({ ...prev, [field]: safe.dataUrl }));
				} catch (err) {
					alert((err as Error).message);
				}
			};
			input.click();
		},
		[]
	);

	const removeImage = useCallback((field: 'overviewImage' | 'detailImage' | 'mapImage') => {
		setFormData(prev => ({ ...prev, [field]: null }));
	}, []);

	return {
		editingReport,
		formData,
		showForm,
		openCreate,
		openEdit,
		close,
		updateField,
		handleImageUpload,
		removeImage,
	};
}
