import { useTranslation } from 'react-i18next';
import { Link, User, UserX } from 'lucide-react';
import { useLookups } from '../../contexts/LookupsContext';
import type { Vehicle, Trailer } from '../../types/transport';
import type { Personnel } from '../../types/personnel';

interface AssignDriverModalProps {
	assigningItem: { type: 'vehicle' | 'trailer'; item: Vehicle | Trailer } | null;
	assignmentType: 'personnel' | 'custom';
	setAssignmentType: (type: 'personnel' | 'custom') => void;
	selectedPersonnelId: string;
	setSelectedPersonnelId: (id: string) => void;
	customDriver: { rank: string; name: string; company: string };
	setCustomDriver: React.Dispatch<React.SetStateAction<{ rank: string; name: string; company: string }>>;
	personnel: Personnel[];
	onAssign: () => void;
	onClose: () => void;
}

export default function AssignDriverModal({
	assigningItem,
	assignmentType,
	setAssignmentType,
	selectedPersonnelId,
	setSelectedPersonnelId,
	customDriver,
	setCustomDriver,
	personnel,
	onAssign,
	onClose,
}: AssignDriverModalProps) {
	const { t } = useTranslation();
	const { rank: rankDefs, getLabel } = useLookups();

	if (!assigningItem) return null;

	const isDisabled =
		(assignmentType === 'personnel' && !selectedPersonnelId) ||
		(assignmentType === 'custom' && !customDriver.name.trim());

	return (
		<div
			style={{
				position: 'fixed',
				top: 0, left: 0, right: 0, bottom: 0,
				background: 'rgba(0,0,0,0.6)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				zIndex: 1000,
			}}
			onClick={onClose}
		>
			<div
				className="card"
				style={{ width: '450px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}
				onClick={e => e.stopPropagation()}
			>
				<div
					className="card-header"
					style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}
				>
					<h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<Link size={20} color="var(--olive-dark)" />
						{t('transport.assignItem', {
							type: assigningItem.type === 'vehicle' ? t('transport.vehicle') : t('transport.trailer'),
						})}
					</h2>
					<button className="btn btn-small btn-secondary" onClick={onClose} style={{ padding: '4px 8px' }}>
						✕
					</button>
				</div>

				{/* Item Info */}
				<div style={{ padding: '12px', background: 'var(--bg-secondary)', borderRadius: '8px', marginBottom: '20px' }}>
					<div style={{ fontWeight: 'bold' }}>
						{assigningItem.type === 'vehicle'
							? (assigningItem.item as Vehicle).name
							: (assigningItem.item as Trailer).name}
					</div>
					<div style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}>
						{assigningItem.item.licensePlate}
					</div>
				</div>

				{/* Assignment Type Tabs */}
				<div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
					<button
						className={`btn ${assignmentType === 'personnel' ? 'btn-primary' : 'btn-secondary'}`}
						onClick={() => setAssignmentType('personnel')}
						style={{ flex: 1 }}
					>
						<User size={16} style={{ marginRight: '8px' }} />
						{t('transport.fromPersonnel')}
					</button>
					<button
						className={`btn ${assignmentType === 'custom' ? 'btn-primary' : 'btn-secondary'}`}
						onClick={() => setAssignmentType('custom')}
						style={{ flex: 1 }}
					>
						<UserX size={16} style={{ marginRight: '8px' }} />
						{t('transport.customDriver')}
					</button>
				</div>

				{/* Personnel Selection */}
				{assignmentType === 'personnel' && (
					<div className="form-group">
						<label className="form-label">{t('transport.selectPersonnel')}</label>
						<select
							className="form-select"
							value={selectedPersonnelId}
							onChange={e => setSelectedPersonnelId(e.target.value)}
						>
							<option value="">-- {t('transport.selectAPerson')} --</option>
							{personnel
								.filter(p => p.function === 'HEAVY_VEHICLE_DRIVER' || p.function === 'LOGISTICS_HANDLER')
								.map(person => (
									<option key={person.id} value={person.id}>
										{getLabel('rank', person.rank)} {person.firstName} {person.lastName}
									</option>
								))}
							{personnel.filter(p => p.function !== 'HEAVY_VEHICLE_DRIVER' && p.function !== 'LOGISTICS_HANDLER').length > 0 && (
								<optgroup label="Other Personnel">
									{personnel
										.filter(p => p.function !== 'HEAVY_VEHICLE_DRIVER' && p.function !== 'LOGISTICS_HANDLER')
										.map(person => (
											<option key={person.id} value={person.id}>
												{getLabel('rank', person.rank)} {person.firstName} {person.lastName}
											</option>
										))}
								</optgroup>
							)}
						</select>
						{personnel.length === 0 && (
							<p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
								{t('transport.noPersonnelAvailable')}
							</p>
						)}
					</div>
				)}

				{/* Custom Driver Form */}
				{assignmentType === 'custom' && (
					<div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
						<div className="form-group">
							<label className="form-label">{t('personnel.rank')}</label>
							<select
								className="form-select"
								value={customDriver.rank}
								onChange={e => setCustomDriver(prev => ({ ...prev, rank: e.target.value }))}
							>
								{rankDefs.map(r => (
									<option key={r.key} value={r.key}>
										{getLabel('rank', r.key)}
									</option>
								))}
							</select>
						</div>
						<div className="form-group">
							<label className="form-label">{t('common.name')} *</label>
							<input
								type="text"
								className="form-input"
								value={customDriver.name}
								onChange={e => setCustomDriver(prev => ({ ...prev, name: e.target.value }))}
								placeholder={t('personnel.lastName')}
							/>
						</div>
						<div className="form-group">
							<label className="form-label">{t('transport.companyNumberOptional')}</label>
							<input
								type="text"
								className="form-input"
								value={customDriver.company}
								onChange={e => setCustomDriver(prev => ({ ...prev, company: e.target.value }))}
								placeholder={t('transport.companyNumberPlaceholder')}
							/>
						</div>
					</div>
				)}

				{/* Actions */}
				<div style={{ display: 'flex', gap: '12px', marginTop: '24px', justifyContent: 'flex-end' }}>
					<button className="btn btn-secondary" onClick={onClose}>
						{t('common.cancel')}
					</button>
					<button
						className="btn btn-primary"
						onClick={onAssign}
						disabled={isDisabled}
					>
						<Link size={14} style={{ marginRight: '6px' }} />
						{t('transport.assign')}
					</button>
				</div>
			</div>
		</div>
	);
}
