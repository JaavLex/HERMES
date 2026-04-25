import { useTranslation } from 'react-i18next';
import { useConvoyViewer } from '../hooks/convoy/useConvoyViewer';
import ConvoyViewerHeader from './convoy/ConvoyViewerHeader';
import ConvoyViewerSidebar from './convoy/ConvoyViewerSidebar';
import ConvoyViewerMap from './convoy/ConvoyViewerMap';
import { printConvoyItinerary, exportConvoyToGeoJSON } from '../utils/print/convoyViewerPrint';
import type { ConvoyItinerary } from '../types/domain';

interface Props {
	isOpen: boolean;
	onClose: () => void;
	convoy: ConvoyItinerary | null;
}

export default function ConvoyViewerModal({ isOpen, onClose, convoy }: Props) {
	const { t } = useTranslation();
	const { createdDate } = useConvoyViewer(convoy);

	if (!isOpen || !convoy) return null;

	return (
		<div
			style={{
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				bottom: 0,
				backgroundColor: 'rgba(0, 0, 0, 0.5)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				zIndex: 1000,
			}}
		>
			<div
				style={{
					backgroundColor: 'white',
					borderRadius: '12px',
					width: '95vw',
					height: '90vh',
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden',
				}}
			>
				<ConvoyViewerHeader
					convoy={convoy}
					createdDate={createdDate}
					onClose={onClose}
					onPrint={() => printConvoyItinerary(convoy, t)}
					onExport={() => exportConvoyToGeoJSON(convoy)}
				/>

				<div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
					<ConvoyViewerSidebar convoy={convoy} />
					<ConvoyViewerMap convoy={convoy} isOpen={isOpen} />
				</div>
			</div>
		</div>
	);
}
