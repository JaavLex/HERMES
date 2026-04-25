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
			style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
			onClick={onClose}
		>
			<div className="modal-shell" style={{ width: '450px', maxHeight: '90vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
				<div className="modal-head">
					<h3>
						<Link size={16} />
						{t('transport.assignItem', {
							type: assigningItem.type === 'vehicle' ? t('transport.vehicle') : t('transport.trailer'),
						})}
					</h3>
					<button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
				</div>

				<div className="modal-body">
					{/* Item Info */}
					<div className="panel" style={{ marginBottom: '16px' }}>
						<div className="panel-body">
							<strong>
								{assigningItem.type === 'vehicle'
									? (assigningItem.item as Vehicle).name
									: (assigningItem.item as Trailer).name}
							</strong>
							<div className="mono cell-muted" style={{ fontSize: '12px' }}>
								{assigningItem.item.licensePlate}
							</div>
						</div>
					</div>

					{/* Assignment Type Tabs */}
					<div className="section-tabs" style={{ marginBottom: '16px' }}>
						<button
							className={`btn btn-sm ${assignmentType === 'personnel' ? 'btn-primary' : 'btn-ghost'}`}
							onClick={() => setAssignmentType('personnel')}
							style={{ flex: 1 }}
						>
							<User size={14} /> {t('transport.fromPersonnel')}
						</button>
						<button
							className={`btn btn-sm ${assignmentType === 'custom' ? 'btn-primary' : 'btn-ghost'}`}
							onClick={() => setAssignmentType('custom')}
							style={{ flex: 1 }}
						>
							<UserX size={14} /> {t('transport.customDriver')}
						</button>
					</div>

					{/* Personnel Selection */}
					{assignmentType === 'personnel' && (
						<div className="form-field">
							<label>{t('transport.selectPersonnel')}</label>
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
								<span className="hint cell-muted">{t('transport.noPersonnelAvailable')}</span>
							)}
						</div>
					)}

					{/* Custom Driver Form */}
					{assignmentType === 'custom' && (
						<div className="form-grid">
							<div className="form-field">
								<label>{t('personnel.rank')}</label>
								<select
									className="form-select"
									value={customDriver.rank}
									onChange={e => setCustomDriver(prev => ({ ...prev, rank: e.target.value }))}
								>
									{rankDefs.map(r => (
										<option key={r.key} value={r.key}>{getLabel('rank', r.key)}</option>
									))}
								</select>
							</div>
							<div className="form-field">
								<label className="req">{t('common.name')}</label>
								<input
									type="text"
									className="form-input"
									value={customDriver.name}
									onChange={e => setCustomDriver(prev => ({ ...prev, name: e.target.value }))}
									placeholder={t('personnel.lastName')}
								/>
							</div>
							<div className="form-field">
								<label>{t('transport.companyNumberOptional')}</label>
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
				</div>

				<div className="modal-foot">
					<button className="btn btn-ghost" onClick={onClose}>
						{t('common.cancel')}
					</button>
					<button className="btn btn-primary" onClick={onAssign} disabled={isDisabled}>
						<Link size={14} /> {t('transport.assign')}
					</button>
				</div>
			</div>
		</div>
	);
}
