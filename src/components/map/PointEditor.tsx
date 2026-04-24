import { useTranslation } from 'react-i18next';
import { Plus, MapPin } from 'lucide-react';
import type { MapPointType } from '../../types/route';

interface PointEditorProps {
	newPointName: string;
	setNewPointName: (v: string) => void;
	newPointType: MapPointType;
	setNewPointType: (v: MapPointType) => void;
	isAddingPoint: boolean;
	setIsAddingPoint: (v: boolean) => void;
	useSwissCoords: boolean;
	setUseSwissCoords: (v: boolean) => void;
	swissEast: string;
	setSwissEast: (v: string) => void;
	swissNorth: string;
	setSwissNorth: (v: string) => void;
	onAddSwissPoint: () => void;
	onSwissCoordPaste: (e: React.ClipboardEvent<HTMLInputElement>) => void;
}

export default function PointEditor({
	newPointName,
	setNewPointName,
	newPointType,
	setNewPointType,
	isAddingPoint,
	setIsAddingPoint,
	useSwissCoords,
	setUseSwissCoords,
	swissEast,
	setSwissEast,
	swissNorth,
	setSwissNorth,
	onAddSwissPoint,
	onSwissCoordPaste,
}: PointEditorProps) {
	const { t } = useTranslation();

	return (
		<div className="map-controls">
			<div
				style={{
					display: 'flex',
					gap: '12px',
					alignItems: 'center',
					flexWrap: 'wrap',
				}}
			>
				<div
					className="add-point-mode-selector"
					style={{
						display: 'flex',
						gap: '12px',
						alignItems: 'center',
						border: '1px solid #d1d5db',
						padding: '8px 12px',
						borderRadius: '6px',
						backgroundColor: '#f9fafb',
					}}
				>
					<span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>
						{t('map.addPointMode')}:
					</span>
					<label
						style={{
							display: 'flex',
							alignItems: 'center',
							gap: '6px',
							fontSize: '13px',
							cursor: 'pointer',
						}}
					>
						<input
							type="radio"
							checked={!useSwissCoords}
							onChange={() => setUseSwissCoords(false)}
						/>
						{t('map.mapClick')}
					</label>
					<label
						style={{
							display: 'flex',
							alignItems: 'center',
							gap: '6px',
							fontSize: '13px',
							cursor: 'pointer',
						}}
					>
						<input
							type="radio"
							checked={useSwissCoords}
							onChange={() => setUseSwissCoords(true)}
						/>
						{t('map.swissCoordinates')}
					</label>
				</div>
			</div>

			{!useSwissCoords ? (
				<div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
					<input
						type="text"
						placeholder={t('map.pointName')}
						value={newPointName}
						onChange={e => setNewPointName(e.target.value)}
						className="form-input"
						style={{ width: '150px' }}
					/>
					<select
						value={newPointType}
						onChange={e => setNewPointType(e.target.value as MapPointType)}
						className="form-select"
						style={{ width: '120px' }}
					>
						<option value="EARL">{t('map.pointTypes.EARL')}</option>
						<option value="LOG_POINT">{t('map.pointTypes.LOG_POINT')}</option>
						<option value="ILT">{t('map.pointTypes.ILT')}</option>
						<option value="FAKE_ILT">{t('map.pointTypes.FAKE_ILT')}</option>
					</select>
					<button
						className={`btn ${isAddingPoint ? 'btn-warning' : 'btn-primary'}`}
						onClick={() => setIsAddingPoint(!isAddingPoint)}
					>
						<Plus size={16} />
						{isAddingPoint ? t('map.cancelAdd') : t('map.addPoint')}
					</button>
				</div>
			) : (
				<div
					style={{
						display: 'flex',
						gap: '12px',
						alignItems: 'center',
						flexWrap: 'wrap',
					}}
				>
					<input
						type="text"
						placeholder={t('map.pointName')}
						value={newPointName}
						onChange={e => setNewPointName(e.target.value)}
						className="form-input"
						style={{ width: '150px' }}
					/>
					<select
						value={newPointType}
						onChange={e => setNewPointType(e.target.value as MapPointType)}
						className="form-select"
						style={{ width: '120px' }}
					>
						<option value="EARL">{t('map.pointTypes.EARL')}</option>
						<option value="LOG_POINT">{t('map.pointTypes.LOG_POINT')}</option>
						<option value="ILT">{t('map.pointTypes.ILT')}</option>
						<option value="FAKE_ILT">{t('map.pointTypes.FAKE_ILT')}</option>
					</select>
					<input
						type="text"
						placeholder={t('map.swissEastPlaceholder')}
						value={swissEast}
						onChange={e => setSwissEast(e.target.value)}
						onPaste={onSwissCoordPaste}
						className="form-input"
						style={{ width: '180px' }}
					/>
					<input
						type="text"
						placeholder={t('map.swissNorthPlaceholder')}
						value={swissNorth}
						onChange={e => setSwissNorth(e.target.value)}
						onPaste={onSwissCoordPaste}
						className="form-input"
						style={{ width: '180px' }}
					/>
					<button className="btn btn-success" onClick={onAddSwissPoint}>
						<MapPin size={16} />
						{t('map.addSwissPoint')}
					</button>
				</div>
			)}
		</div>
	);
}
