import { useTranslation } from 'react-i18next';
import type { PlanningStep } from '../../hooks/convoy/useConvoyPlanner';

const STEPS: PlanningStep[] = ['points', 'avoid', 'generate', 'review'];

interface Props {
	planningStep: PlanningStep;
}

export default function ConvoyPlannerStepIndicator({ planningStep }: Props) {
	const { t } = useTranslation();

	const stepLabels = [
		t('map.convoyPlanner.step1'),
		t('map.convoyPlanner.step2'),
		t('map.convoyPlanner.step3'),
		t('map.convoyPlanner.step4'),
	];

	const currentIndex = STEPS.indexOf(planningStep);
	const progressPercent = (currentIndex / (STEPS.length - 1)) * 80;

	return (
		<div
			style={{
				padding: '16px 20px',
				borderBottom: '1px solid #e5e7eb',
				backgroundColor: 'white',
			}}
		>
			<div
				style={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					position: 'relative',
				}}
			>
				{/* Progress line background */}
				<div
					style={{
						position: 'absolute',
						top: '50%',
						left: '10%',
						right: '10%',
						height: '3px',
						backgroundColor: '#e5e7eb',
						transform: 'translateY(-50%)',
						zIndex: 0,
					}}
				/>
				{/* Progress line filled */}
				<div
					style={{
						position: 'absolute',
						top: '50%',
						left: '10%',
						width: `${progressPercent}%`,
						height: '3px',
						backgroundColor: '#4b5320',
						transform: 'translateY(-50%)',
						zIndex: 1,
						transition: 'width 0.3s ease',
					}}
				/>

				{STEPS.map((step, idx) => {
					const isCompleted = idx < currentIndex;
					const isCurrent = step === planningStep;

					return (
						<div
							key={step}
							style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 2, flex: 1 }}
						>
							<div
								style={{
									width: '32px',
									height: '32px',
									borderRadius: '50%',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									fontSize: '14px',
									fontWeight: 'bold',
									backgroundColor: isCurrent || isCompleted ? '#4b5320' : 'white',
									color: isCurrent || isCompleted ? 'white' : '#9ca3af',
									border: `3px solid ${isCurrent || isCompleted ? '#4b5320' : '#d1d5db'}`,
									boxShadow: isCurrent ? '0 0 0 4px rgba(75, 83, 32, 0.2)' : 'none',
									transition: 'all 0.3s ease',
								}}
							>
								{isCompleted ? '✓' : idx + 1}
							</div>
							<span
								style={{
									marginTop: '6px',
									fontSize: '11px',
									fontWeight: isCurrent ? '600' : '400',
									color: isCurrent || isCompleted ? '#4b5320' : '#9ca3af',
									transition: 'all 0.3s ease',
								}}
							>
								{stepLabels[idx]}
							</span>
						</div>
					);
				})}
			</div>
		</div>
	);
}
