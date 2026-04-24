import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import TrailerTable from './TrailerTable';
import TrailerForm from './TrailerForm';
import type { Trailer } from '../../types/transport';

interface TrailersTabProps {
	trailers: Trailer[];
	showForm: boolean;
	editingItem: Trailer | null;
	trailerForm: Partial<Trailer>;
	setTrailerForm: React.Dispatch<React.SetStateAction<Partial<Trailer>>>;
	onAddNew: () => void;
	onEdit: (trailer: Trailer) => void;
	onDelete: (id: string) => void;
	onToggleFunctional: (id: string, isFunctional: boolean) => void;
	onUpdateFuel: (id: string, currentFuel: number) => void;
	onCheckAvailability: (trailer: Trailer) => void;
	onSubmit: (e: React.FormEvent) => void;
	onCancelForm: () => void;
}

export default function TrailersTab({
	trailers,
	showForm,
	editingItem,
	trailerForm,
	setTrailerForm,
	onAddNew,
	onEdit,
	onDelete,
	onToggleFunctional,
	onUpdateFuel,
	onCheckAvailability,
	onSubmit,
	onCancelForm,
}: TrailersTabProps) {
	const { t } = useTranslation();

	return (
		<>
			{!showForm && (
				<button
					className="btn btn-primary"
					onClick={onAddNew}
					style={{ marginBottom: '20px' }}
				>
					<Plus size={16} /> {t('transport.addTrailer')}
				</button>
			)}

			{showForm && (
				<TrailerForm
					editingItem={editingItem}
					trailerForm={trailerForm}
					setTrailerForm={setTrailerForm}
					onSubmit={onSubmit}
					onCancel={onCancelForm}
				/>
			)}

			<div className="card">
				<div className="card-header">
					<h2 className="card-title">{t('transport.trailerFleet')}</h2>
				</div>
				<TrailerTable
					trailers={trailers}
					onEdit={onEdit}
					onDelete={onDelete}
					onToggleFunctional={onToggleFunctional}
					onUpdateFuel={onUpdateFuel}
					onCheckAvailability={onCheckAvailability}
				/>
			</div>
		</>
	);
}
