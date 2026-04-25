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
			<div className="page-header no-print">
				<div>
					<div className="crumb"><CalendarIcon size={12} /> {t('calendar.title')}</div>
					<h1>{dateLabel}</h1>
				</div>
				<div className="page-header-actions">
					<div className="section-tabs">
						<button
							className={`btn btn-sm ${viewMode === 'day' ? 'btn-primary' : 'btn-ghost'}`}
							onClick={() => onViewChange('day')}
						>
							{t('calendar.day')}
						</button>
						<button
							className={`btn btn-sm ${viewMode === 'week' ? 'btn-primary' : 'btn-ghost'}`}
							onClick={() => onViewChange('week')}
						>
							{t('calendar.week')}
						</button>
					</div>
					{!isMobile && (
						<button className="btn btn-ghost btn-sm" onClick={onPrint}>
							<Printer size={16} /> Print
						</button>
					)}
					<button className="btn btn-primary btn-sm" onClick={onNewEvent}>
						<Plus size={16} /> {t('calendar.newEvent')}
					</button>
				</div>
			</div>

			<div className="cal-nav no-print">
				<button onClick={() => onNavigate('prev')} className="btn btn-ghost btn-icon btn-sm">
					<ChevronLeft size={20} />
				</button>
				<div className="cal-current-date">{dateLabel}</div>
				<button onClick={() => onNavigate('next')} className="btn btn-ghost btn-icon btn-sm">
					<ChevronRight size={20} />
				</button>
				<button onClick={onToday} className="btn btn-ghost btn-sm">
					{t('calendar.today')}
				</button>
			</div>
		</>
	);
}
