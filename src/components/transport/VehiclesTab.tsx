import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import VehicleTable from './VehicleTable';
import VehicleForm from './VehicleForm';
import type { Vehicle } from '../../types/transport';

interface VehiclesTabProps {
	vehicles: Vehicle[];
	showForm: boolean;
	editingItem: Vehicle | null;
	vehicleForm: Partial<Vehicle>;
	setVehicleForm: React.Dispatch<React.SetStateAction<Partial<Vehicle>>>;
	onAddNew: () => void;
	onEdit: (vehicle: Vehicle) => void;
	onDelete: (id: string) => void;
	onToggleFunctional: (id: string, isFunctional: boolean) => void;
	onUpdateFuel: (id: string, currentFuel: number) => void;
	onSubmit: (e: React.FormEvent) => void;
	onCancelForm: () => void;
}

export default function VehiclesTab({
	vehicles,
	showForm,
	editingItem,
	vehicleForm,
	setVehicleForm,
	onAddNew,
	onEdit,
	onDelete,
	onToggleFunctional,
	onUpdateFuel,
	onSubmit,
	onCancelForm,
}: VehiclesTabProps) {
	const { t } = useTranslation();

	return (
		<>
			{!showForm && (
				<button
					className="btn btn-primary"
					onClick={onAddNew}
					style={{ marginBottom: '20px' }}
				>
					<Plus size={16} /> {t('transport.addVehicle')}
				</button>
			)}

			{showForm && (
				<VehicleForm
					editingItem={editingItem}
					vehicleForm={vehicleForm}
					setVehicleForm={setVehicleForm}
					onSubmit={onSubmit}
					onCancel={onCancelForm}
				/>
			)}

			<div className="card">
				<div className="card-header">
					<h2 className="card-title">{t('transport.vehicleFleet')}</h2>
				</div>
				<VehicleTable
					vehicles={vehicles}
					onEdit={onEdit}
					onDelete={onDelete}
					onToggleFunctional={onToggleFunctional}
					onUpdateFuel={onUpdateFuel}
				/>
			</div>
		</>
	);
}
