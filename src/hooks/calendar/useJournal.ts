import { useState } from 'react';
import { format } from 'date-fns';
import { apiFetch } from '../useApi';
import type { JournalEntry } from '../../types/calendar';

export function useJournal() {
	const [showJournalModal, setShowJournalModal] = useState(false);
	const [journalModalDate, setJournalModalDate] = useState<Date | null>(null);
	const [journalEntry, setJournalEntry] = useState<JournalEntry | null>(null);
	const [journalLoading, setJournalLoading] = useState(false);

	const openJournal = async (date: Date) => {
		setJournalModalDate(date);
		setJournalLoading(true);
		setShowJournalModal(true);

		try {
			const entries = await apiFetch<JournalEntry[]>(
				`/api/journal?date=${format(date, 'yyyy-MM-dd')}`
			);
			const dateStr = format(date, 'yyyy-MM-dd');
			const entry = entries.find(
				e => format(new Date(e.date), 'yyyy-MM-dd') === dateStr
			);
			setJournalEntry(entry || null);
		} catch (err) {
			console.error('Error fetching journal entry:', err);
			setJournalEntry(null);
		} finally {
			setJournalLoading(false);
		}
	};

	const closeJournal = () => setShowJournalModal(false);

	return {
		showJournalModal,
		journalModalDate,
		journalEntry,
		journalLoading,
		openJournal,
		closeJournal,
	};
}
