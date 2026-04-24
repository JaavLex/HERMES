import { useTranslation } from 'react-i18next';
import { List, Route, Truck } from 'lucide-react';
import type { MapPoint } from '../../types/route';

interface MapToolbarProps {
	showPointsList: boolean;
	setShowPointsList: (v: boolean) => void;
	selectedLogPoint: string;
	setSelectedLogPoint: (v: string) => void;
	selectedILT: string;
	setSelectedILT: (v: string) => void;
	logPoints: MapPoint[];
	ilts: MapPoint[];
	isGeneratingRoutes: boolean;
	onGenerateRoutes: () => void;
	onOpenConvoyPlanner: () => void;
}

export default function MapToolbar({
	showPointsList,
	setShowPointsList,
	selectedLogPoint,
	setSelectedLogPoint,
	selectedILT,
	setSelectedILT,
	logPoints,
	ilts,
	isGeneratingRoutes,
	onGenerateRoutes,
	onOpenConvoyPlanner,
}: MapToolbarProps) {
	const { t } = useTranslation();

	return (
		<div className="card" style={{ marginTop: '16px', padding: '16px' }}>
			<div
				style={{
					display: 'flex',
					gap: '12px',
					alignItems: 'center',
					flexWrap: 'wrap',
				}}
			>
				<button
					className="btn btn-secondary"
					onClick={() => setShowPointsList(!showPointsList)}
				>
					<List size={16} />
					{showPointsList ? t('map.hidePointsList') : t('map.showPointsList')}
				</button>

				<div
					style={{
						borderLeft: '2px solid #4a5d23',
						height: '30px',
						margin: '0 4px',
					}}
				/>

				<strong style={{ marginRight: '4px' }}>{t('map.generateRoutes')}:</strong>
				<select
					value={selectedLogPoint}
					onChange={e => setSelectedLogPoint(e.target.value)}
					className="form-select"
					style={{ width: '180px' }}
				>
					<option value="">{t('map.selectLogPoint')}</option>
					{logPoints.map(point => (
						<option key={point.id} value={point.id}>
							{point.name}
						</option>
					))}
				</select>
				<span style={{ fontWeight: 'bold' }}>→</span>
				<select
					value={selectedILT}
					onChange={e => setSelectedILT(e.target.value)}
					className="form-select"
					style={{ width: '180px' }}
				>
					<option value="">{t('map.selectILT')}</option>
					{ilts.map(point => (
						<option key={point.id} value={point.id}>
							{point.name}
						</option>
					))}
				</select>
				<button
					className="btn btn-success"
					onClick={onGenerateRoutes}
					disabled={!selectedLogPoint || !selectedILT || isGeneratingRoutes}
					style={{ marginLeft: '8px' }}
				>
					<Route size={16} />
					{isGeneratingRoutes ? t('map.generatingRoutes') : t('map.planSmartRoutes')}
				</button>

				<div
					style={{
						borderLeft: '2px solid #4a5d23',
						height: '30px',
						margin: '0 16px',
					}}
				/>

				<button
					className="btn btn-primary"
					onClick={onOpenConvoyPlanner}
					style={{ backgroundColor: '#1e3a5f', borderColor: '#1e3a5f' }}
				>
					<Truck size={16} />
					{t('map.convoyItineraryPlanner')}
				</button>
			</div>
		</div>
	);
}
