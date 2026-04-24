import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Printer, RefreshCw, Filter } from 'lucide-react';
import type { Personnel } from '../../types/personnel';
import PersonnelStats from './PersonnelStats';

interface PersonnelControlsProps {
	isMobile: boolean;
	filter: string;
	onFilterChange: (value: string) => void;
	filteredCount: number;
	totalCount: number;
	sortedPersonnel: Personnel[];
	updatingReadiness: boolean;
	onAddClick: () => void;
	onPrint: () => void;
	onSyncReadiness: () => void;
}

export default function PersonnelControls({
	isMobile,
	filter,
	onFilterChange,
	filteredCount,
	totalCount,
	sortedPersonnel,
	updatingReadiness,
	onAddClick,
	onPrint,
	onSyncReadiness,
}: PersonnelControlsProps) {
	const { t } = useTranslation();
	const [showFilters, setShowFilters] = useState(false);

	const filterSelect = (
		<select
			value={filter}
			onChange={(e) => onFilterChange(e.target.value)}
			className="form-select"
		>
			<option value="all">
				{t('common.all')} {t('personnel.roster')}
			</option>
			<option value="present">{t('personnel.present')}</option>
			<option value="absent">{t('personnel.absent')}</option>
			<option value="available">{t('common.available')}</option>
			<option value="busy">{t('personnel.busy')}</option>
			<option value="medical">{t('personnel.restrictions.medical')}</option>
			<option value="weapon_restriction">{t('personnel.restrictions.noWeapon')}</option>
		</select>
	);

	if (isMobile) {
		return (
			<div style={{ marginBottom: '16px' }}>
				<button
					className="btn btn-primary"
					onClick={onAddClick}
					style={{ width: '100%', justifyContent: 'center', marginBottom: '8px' }}
				>
					<Plus size={16} />
					{t('personnel.addPerson')}
				</button>

				<div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
					<button
						className={`btn ${showFilters ? 'btn-warning' : 'btn-secondary'}`}
						onClick={() => setShowFilters((v) => !v)}
						style={{ flex: 1, justifyContent: 'center' }}
					>
						<Filter size={16} />
						{t('common.filters')}
					</button>
					<button
						className="btn btn-secondary"
						onClick={onPrint}
						style={{ flex: 1, justifyContent: 'center' }}
					>
						<Printer size={16} />
						{t('common.print')}
					</button>
					<button
						className="btn btn-secondary"
						onClick={onSyncReadiness}
						disabled={updatingReadiness}
						style={{ flex: 1, justifyContent: 'center' }}
					>
						<RefreshCw size={16} className={updatingReadiness ? 'spinning' : ''} />
					</button>
				</div>

				{showFilters && (
					<div
						style={{
							padding: '12px',
							backgroundColor: '#f9fafb',
							borderRadius: '8px',
							border: '1px solid #e5e7eb',
							marginBottom: '8px',
						}}
					>
						<div style={{ width: '100%', marginBottom: '8px' }}>{filterSelect}</div>
						<div
							style={{ fontSize: '13px', color: 'var(--text-dark)', textAlign: 'center' }}
						>
							{t('common.showing')} {filteredCount} {t('common.of')} {totalCount}
						</div>
					</div>
				)}

				<PersonnelStats sortedPersonnel={sortedPersonnel} />
			</div>
		);
	}

	return (
		<div className="flex flex-between items-center mb-3">
			<div className="flex items-center gap-3">
				<div style={{ width: '180px' }}>{filterSelect}</div>
				<span style={{ fontSize: '14px', color: 'var(--text-dark)', opacity: 0.7 }}>
					{t('common.showing')} {filteredCount} {t('common.of')} {totalCount}
				</span>
			</div>
			<div className="flex items-center gap-2">
				<button
					className="btn btn-secondary"
					onClick={onPrint}
					title={t('personnel.printRoster')}
				>
					<Printer size={16} />
					{t('common.print')}
				</button>
				<button
					className="btn btn-secondary"
					onClick={onSyncReadiness}
					disabled={updatingReadiness}
					title={t('personnel.syncReadiness')}
				>
					<RefreshCw size={16} className={updatingReadiness ? 'spinning' : ''} />
					{t('personnel.syncReadiness')}
				</button>
				<button className="btn btn-primary" onClick={onAddClick}>
					<Plus size={16} />
					{t('personnel.addPerson')}
				</button>
			</div>
		</div>
	);
}
