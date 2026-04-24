import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Trash2, Eye, ChevronDown, ChevronRight, Printer } from 'lucide-react';
import { exportRouteUrl } from '../../api/routes';
import { printRoute as printRouteUtil } from '../../utils/print/routePrint';
import type { Route } from '../../types/route';
import type { RouteGroup } from '../../hooks/map/useRouteLayers';

interface RoutesPanelProps {
	routes: Route[];
	sortedGroupEntries: [string, RouteGroup][];
	pairTypeCounts: Record<string, number>;
	isMobile?: boolean;
	formatRouteDate: (dateStr?: string) => string;
	onViewRoute: (route: Route) => void;
	onDeleteRoute: (id: string) => Promise<void>;
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
	PRIMARY: { bg: '#22c55e', text: 'white' },
	DECOY: { bg: '#ef4444', text: 'white' },
	WAITING_LOOP: { bg: '#3b82f6', text: 'white' },
};

export default function RoutesPanel({
	routes,
	sortedGroupEntries,
	pairTypeCounts,
	isMobile = false,
	formatRouteDate,
	onViewRoute,
	onDeleteRoute,
}: RoutesPanelProps) {
	const { t } = useTranslation();
	const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

	const toggleGroup = (key: string) => {
		setExpandedGroups(prev => {
			const next = new Set(prev);
			if (next.has(key)) next.delete(key);
			else next.add(key);
			return next;
		});
	};

	const exportRoute = async (routeId: string, fmt: string) => {
		try {
			const url = exportRouteUrl(routeId, fmt as 'geojson' | 'gpx');
			const response = await fetch(url);

			if (response.ok) {
				const blob = await response.blob();
				if (blob.size === 0) {
					alert(t('map.exportEmptyFile'));
					return;
				}
				const blobUrl = window.URL.createObjectURL(blob);
				const a = document.createElement('a');
				a.href = blobUrl;
				a.download = `route.${fmt}`;
				a.click();
				window.URL.revokeObjectURL(blobUrl);
				alert(t('map.exportSuccessMessage', { format: fmt.toUpperCase() }));
			} else {
				let errorMessage = t('map.unknownServerError');
				try {
					const errorText = await response.text();
					try {
						const errorData = JSON.parse(errorText);
						errorMessage = errorData.error || errorData.message || t('map.serverReturnedError');
					} catch {
						errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`;
					}
				} catch {
					errorMessage = `HTTP ${response.status}: ${response.statusText}`;
				}
				alert(`${t('map.exportFailedMessage', { error: errorMessage })}\n\n${t('map.exportTips')}`);
			}
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : t('map.networkError');
			alert(`${t('map.exportFailedMessage', { error: errorMessage })}\n\n${t('map.networkErrorTips')}`);
		}
	};

	const handleDeleteRoute = async (routeId: string) => {
		if (!confirm(t('map.confirmDeleteRoute'))) return;
		await onDeleteRoute(routeId);
	};

	if (routes.length === 0) return null;

	const pairTypeIndexes: Record<string, number> = {};

	return (
		<div className="card">
			<div className="card-header">
				<h2 className="card-title">{t('map.generatedRoutes')}</h2>
				<p style={{ fontSize: '12px', color: '#666' }}>
					{routes.length} {t('map.routesCount')} in{' '}
					{sortedGroupEntries.length} {t('map.groupsCount')}
				</p>
			</div>

			<div style={{ padding: '16px' }}>
				{sortedGroupEntries.map(([key, group]) => {
					const ptKey = `${group.fromPoint}→${group.toPoint}|${group.routeType}`;
					if (!pairTypeIndexes[ptKey]) pairTypeIndexes[ptKey] = 1;
					const currentIndex = pairTypeIndexes[ptKey]++;

					const isExpanded = expandedGroups.has(key);
					const hasDuplicates = group.routes.length > 1;
					const typeStyle = TYPE_COLORS[group.routeType] ?? { bg: '#6b7280', text: 'white' };

					const typeLabel =
						group.routeType === 'PRIMARY'
							? t('map.routeTypes.PRIMARY')
							: group.routeType === 'DECOY'
							? t('map.routeTypes.DECOY')
							: t('map.routeTypes.WAITING_LOOP');

					const displayName = `${group.fromPoint} → ${group.toPoint}${
						pairTypeCounts[ptKey] > 1 ? ` #${currentIndex}` : ''
					}`;

					return (
						<div
							key={key}
							style={{
								marginBottom: '12px',
								border: '1px solid #d1d5db',
								borderRadius: '8px',
								overflow: 'hidden',
							}}
						>
							<div
								onClick={() => toggleGroup(key)}
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									padding: isMobile ? '10px 12px' : '12px 16px',
									backgroundColor: '#f9fafb',
									cursor: 'pointer',
									userSelect: 'none',
									borderBottom: isExpanded ? '1px solid #d1d5db' : 'none',
									flexWrap: 'wrap',
								}}
							>
								{isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
								<span
									style={{
										backgroundColor: typeStyle.bg,
										color: typeStyle.text,
										padding: '2px 8px',
										borderRadius: '4px',
										fontSize: '11px',
										fontWeight: 'bold',
										flexShrink: 0,
									}}
								>
									{typeLabel}
								</span>
								<strong
									style={{
										flex: 1,
										minWidth: isMobile ? '100px' : 'auto',
										wordBreak: 'break-word',
										fontSize: isMobile ? '14px' : 'inherit',
									}}
								>
									{displayName}
								</strong>
								<span
									style={{
										backgroundColor: '#4b5320',
										color: 'white',
										padding: '2px 8px',
										borderRadius: '12px',
										fontSize: '12px',
										flexShrink: 0,
									}}
								>
									{group.routes.length}{' '}
									{group.routes.length === 1
										? t('map.routeSingular')
										: t('map.routePlural')}
								</span>
							</div>

							{isExpanded && (
								<div style={{ padding: '8px', overflowX: 'auto' }}>
									{isMobile ? (
										<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
											{group.routes.map((route, idx) => (
												<div
													key={route.id}
													style={{
														padding: '12px',
														backgroundColor: 'white',
														borderRadius: '6px',
														border: '1px solid #e5e7eb',
													}}
												>
													<div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
														{route.name}
														{hasDuplicates && (
															<span style={{ color: '#666', marginLeft: '4px' }}>
																#{idx + 1}
															</span>
														)}
													</div>
													<div
														style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}
													>
														{formatRouteDate(route.createdAt)}
													</div>
													<div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
														<button
															className="btn btn-small btn-primary"
															onClick={() => printRouteUtil(route, t)}
														>
															<Printer size={12} /> {t('common.print')}
														</button>
														<button
															className="btn btn-small btn-secondary"
															onClick={() => exportRoute(route.id, 'geojson')}
														>
															<Download size={12} /> GeoJSON
														</button>
														<button
															className="btn btn-small btn-secondary"
															onClick={() => exportRoute(route.id, 'gpx')}
														>
															<Download size={12} /> GPX
														</button>
													</div>
												</div>
											))}
										</div>
									) : (
										<table className="table" style={{ marginBottom: 0 }}>
											<thead>
												<tr>
													<th>{t('map.routeName')}</th>
													<th>{t('map.type')}</th>
													<th>{t('map.created')}</th>
													<th>{t('map.actions')}</th>
												</tr>
											</thead>
											<tbody>
												{group.routes.map((route, idx) => (
													<tr key={route.id}>
														<td>
															{route.name}
															{hasDuplicates && (
																<span style={{ color: '#666', marginLeft: '4px' }}>
																	#{idx + 1}
																</span>
															)}
														</td>
														<td>
															<span
																className={`status ${
																	route.type === 'PRIMARY'
																		? 'status-operational'
																		: route.type === 'DECOY'
																		? 'status-repair'
																		: 'status-present'
																}`}
															>
																{route.type}
															</span>
														</td>
														<td style={{ fontSize: '12px', color: '#666' }}>
															{formatRouteDate(route.createdAt)}
														</td>
														<td>
															<div
																style={{
																	display: 'flex',
																	gap: '8px',
																	flexWrap: 'wrap',
																}}
															>
																<button
																	className="btn btn-small btn-primary"
																	onClick={() => onViewRoute(route)}
																	title={t('map.view')}
																>
																	<Eye size={12} /> {t('map.view')}
																</button>
																<button
																	className="btn btn-small btn-secondary"
																	onClick={() => exportRoute(route.id, 'geojson')}
																>
																	<Download size={12} /> GeoJSON
																</button>
																<button
																	className="btn btn-small btn-secondary"
																	onClick={() => exportRoute(route.id, 'gpx')}
																>
																	<Download size={12} /> GPX
																</button>
																<button
																	className="btn btn-small btn-danger"
																	onClick={() => handleDeleteRoute(route.id)}
																>
																	<Trash2 size={12} />
																</button>
															</div>
														</td>
													</tr>
												))}
											</tbody>
										</table>
									)}
								</div>
							)}
						</div>
					);
				})}
			</div>
		</div>
	);
}
