import { useTranslation } from 'react-i18next';
import ActivityLogViewer from '../ActivityLogViewer';

export default function ActivityTab() {
	const { t } = useTranslation();

	return (
		<div className="card" style={{ height: '600px' }}>
			<ActivityLogViewer
				moduleFilter="TRANSPORT"
				showFilters={false}
				limit={50}
				title={t('transport.transportActivity')}
				compact={false}
			/>
		</div>
	);
}
