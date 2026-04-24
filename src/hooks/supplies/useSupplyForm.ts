import { useState, useCallback } from 'react';
import type { Supply } from '../../types/supplies';

type SupplyFormData = Partial<Supply>;

const emptyForm: SupplyFormData = {
	natoClass: 'CLASS_I',
	name: '',
	quantity: 0,
	unit: 'pcs',
	description: '',
	minLevel: undefined,
};

export function useSupplyForm() {
	const [editingSupply, setEditingSupply] = useState<Supply | null>(null);
	const [formData, setFormData] = useState<SupplyFormData>(emptyForm);
	const [showForm, setShowForm] = useState(false);

	const openCreate = useCallback(() => {
		setEditingSupply(null);
		setFormData(emptyForm);
		setShowForm(true);
	}, []);

	const openEdit = useCallback((supply: Supply) => {
		setEditingSupply(supply);
		setFormData(supply);
		setShowForm(true);
	}, []);

	const close = useCallback(() => {
		setShowForm(false);
		setEditingSupply(null);
		setFormData(emptyForm);
	}, []);

	const update = useCallback((patch: Partial<SupplyFormData>) => {
		setFormData(prev => ({ ...prev, ...patch }));
	}, []);

	return { editingSupply, formData, showForm, openCreate, openEdit, close, update };
}
