import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import logoSrc from '../assets/logo.svg';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSupplies } from '../hooks/supplies/useSupplies';
import { useSupplyForm } from '../hooks/supplies/useSupplyForm';
import SuppliesStats from '../components/supplies/SuppliesStats';
import SuppliesControls from '../components/supplies/SuppliesControls';
import SupplyForm from '../components/supplies/SupplyForm';
import CategoryAccordion from '../components/supplies/CategoryAccordion';
import LowStockSummary from '../components/supplies/LowStockSummary';
import { NATO_CLASSES } from '../constants/supplies';
import { printSuppliesInventory } from '../utils/print/suppliesPrint';
import type { NATOSupplyClass, Supply } from '../types/supplies';

export default function SuppliesManager() {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const { supplies, trailers, vehicles, create, update, remove, patch } =
		useSupplies();
	const form = useSupplyForm();

	const [expandedClasses, setExpandedClasses] = useState<Set<NATOSupplyClass>>(
		new Set(['CLASS_I', 'CLASS_III', 'CLASS_V'])
	);
	const [filterClass, setFilterClass] = useState<NATOSupplyClass | 'ALL'>('ALL');

	const suppliesByClass = useMemo(
		() =>
			supplies.reduce((acc, s) => {
				if (!acc[s.natoClass]) acc[s.natoClass] = [];
				acc[s.natoClass].push(s);
				return acc;
			}, {} as Record<NATOSupplyClass, Supply[]>),
		[supplies]
	);

	const totalItems = supplies.length;
	const lowStockSupplies = useMemo(
		() => supplies.filter(s => !!s.minLevel && s.quantity < s.minLevel),
		[supplies]
	);
	const lowStockItems = lowStockSupplies.length;
	const classesWithItems = Object.keys(suppliesByClass).length;

	const filteredClasses = filterClass === 'ALL' ? NATO_CLASSES : [filterClass];

	const toggleClass = (c: NATOSupplyClass) => {
		setExpandedClasses(prev => {
			const next = new Set(prev);
			if (next.has(c)) next.delete(c);
			else next.add(c);
			return next;
		});
	};

	const handleSubmit = async () => {
		try {
			if (form.editingSupply) {
				await update(form.editingSupply.id, form.formData);
			} else {
				await create(form.formData);
			}
			form.close();
		} catch (err) {
			console.error('Error saving supply:', err);
		}
	};

	const handleDelete = async (id: string) => {
		if (!confirm(t('supplies.confirmDelete'))) return;
		try {
			await remove(id);
		} catch (err) {
			console.error('Error deleting supply:', err);
		}
	};

	const handleQuantityChange = async (id: string, quantity: number) => {
		try {
			await patch(id, { quantity });
		} catch (err) {
			console.error('Error updating quantity:', err);
		}
	};

	const handlePrint = () =>
		printSuppliesInventory({
			supplies,
			suppliesByClass,
			totalItems,
			classesWithItems,
			lowStockItems,
			t,
			logoSrc,
		});

	return (
		<div>
			<div className="page-header" style={isMobile ? { padding: '16px' } : {}}>
				<h1 style={isMobile ? { fontSize: '1.25rem' } : {}}>
					{t('supplies.title')}
				</h1>
				{!isMobile && <p>{t('supplies.subtitle')}</p>}
			</div>

			<SuppliesStats
				totalItems={totalItems}
				classesWithItems={classesWithItems}
				lowStockItems={lowStockItems}
				isMobile={isMobile}
			/>

			<SuppliesControls
				isMobile={isMobile}
				filterClass={filterClass}
				onFilterChange={setFilterClass}
				onAddClick={form.openCreate}
				onExpandAll={() => setExpandedClasses(new Set(NATO_CLASSES))}
				onCollapseAll={() => setExpandedClasses(new Set())}
				onPrint={handlePrint}
			/>

			{form.showForm && (
				<SupplyForm
					formData={form.formData}
					editing={!!form.editingSupply}
					isMobile={isMobile}
					onChange={form.update}
					onSubmit={handleSubmit}
					onClose={form.close}
				/>
			)}

			{filteredClasses.map(natoClass => (
				<CategoryAccordion
					key={natoClass}
					natoClass={natoClass}
					supplies={suppliesByClass[natoClass] || []}
					expanded={expandedClasses.has(natoClass)}
					isMobile={isMobile}
					trailers={trailers}
					vehicles={vehicles}
					onToggle={() => toggleClass(natoClass)}
					onEdit={form.openEdit}
					onDelete={handleDelete}
					onQuantityChange={handleQuantityChange}
				/>
			))}

			<LowStockSummary lowStockSupplies={lowStockSupplies} />
		</div>
	);
}
