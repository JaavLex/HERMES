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
		<div className="panel">
			<div className="panel-head">
				<h3>{t('map.generatedRoutes')}</h3>
				<span className="cell-muted">
					{routes.length} {t('map.routesCount')} &middot;{' '}
					{sortedGroupEntries.length} {t('map.groupsCount')}
				</span>
			</div>

			<div className="panel-body">
				{sortedGroupEntries.map(([key, group]) => {
					const ptKey = `${group.fromPoint}→${group.toPoint}|${group.routeType}`;
					if (!pairTypeIndexes[ptKey]) pairTypeIndexes[ptKey] = 1;
					const currentIndex = pairTypeIndexes[ptKey]++;

					const isExpanded = expandedGroups.has(key);
					const hasDuplicates = group.routes.length > 1;

					const typeLabel =
						group.routeType === 'PRIMARY'
							? t('map.routeTypes.PRIMARY')
							: group.routeType === 'DECOY'
							? t('map.routeTypes.DECOY')
							: t('map.routeTypes.WAITING_LOOP');

					const typeBadgeClass =
						group.routeType === 'PRIMARY' ? 'is-ok'
						: group.routeType === 'DECOY' ? 'is-danger'
						: 'is-info';

					const displayName = `${group.fromPoint} → ${group.toPoint}${
						pairTypeCounts[ptKey] > 1 ? ` #${currentIndex}` : ''
					}`;

					return (
						<div
							key={key}
							className="panel"
							style={{ marginBottom: '12px', overflow: 'hidden' }}
						>
							<div
								onClick={() => toggleGroup(key)}
								className="panel-head"
								style={{ cursor: 'pointer', userSelect: 'none', flexWrap: 'wrap' }}
							>
								{isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
								<span className={`status-badge ${typeBadgeClass}`} style={{ flexShrink: 0 }}>
									{typeLabel}
								</span>
								<strong style={{ flex: 1, minWidth: isMobile ? '100px' : 'auto', wordBreak: 'break-word' }}>
									{displayName}
								</strong>
								<span className="chip" style={{ flexShrink: 0 }}>
									{group.routes.length}{' '}
									{group.routes.length === 1
										? t('map.routeSingular')
										: t('map.routePlural')}
								</span>
							</div>

							{isExpanded && (
								<div style={{ overflowX: 'auto' }}>
									{isMobile ? (
										<div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
											{group.routes.map((route, idx) => (
												<div key={route.id} className="panel">
													<div className="panel-head">
														<strong>
															{route.name}
															{hasDuplicates && (
																<span className="cell-muted" style={{ marginLeft: '4px' }}>
																	#{idx + 1}
																</span>
															)}
														</strong>
														<span className="cell-muted">{formatRouteDate(route.createdAt)}</span>
													</div>
													<div className="panel-body filter-row">
														<button
															className="btn btn-primary btn-sm"
															onClick={() => printRouteUtil(route, t)}
														>
															<Printer size={12} /> {t('common.print')}
														</button>
														<button
															className="btn btn-ghost btn-sm"
															onClick={() => exportRoute(route.id, 'geojson')}
														>
															<Download size={12} /> GeoJSON
														</button>
														<button
															className="btn btn-ghost btn-sm"
															onClick={() => exportRoute(route.id, 'gpx')}
														>
															<Download size={12} /> GPX
														</button>
													</div>
												</div>
											))}
										</div>
									) : (
										<table className="data-table">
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
																<span className="cell-muted" style={{ marginLeft: '4px' }}>
																	#{idx + 1}
																</span>
															)}
														</td>
														<td>
															<span
																className={`status-badge ${
																	route.type === 'PRIMARY' ? 'is-ok'
																	: route.type === 'DECOY' ? 'is-danger'
																	: 'is-info'
																}`}
															>
																{route.type}
															</span>
														</td>
														<td className="cell-muted">
															{formatRouteDate(route.createdAt)}
														</td>
														<td>
															<div className="filter-row">
																<button
																	className="btn btn-primary btn-sm"
																	onClick={() => onViewRoute(route)}
																	title={t('map.view')}
																>
																	<Eye size={12} /> {t('map.view')}
																</button>
																<button
																	className="btn btn-ghost btn-sm"
																	onClick={() => exportRoute(route.id, 'geojson')}
																>
																	<Download size={12} /> GeoJSON
																</button>
																<button
																	className="btn btn-ghost btn-sm"
																	onClick={() => exportRoute(route.id, 'gpx')}
																>
																	<Download size={12} /> GPX
																</button>
																<button
																	className="btn btn-danger btn-icon btn-sm"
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
