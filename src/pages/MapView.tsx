import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import LeafletMap from '../components/LeafletMap';
import RouteViewerModal from '../components/RouteViewerModal';
import RoutePlannerModal from '../components/RoutePlannerModal';
import ConvoyPlannerModal from '../components/ConvoyPlannerModal';
import ConvoyViewerModal from '../components/ConvoyViewerModal';
import RouteGenerationModal from '../components/RouteGenerationModal';
import MapToolbar from '../components/map/MapToolbar';
import MobileHeader from '../components/map/MobileHeader';
import PointEditor from '../components/map/PointEditor';
import PointsPanel from '../components/map/PointsPanel';
import RoutesPanel from '../components/map/RoutesPanel';
import ConvoysPanel from '../components/map/ConvoysPanel';
import { useMapData } from '../hooks/map/useMapData';
import { usePointManagement } from '../hooks/map/usePointManagement';
import { useRouteLayers } from '../hooks/map/useRouteLayers';
import { useRouteGeneration } from '../hooks/map/useRouteGeneration';
import { useMediaQuery } from '../hooks/useMediaQuery';
import type { Route } from '../types/route';
import type { ConvoyItinerary } from '../types/convoy';

export default function MapView() {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const [showMap, setShowMap] = useState(false);
	const [showPointsList, setShowPointsList] = useState(false);
	const [selectedLogPoint, setSelectedLogPoint] = useState('');
	const [selectedILT, setSelectedILT] = useState('');
	const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
	const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
	const [isConvoyPlannerOpen, setIsConvoyPlannerOpen] = useState(false);
	const [selectedConvoy, setSelectedConvoy] = useState<ConvoyItinerary | null>(null);
	const [isConvoyViewerOpen, setIsConvoyViewerOpen] = useState(false);

	const { points, routes, convoys, setRoutes, fetchRoutes, addPoint, removePoint, removeRoute, addConvoy, removeConvoy } = useMapData();
	const pointMgmt = usePointManagement({ points, addPoint, removePoint });
	const { sortedGroupEntries, pairTypeCounts, formatRouteDate } = useRouteLayers(routes);
	const routeGen = useRouteGeneration({
		selectedLogPoint,
		selectedILT,
		onRoutesAdded: newRoutes => setRoutes(prev => [...prev, ...newRoutes]),
		fetchRoutes,
	});

	const logPoints = points.filter(p => p.type === 'LOG_POINT');
	const ilts = points.filter(p => p.type === 'ILT');

	const handleConvoyCreated = async (convoy: ConvoyItinerary) => {
		try { await addConvoy(convoy); } catch (error) { console.error('Error saving convoy:', error); }
	};

	const handleDeleteConvoy = async (id: string) => {
		if (!confirm(t('map.confirmDeleteConvoy'))) return;
		await removeConvoy(id);
	};

	return (
		<div className="page-container">
			<div className="page-header">
				<div>
					<h1>{t('map.title')}</h1>
					<p className="cell-muted">{t('map.subtitle')}</p>
				</div>
			</div>

			{isMobile && (
				<MobileHeader
					showMap={showMap}
					setShowMap={setShowMap}
					showPointsList={showPointsList}
					setShowPointsList={setShowPointsList}
				/>
			)}

			{isMobile && showPointsList && (
				<PointsPanel points={points} isMobile onDeletePoint={pointMgmt.handleDeletePoint} />
			)}

			{(!isMobile || showMap) && (
				<div
					className="map-container"
					style={{
						height: isMobile ? '50vh' : 'clamp(300px, 50vh, 600px)',
						marginBottom: '20px',
					}}
				>
					<LeafletMap
						points={points}
						isAddingPoint={pointMgmt.isAddingPoint && !pointMgmt.useSwissCoords}
						onMapClick={pointMgmt.handleMapClick}
					/>
				</div>
			)}

			{!isMobile && (
				<PointEditor
					newPointName={pointMgmt.newPointName}
					setNewPointName={pointMgmt.setNewPointName}
					newPointType={pointMgmt.newPointType}
					setNewPointType={pointMgmt.setNewPointType}
					isAddingPoint={pointMgmt.isAddingPoint}
					setIsAddingPoint={pointMgmt.setIsAddingPoint}
					useSwissCoords={pointMgmt.useSwissCoords}
					setUseSwissCoords={pointMgmt.setUseSwissCoords}
					swissEast={pointMgmt.swissEast}
					setSwissEast={pointMgmt.setSwissEast}
					swissNorth={pointMgmt.swissNorth}
					setSwissNorth={pointMgmt.setSwissNorth}
					onAddSwissPoint={pointMgmt.handleAddSwissPoint}
					onSwissCoordPaste={pointMgmt.handleSwissCoordPaste}
				/>
			)}

			{!isMobile && showPointsList && (
				<PointsPanel points={points} onDeletePoint={pointMgmt.handleDeletePoint} />
			)}

			{!isMobile && (
				<MapToolbar
					showPointsList={showPointsList}
					setShowPointsList={setShowPointsList}
					selectedLogPoint={selectedLogPoint}
					setSelectedLogPoint={setSelectedLogPoint}
					selectedILT={selectedILT}
					setSelectedILT={setSelectedILT}
					logPoints={logPoints}
					ilts={ilts}
					isGeneratingRoutes={routeGen.isGeneratingRoutes}
					onGenerateRoutes={routeGen.openRoutePlanner}
					onOpenConvoyPlanner={() => setIsConvoyPlannerOpen(true)}
				/>
			)}

			<RoutesPanel
				routes={routes}
				sortedGroupEntries={sortedGroupEntries}
				pairTypeCounts={pairTypeCounts}
				isMobile={isMobile}
				formatRouteDate={formatRouteDate}
				onViewRoute={route => { setSelectedRoute(route); setIsRouteModalOpen(true); }}
				onDeleteRoute={removeRoute}
			/>

			<ConvoysPanel
				convoys={convoys}
				isMobile={isMobile}
				onViewConvoy={convoy => { setSelectedConvoy(convoy); setIsConvoyViewerOpen(true); }}
				onDeleteConvoy={handleDeleteConvoy}
			/>

			{!isMobile && pointMgmt.isAddingPoint && !pointMgmt.useSwissCoords && (
				<div className="panel">
					<div className="panel-head">
						<h3>{t('map.addNewPoint')}</h3>
					</div>
					<div className="panel-body">
						<p>
							{t('map.clickMapToPlace')} {t(`map.pointTypes.${pointMgmt.newPointType}`)}{' '}
							{t('map.pointNamed')} "{pointMgmt.newPointName}"
						</p>
					</div>
				</div>
			)}

			{!isMobile && (
				<>
					<RouteViewerModal
						isOpen={isRouteModalOpen}
						onClose={() => setIsRouteModalOpen(false)}
						route={selectedRoute}
					/>
					<RoutePlannerModal
						isOpen={routeGen.isRoutePlannerOpen}
						onClose={() => routeGen.setIsRoutePlannerOpen(false)}
						points={points}
						logPointId={selectedLogPoint}
						iltId={selectedILT}
						onGenerateRoutes={routeGen.handleGenerateRoutesWithConstraints}
					/>
					<ConvoyPlannerModal
						isOpen={isConvoyPlannerOpen}
						onClose={() => setIsConvoyPlannerOpen(false)}
						existingPoints={points}
						onItineraryCreated={handleConvoyCreated}
					/>
					<ConvoyViewerModal
						isOpen={isConvoyViewerOpen}
						onClose={() => setIsConvoyViewerOpen(false)}
						convoy={selectedConvoy}
					/>
					<RouteGenerationModal
						isOpen={routeGen.isRouteGenModalOpen}
						onClose={routeGen.handleRouteGenModalClose}
						onConfirm={routeGen.handleRouteGenModalConfirm}
					/>
				</>
			)}
		</div>
	);
}
