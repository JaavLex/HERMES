import { useTranslation } from 'react-i18next';
import { CalendarCheck, Caravan, Clock, History, Link, Printer, Search, Truck, Unlink, X } from 'lucide-react';
import { getCurrentLocale } from '../../i18n';
import type { Vehicle, Trailer } from '../../types/transport';
import type { ActivityLog } from '../../types/activityLog';

interface HistoryModalProps {
	historyItem: { type: 'vehicle' | 'trailer'; item: Vehicle | Trailer } | null;
	historyLogs: ActivityLog[];
	historyLoading: boolean;
	onClose: () => void;
	onOpenAvailability: (item: Vehicle | Trailer) => void;
	onOpenBooking: (vehicle: Vehicle) => void;
}

export default function HistoryModal({
	historyItem,
	historyLogs,
	historyLoading,
	onClose,
	onOpenAvailability,
	onOpenBooking,
}: HistoryModalProps) {
	const { t } = useTranslation();

	if (!historyItem) return null;

	const itemName = historyItem.type === 'vehicle'
		? (historyItem.item as Vehicle).name
		: (historyItem.item as Trailer).name;

	const handlePrint = () => {
		if (historyLogs.length === 0) return;
		const locale = getCurrentLocale();

		const rows = historyLogs.map(log => {
			const isAssign = log.action === 'ASSIGN';
			const date = new Date(log.timestamp);
			let details: Record<string, unknown> = {};
			try { if (log.details) details = JSON.parse(log.details); } catch { /* ignore */ }
			const driverName = isAssign
				? (typeof details.assignee === 'string' ? details.assignee : t('transport.unknown'))
				: (typeof details.previousAssignee === 'string' ? details.previousAssignee : t('transport.unknown'));
			return `<tr>
				<td><span class="badge ${isAssign ? 'badge-assign' : 'badge-release'}">${isAssign ? t('transport.assigned') : t('transport.released')}</span></td>
				<td>${date.toLocaleDateString(locale)} ${date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</td>
				<td><strong>${driverName}</strong></td>
			</tr>`;
		}).join('');

		const html = `<!DOCTYPE html><html><head>
			<title>${t('transport.assignmentHistory')} - ${itemName}</title>
			<meta charset="utf-8">
			<style>
				@page { size: A4 portrait; margin: 15mm; }
				* { box-sizing: border-box; }
				body { font-family: Arial, sans-serif; margin: 0; padding: 0; line-height: 1.4; color: #000; font-size: 11px; }
				.header { border-bottom: 2px solid #4a5d23; padding-bottom: 10px; margin-bottom: 16px; }
				.header h1 { margin: 0 0 4px 0; font-size: 18px; font-weight: bold; color: #4a5d23; }
				.header .meta { font-size: 10px; color: #999; margin-top: 6px; }
				.vehicle-info { background: #f5f5f5; padding: 12px; border-radius: 6px; margin-bottom: 16px; }
				.vehicle-info h2 { margin: 0; font-size: 16px; }
				.vehicle-info .plate { font-family: monospace; color: #666; font-size: 12px; }
				table { width: 100%; border-collapse: collapse; font-size: 10px; }
				th, td { border: 1px solid #ccc; padding: 8px 10px; text-align: left; }
				th { background: #4a5d23; color: white; font-weight: bold; }
				tr:nth-child(even) { background: #f9f9f9; }
				.badge { display: inline-block; padding: 2px 8px; border-radius: 3px; font-size: 9px; font-weight: bold; }
				.badge-assign { background: #dcfce7; color: #166534; }
				.badge-release { background: #e0e7ff; color: #3730a3; }
				.summary { margin-top: 16px; padding: 10px; background: #f0f0f0; border-radius: 4px; font-size: 10px; }
				@media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
			</style>
		</head><body>
			<div class="header">
				<h1>${t('transport.assignmentHistory')}</h1>
				<div class="meta">${t('common.printed')}: ${new Date().toLocaleDateString(locale)} ${new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</div>
			</div>
			<div class="vehicle-info">
				<h2>${itemName}</h2>
				<div class="plate">${historyItem.item.licensePlate}</div>
			</div>
			<table>
				<thead><tr>
					<th style="width:100px">${t('transport.action')}</th>
					<th style="width:140px">${t('transport.dateTime')}</th>
					<th>${t('transport.driver')}</th>
				</tr></thead>
				<tbody>${rows}</tbody>
			</table>
			<div class="summary">
				<strong>${t('transport.totalEntries')}:</strong> ${historyLogs.length} |
				<strong>${t('transport.assignments')}:</strong> ${historyLogs.filter(l => l.action === 'ASSIGN').length} |
				<strong>${t('transport.releases')}:</strong> ${historyLogs.filter(l => l.action === 'RELEASE').length}
			</div>
		</body></html>`;

		const blob = new Blob([html], { type: 'text/html' });
		const url = URL.createObjectURL(blob);
		const win = window.open(url, '_blank', 'width=800,height=600');
		if (win) {
			win.addEventListener('load', () => { win.print(); URL.revokeObjectURL(url); });
		} else {
			URL.revokeObjectURL(url);
		}
	};

	return (
		<div
			style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
			onClick={onClose}
		>
			<div
				className="card"
				style={{ width: '500px', maxHeight: '80vh', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column' }}
				onClick={e => e.stopPropagation()}
			>
				<div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
					<h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<History size={20} color="var(--olive-dark)" />
						{t('transport.assignmentHistory')}
					</h2>
					<button className="btn-icon-small" onClick={onClose} title={t('common.close')}>
						<X size={16} />
					</button>
				</div>

				{/* Item Info */}
				<div style={{ padding: '12px', background: 'var(--bg-secondary)', borderRadius: '8px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
					{historyItem.type === 'vehicle' ? (
						<Truck size={20} color="var(--olive-dark)" />
					) : (
						<Caravan size={20} color="var(--olive-dark)" />
					)}
					<div>
						<div style={{ fontWeight: 'bold' }}>{itemName}</div>
						<div style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}>{historyItem.item.licensePlate}</div>
					</div>
				</div>

				{/* History List */}
				<div style={{ flex: 1, overflowY: 'auto', marginBottom: '8px' }}>
					{historyLoading ? (
						<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
							{t('transport.loadingHistory')}
						</div>
					) : historyLogs.length === 0 ? (
						<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
							{t('transport.noAssignmentHistory', { type: historyItem.type })}
						</div>
					) : (
						<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
							{historyLogs.map(log => {
								const isAssign = log.action === 'ASSIGN';
								const date = new Date(log.timestamp);
								let details: Record<string, unknown> = {};
								try { if (log.details) details = JSON.parse(log.details); } catch { /* ignore */ }
								const driverName = isAssign
									? (typeof details.assignee === 'string' ? details.assignee : 'Unknown')
									: (typeof details.previousAssignee === 'string' ? details.previousAssignee : 'Unknown');

								return (
									<div
										key={log.id}
										style={{
											padding: '12px',
											background: isAssign ? 'rgba(34, 197, 94, 0.1)' : 'rgba(99, 102, 241, 0.1)',
											borderRadius: '8px',
											borderLeft: `3px solid ${isAssign ? 'var(--success)' : '#6366f1'}`,
										}}
									>
										<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
											<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
												{isAssign ? (
													<Link size={14} color="var(--success)" />
												) : (
													<Unlink size={14} color="#6366f1" />
												)}
												<span style={{ fontSize: '12px', fontWeight: '600', padding: '2px 8px', background: isAssign ? 'var(--success)' : '#6366f1', color: 'white', borderRadius: '4px' }}>
													{isAssign ? 'ASSIGNED' : 'RELEASED'}
												</span>
											</div>
											<div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--text-muted)' }}>
												<Clock size={12} />
												{date.toLocaleDateString(getCurrentLocale())}{' '}
												{date.toLocaleTimeString(getCurrentLocale(), { hour: '2-digit', minute: '2-digit' })}
											</div>
										</div>
										<div style={{ fontSize: '13px', marginLeft: '22px' }}>
											<span style={{ opacity: 0.7 }}>{isAssign ? t('common.to') + ':' : t('common.from') + ':'}</span>{' '}
											<strong>{driverName}</strong>
										</div>
									</div>
								);
							})}
						</div>
					)}
				</div>

				{/* Action Buttons */}
				<div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
					<button className="btn btn-secondary" onClick={handlePrint} disabled={historyLogs.length === 0} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
						<Printer size={14} />
						{t('common.print')}
					</button>
					<div style={{ display: 'flex', gap: '8px' }}>
						<button
							className="btn btn-primary"
							onClick={() => { onClose(); onOpenAvailability(historyItem.item); }}
							style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
						>
							<Search size={14} />
							{t('transport.checkAvailability')}
						</button>
						{historyItem.type === 'vehicle' && (
							<button
								className="btn btn-primary"
								onClick={() => { onClose(); onOpenBooking(historyItem.item as Vehicle); }}
								style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
							>
								<CalendarCheck size={14} />
								{t('transport.bookVehicle')}
							</button>
						)}
					</div>
				</div>
				<div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
					<button className="btn btn-secondary" onClick={onClose}>
						{t('common.close')}
					</button>
				</div>
			</div>
		</div>
	);
}
