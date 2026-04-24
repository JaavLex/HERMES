import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import {
	Calendar as CalendarIcon,
	ChevronLeft,
	ChevronRight,
	Plus,
	Printer,
} from 'lucide-react';
import { getDateFnsLocale } from '../../i18n';
import type { ViewMode } from '../../types/calendar';
import { useMediaQuery } from '../../hooks/useMediaQuery';

interface CalendarHeaderProps {
	viewMode: ViewMode;
	currentDate: Date;
	weekStart: Date;
	weekEnd: Date;
	onNavigate: (dir: 'prev' | 'next') => void;
	onToday: () => void;
	onNewEvent: () => void;
	onPrint: () => void;
	onViewChange: (mode: ViewMode) => void;
}

export default function CalendarHeader({
	viewMode,
	currentDate,
	weekStart,
	weekEnd,
	onNavigate,
	onToday,
	onNewEvent,
	onPrint,
	onViewChange,
}: CalendarHeaderProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const dateLabel =
		viewMode === 'week'
			? isMobile
				? `${format(weekStart, 'd MMM', { locale: getDateFnsLocale() })} - ${format(weekEnd, 'd MMM yy', { locale: getDateFnsLocale() })}`
				: `${format(weekStart, 'MMM d', { locale: getDateFnsLocale() })} - ${format(weekEnd, 'MMM d, yyyy', { locale: getDateFnsLocale() })}`
			: isMobile
			? format(currentDate, 'd MMM yyyy', { locale: getDateFnsLocale() })
			: format(currentDate, 'MMMM d, yyyy', { locale: getDateFnsLocale() });

	return (
		<>
			<div
				className="cal-header no-print"
				style={{
					flexDirection: isMobile ? 'column' : 'row',
					gap: isMobile ? '12px' : undefined,
					padding: isMobile ? '12px' : undefined,
				}}
			>
				<div
					className="cal-header-left"
					style={{
						width: isMobile ? '100%' : undefined,
						justifyContent: isMobile ? 'center' : undefined,
					}}
				>
					<CalendarIcon size={isMobile ? 24 : 28} />
					<h1 style={{ fontSize: isMobile ? '20px' : undefined }}>
						{t('calendar.title')}
					</h1>
				</div>
				<div
					className="cal-header-right"
					style={{
						width: isMobile ? '100%' : undefined,
						flexDirection: isMobile ? 'column' : 'row',
						gap: isMobile ? '8px' : undefined,
					}}
				>
					<div
						className="cal-view-toggle"
						style={{ width: isMobile ? '100%' : undefined }}
					>
						<button
							className={viewMode === 'day' ? 'active' : ''}
							onClick={() => onViewChange('day')}
							style={{ flex: isMobile ? 1 : undefined, fontSize: isMobile ? '13px' : undefined }}
						>
							{t('calendar.day')}
						</button>
						<button
							className={viewMode === 'week' ? 'active' : ''}
							onClick={() => onViewChange('week')}
							style={{ flex: isMobile ? 1 : undefined, fontSize: isMobile ? '13px' : undefined }}
						>
							{t('calendar.week')}
						</button>
					</div>
					<div style={{ display: 'flex', gap: '8px', width: isMobile ? '100%' : undefined }}>
						{!isMobile && (
							<button className="btn btn-secondary" onClick={onPrint}>
								<Printer size={18} />
								Print
							</button>
						)}
						<button
							className="btn btn-primary"
							onClick={onNewEvent}
							style={{
								flex: isMobile ? 1 : undefined,
								fontSize: isMobile ? '13px' : undefined,
								padding: isMobile ? '10px' : undefined,
							}}
						>
							<Plus size={isMobile ? 16 : 18} />
							{isMobile ? 'New' : t('calendar.newEvent')}
						</button>
					</div>
				</div>
			</div>

			<div
				className="cal-nav no-print"
				style={{ padding: isMobile ? '10px 12px' : undefined, gap: isMobile ? '8px' : undefined }}
			>
				<button
					onClick={() => onNavigate('prev')}
					className="cal-nav-btn"
					style={{ padding: isMobile ? '6px 10px' : undefined }}
				>
					<ChevronLeft size={isMobile ? 20 : 24} />
				</button>
				<div
					className="cal-current-date"
					style={{ fontSize: isMobile ? '13px' : undefined, padding: isMobile ? '6px 10px' : undefined }}
				>
					{dateLabel}
				</div>
				<button
					onClick={() => onNavigate('next')}
					className="cal-nav-btn"
					style={{ padding: isMobile ? '6px 10px' : undefined }}
				>
					<ChevronRight size={isMobile ? 20 : 24} />
				</button>
				<button
					onClick={onToday}
					className="cal-today-btn"
					style={{ fontSize: isMobile ? '12px' : undefined, padding: isMobile ? '6px 12px' : undefined }}
				>
					{t('calendar.today')}
				</button>
			</div>
		</>
	);
}
