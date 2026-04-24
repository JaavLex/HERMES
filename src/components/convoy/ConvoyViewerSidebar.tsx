import { useTranslation } from 'react-i18next';
import { MapPin, Navigation, Radio, Users } from 'lucide-react';
import type { ConvoyItinerary } from '../../types/convoy';

interface Props {
	convoy: ConvoyItinerary;
}

export default function ConvoyViewerSidebar({ convoy }: Props) {
	const { t } = useTranslation();
	const phaseLines = convoy.phaseLines || [];

	return (
		<div
			style={{
				width: '320px',
				borderRight: '1px solid #e5e7eb',
				overflow: 'auto',
				padding: '16px',
				backgroundColor: '#f9fafb',
			}}
		>
			{/* Start / End Points */}
			<div style={{ marginBottom: '20px' }}>
				<h3
					style={{
						margin: '0 0 12px 0',
						fontSize: '14px',
						display: 'flex',
						alignItems: 'center',
						gap: '8px',
					}}
				>
					<MapPin size={16} /> {t('map.convoyViewer.startEndPoints')}
				</h3>
				<div
					style={{
						backgroundColor: 'white',
						borderRadius: '8px',
						padding: '12px',
						border: '1px solid #e5e7eb',
					}}
				>
					<div style={{ marginBottom: '8px' }}>
						<span style={{ color: '#16a34a', fontWeight: 'bold' }}>PEN:</span>
						<br />
						<span style={{ fontSize: '12px', color: '#666' }}>
							{convoy.pen.lat.toFixed(5)}, {convoy.pen.lng.toFixed(5)}
						</span>
					</div>
					<div>
						<span style={{ color: '#dc2626', fontWeight: 'bold' }}>PEC:</span>
						<br />
						<span style={{ fontSize: '12px', color: '#666' }}>
							{convoy.pec.lat.toFixed(5)}, {convoy.pec.lng.toFixed(5)}
						</span>
					</div>
				</div>
			</div>

			{/* Paths */}
			<div style={{ marginBottom: '20px' }}>
				<h3
					style={{
						margin: '0 0 12px 0',
						fontSize: '14px',
						display: 'flex',
						alignItems: 'center',
						gap: '8px',
					}}
				>
					<Navigation size={16} /> {t('map.convoyViewer.convoyPaths')}
				</h3>
				<div
					style={{
						backgroundColor: 'white',
						borderRadius: '8px',
						padding: '12px',
						border: '1px solid #e5e7eb',
					}}
				>
					{convoy.paths.map(path => (
						<div
							key={path.name}
							style={{
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								marginBottom: '8px',
								padding: '6px',
								borderRadius: '4px',
								backgroundColor: '#f8fafc',
							}}
						>
							<div
								style={{
									width: '24px',
									height: '4px',
									backgroundColor: path.color,
									borderRadius: '2px',
								}}
							/>
							<span style={{ fontWeight: 'bold', fontSize: '13px' }}>{path.name}</span>
							<span style={{ fontSize: '11px', color: '#666' }}>{path.description}</span>
						</div>
					))}
				</div>
			</div>

			{/* Phase Lines */}
			<div style={{ marginBottom: '20px' }}>
				<h3
					style={{
						margin: '0 0 12px 0',
						fontSize: '14px',
						display: 'flex',
						alignItems: 'center',
						gap: '8px',
					}}
				>
					<Radio size={16} /> {t('map.convoyViewer.phaseLines')} ({phaseLines.length})
				</h3>
				<div
					style={{
						backgroundColor: 'white',
						borderRadius: '8px',
						padding: '12px',
						border: '1px solid #e5e7eb',
						maxHeight: '150px',
						overflow: 'auto',
					}}
				>
					{phaseLines.map((pl, idx) => (
						<div
							key={idx}
							style={{
								fontSize: '12px',
								padding: '4px 0',
								borderBottom: idx < phaseLines.length - 1 ? '1px solid #f1f5f9' : 'none',
							}}
						>
							<span
								style={{
									backgroundColor: '#f59e0b',
									color: 'white',
									padding: '2px 6px',
									borderRadius: '3px',
									marginRight: '8px',
									fontSize: '10px',
									fontWeight: 'bold',
								}}
							>
								PL {pl.name}
							</span>
							<span style={{ color: '#666' }}>{pl.distanceFromStart.toFixed(1)} km</span>
							<span style={{ color: '#8b5cf6', marginLeft: '8px' }}>
								{pl.checkpoints.length} {t('map.convoyViewer.checkpoints')}
							</span>
						</div>
					))}
				</div>
			</div>

			{/* Rally Points */}
			<div style={{ marginBottom: '20px' }}>
				<h3
					style={{
						margin: '0 0 12px 0',
						fontSize: '14px',
						display: 'flex',
						alignItems: 'center',
						gap: '8px',
					}}
				>
					<Users size={16} /> {t('map.convoyViewer.rallyPoints')} (
					{convoy.rallyPoints.length})
				</h3>
				<div
					style={{
						backgroundColor: 'white',
						borderRadius: '8px',
						padding: '12px',
						border: '1px solid #e5e7eb',
						maxHeight: '150px',
						overflow: 'auto',
					}}
				>
					{convoy.rallyPoints.map((rp, idx) => (
						<div
							key={idx}
							style={{
								fontSize: '12px',
								padding: '4px 0',
								borderBottom:
									idx < convoy.rallyPoints.length - 1 ? '1px solid #f1f5f9' : 'none',
							}}
						>
							<span
								style={{
									backgroundColor: '#0ea5e9',
									color: 'white',
									padding: '2px 6px',
									borderRadius: '3px',
									marginRight: '8px',
									fontSize: '10px',
									fontWeight: 'bold',
								}}
							>
								{rp.name}
							</span>
							<span style={{ color: '#666' }}>{rp.distanceFromStart.toFixed(1)} km</span>
							<br />
							<span style={{ color: '#888', fontSize: '11px', marginLeft: '4px' }}>
								{rp.description}
							</span>
						</div>
					))}
				</div>
			</div>

			{/* Avoid Areas */}
			{convoy.avoidAreas.length > 0 && (
				<div>
					<h3
						style={{
							margin: '0 0 12px 0',
							fontSize: '14px',
							color: '#dc2626',
						}}
					>
						{t('map.convoyViewer.avoidAreas')} ({convoy.avoidAreas.length})
					</h3>
					<div
						style={{
							backgroundColor: '#fef2f2',
							borderRadius: '8px',
							padding: '12px',
							border: '1px solid #fecaca',
						}}
					>
						{convoy.avoidAreas.map((area, idx) => (
							<div key={idx} style={{ fontSize: '12px', marginBottom: '4px' }}>
								<strong>{area.name}</strong>: {area.reason}
							</div>
						))}
					</div>
				</div>
			)}
		</div>
	);
}
