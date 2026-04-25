import { useState, useCallback } from 'react';
import type { Personnel } from '../../types/personnel';

type PersonnelFormData = Partial<Personnel>;

const emptyForm: PersonnelFormData = {
	firstName: '',
	lastName: '',
	rank: 'SOLDIER',
	function: 'LOGISTICS_HANDLER',
	licenses: [],
	weaponRestriction: false,
	presence: true,
	medicalExemption: false,
	readiness: 'AVAILABLE',
	notes: '',
};

export function usePersonnelForm() {
	const [editingPersonnel, setEditingPersonnel] = useState<Personnel | null>(null);
	const [formData, setFormData] = useState<PersonnelFormData>(emptyForm);
	const [showForm, setShowForm] = useState(false);
	const [newLicense, setNewLicense] = useState('');

	const openCreate = useCallback(() => {
		setEditingPersonnel(null);
		setFormData(emptyForm);
		setShowForm(true);
	}, []);

	const openEdit = useCallback((person: Personnel) => {
		setEditingPersonnel(person);
		setFormData(person);
		setShowForm(true);
	}, []);

	const close = useCallback(() => {
		setShowForm(false);
		setEditingPersonnel(null);
		setFormData(emptyForm);
		setNewLicense('');
	}, []);

	const updateField = useCallback((patch: Partial<PersonnelFormData>) => {
		setFormData((prev) => ({ ...prev, ...patch }));
	}, []);

	const addLicense = useCallback(() => {
		const trimmed = newLicense.trim().toUpperCase();
		if (trimmed && !(formData.licenses ?? []).includes(trimmed)) {
			setFormData((prev) => ({
				...prev,
				licenses: [...(prev.licenses ?? []), trimmed],
			}));
			setNewLicense('');
		}
	}, [newLicense, formData.licenses]);

	const removeLicense = useCallback((license: string) => {
		setFormData((prev) => ({
			...prev,
			licenses: (prev.licenses ?? []).filter((l) => l !== license),
		}));
	}, []);

	return {
		editingPersonnel,
		formData,
		showForm,
		newLicense,
		setNewLicense,
		openCreate,
		openEdit,
		close,
		updateField,
		addLicense,
		removeLicense,
	};
}
