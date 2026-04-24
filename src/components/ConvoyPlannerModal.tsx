/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ConvoyItinerary } from '../types/convoy';
import { useConvoyPlanner } from '../hooks/convoy/useConvoyPlanner';
import ConvoyPlannerHeader from './convoy/ConvoyPlannerHeader';
import ConvoyPlannerStepIndicator from './convoy/ConvoyPlannerStepIndicator';
import ConvoyPlannerMap from './convoy/ConvoyPlannerMap';
import ConvoyStepPoints from './convoy/ConvoyStepPoints';
import ConvoyStepAvoid from './convoy/ConvoyStepAvoid';
import ConvoyStepGenerate from './convoy/ConvoyStepGenerate';
import ConvoyStepReview from './convoy/ConvoyStepReview';

// Inject pulse animation once
const pulseStyle = document.createElement('style');
pulseStyle.textContent = `
  @keyframes convoy-pulse {
    0%, 100% { opacity: 1; transform: translateX(-50%) scale(1); }
    50% { opacity: 0.8; transform: translateX(-50%) scale(1.02); }
  }
  .convoy-pulse {
    animation: convoy-pulse 1.5s ease-in-out infinite;
  }
`;
if (!document.querySelector('style[data-convoy-planner]')) {
	pulseStyle.setAttribute('data-convoy-planner', 'true');
	document.head.appendChild(pulseStyle);
}

interface Props {
	isOpen: boolean;
	onClose: () => void;
	existingPoints?: Array<{
		id: string;
		name: string;
		lat: number;
		lng: number;
		type: string;
	}>;
	onItineraryCreated?: (itinerary: ConvoyItinerary) => void;
}

export default function ConvoyPlannerModal({
	isOpen,
	onClose,
	existingPoints = [],
	onItineraryCreated,
}: Props) {
	const planner = useConvoyPlanner(isOpen, existingPoints);

	if (!isOpen) return null;

	return (
		<div
			className="convoy-modal-overlay"
			style={{
				position: 'fixed',
				top: 0, left: 0, right: 0, bottom: 0,
				backgroundColor: 'rgba(0,0,0,0.7)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				zIndex: 10000,
			}}
		>
			<div
				className="convoy-modal-content"
				style={{
					backgroundColor: 'white',
					borderRadius: '12px',
					width: '95vw',
					maxWidth: '1400px',
					height: '90vh',
					maxHeight: '900px',
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden',
					position: 'relative',
				}}
			>
				<ConvoyPlannerHeader onClose={onClose} />

				<div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
					{/* Left panel */}
					<div
						style={{
							width: '350px',
							borderRight: '1px solid #e5e7eb',
							display: 'flex',
							flexDirection: 'column',
							backgroundColor: '#f9fafb',
						}}
					>
						<ConvoyPlannerStepIndicator planningStep={planner.planningStep} />

						<div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
							{planner.planningStep === 'points' && <ConvoyStepPoints planner={planner} />}
							{planner.planningStep === 'avoid' && <ConvoyStepAvoid planner={planner} />}
							{planner.planningStep === 'generate' && <ConvoyStepGenerate planner={planner} />}
							{planner.planningStep === 'review' && (
								<ConvoyStepReview
									planner={planner}
									onItineraryCreated={onItineraryCreated}
									onClose={onClose}
								/>
							)}
						</div>
					</div>

					{/* Right panel — Map */}
					<ConvoyPlannerMap planner={planner} />
				</div>
			</div>
		</div>
	);
}
