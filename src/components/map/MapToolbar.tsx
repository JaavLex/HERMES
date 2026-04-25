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
		<div className="panel" style={{ marginTop: '16px' }}>
			<div className="panel-body filter-row">
				<button
					className="btn btn-ghost btn-sm"
					onClick={() => setShowPointsList(!showPointsList)}
				>
					<List size={16} />
					{showPointsList ? t('map.hidePointsList') : t('map.showPointsList')}
				</button>

				<span className="uppercase-label">{t('map.generateRoutes')}</span>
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
				<span>→</span>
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
					className="btn btn-primary btn-sm"
					onClick={onGenerateRoutes}
					disabled={!selectedLogPoint || !selectedILT || isGeneratingRoutes}
				>
					<Route size={16} />
					{isGeneratingRoutes ? t('map.generatingRoutes') : t('map.planSmartRoutes')}
				</button>

				<button
					className="btn btn-primary"
					onClick={onOpenConvoyPlanner}
				>
					<Truck size={16} />
					{t('map.convoyItineraryPlanner')}
				</button>
			</div>
		</div>
	);
}
