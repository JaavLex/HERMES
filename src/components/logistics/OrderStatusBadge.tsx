import { useTranslation } from 'react-i18next';
import { CheckCircle, Clock } from 'lucide-react';
import type { OrderStatus } from '../../types/logistics';

interface Props {
	status: OrderStatus;
	size?: 'sm' | 'md';
}

export default function OrderStatusBadge({ status, size = 'md' }: Props) {
	const { t } = useTranslation();
	const isDelivered = status === 'DELIVERED';
	const fontSize = size === 'sm' ? '10px' : '11px';
	const iconSize = size === 'sm' ? 10 : 12;

	return (
		<span
			style={{
				fontSize,
				padding: size === 'sm' ? '3px 8px' : '4px 10px',
				background: isDelivered ? 'var(--success)' : 'var(--warning)',
				color: 'white',
				borderRadius: '12px',
				fontWeight: 'bold',
				display: 'inline-flex',
				alignItems: 'center',
				gap: '4px',
			}}
		>
			{isDelivered ? <CheckCircle size={iconSize} /> : <Clock size={iconSize} />}
			{isDelivered ? t('orders.status.delivered') : t('orders.status.pending')}
		</span>
	);
}
