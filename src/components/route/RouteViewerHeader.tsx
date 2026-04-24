import { useTranslation } from 'react-i18next';
import { X, Navigation, Clock, Route as RouteIcon } from 'lucide-react';
import type { Route } from '../../types/route';

interface Props {
	route: Route;
	distance: number;
	estimatedMinutes: number;
	onClose: () => void;
}

function getRouteTypeColor(type: string): string {
	switch (type) {
		case 'PRIMARY':
			return '#22c55e';
		case 'WAITING_LOOP':
			return '#f59e0b';
		case 'DECOY':
			return '#ef4444';
		default:
			return '#6b7280';
	}
}

export default function RouteViewerHeader({ route, distance, estimatedMinutes, onClose }: Props) {
	const { t } = useTranslation();

	return (
		<div
			className="modal-header"
			style={{
				padding: '20px',
				borderBottom: '1px solid #e5e7eb',
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'center',
			}}
		>
			<div>
				<h2
					style={{
						margin: 0,
						color: '#1f2937',
						fontSize: '24px',
						fontWeight: 'bold',
					}}
				>
					<RouteIcon size={24} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
					{route.name}
				</h2>
				<div
					style={{
						display: 'flex',
						alignItems: 'center',
						gap: '16px',
						marginTop: '8px',
					}}
				>
					<span
						className={`status route-type-badge ${
							route.type === 'PRIMARY'
								? 'status-operational'
								: route.type === 'DECOY'
								? 'status-repair'
								: 'status-present'
						}`}
						style={{ backgroundColor: getRouteTypeColor(route.type) }}
					>
						{t(`map.routeTypes.${route.type}`)}
					</span>
					<span style={{ color: '#6b7280', fontSize: '14px' }}>
						<Navigation size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
						{distance.toFixed(1)} km
					</span>
					<span style={{ color: '#6b7280', fontSize: '14px' }}>
						<Clock size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
						~{estimatedMinutes} min ({t('map.routeViewer.convoySpeed')})
					</span>
				</div>
			</div>
			<button
				className="close-button"
				onClick={onClose}
				style={{
					background: 'none',
					border: 'none',
					cursor: 'pointer',
					padding: '8px',
					borderRadius: '4px',
					color: '#6b7280',
				}}
				onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
				onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
			>
				<X size={24} />
			</button>
		</div>
	);
}
