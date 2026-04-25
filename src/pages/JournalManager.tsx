import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getDateFnsLocale } from '../i18n';
import { Plus, Edit2, Trash2, Calendar, FileText, Lock } from 'lucide-react';
import { format, startOfDay } from 'date-fns';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useVault } from '../contexts/VaultContext';
import {
	encryptJournalFields,
	decryptJournalEntry,
} from '../utils/journalCrypto';
import VaultUnlockPrompt from '../components/VaultUnlockPrompt';

interface JournalEntry {
	id: string;
	date: string;
	notes?: string;
	retrospectivePersonnel?: string;
	retrospectiveInstruction?: string;
	retrospectiveLogistics?: string;
	retrospectiveConduct?: string;
	perspectivePersonnel?: string;
	perspectiveInstruction?: string;
	perspectiveLogistics?: string;
	perspectiveConduct?: string;
	encPayload?: string | null;
	encVersion?: number;
	encNonce?: string | null;
	createdAt: string;
	updatedAt: string;
	__locked?: boolean;
}

export default function JournalManager() {
	const { t } = useTranslation();
	const vault = useVault();

	const isMobile = useMediaQuery('(max-width: 768px)');

	const [entries, setEntries] = useState<JournalEntry[]>([]);
	const [isAddingEntry, setIsAddingEntry] = useState(false);
	const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
	const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
	const [showVaultPrompt, setShowVaultPrompt] = useState(false);

	const [formData, setFormData] = useState<Partial<JournalEntry>>({
		date: format(new Date(), 'yyyy-MM-dd'),
		notes: '',
		retrospectivePersonnel: '',
		retrospectiveInstruction: '',
		retrospectiveLogistics: '',
		retrospectiveConduct: '',
		perspectivePersonnel: '',
		perspectiveInstruction: '',
		perspectiveLogistics: '',
		perspectiveConduct: '',
	});

	useEffect(() => {
		fetchEntries();
	}, []);

	// Re-decrypt entries whenever the vault key changes (unlock or lock).
	useEffect(() => {
		(async () => {
			const decrypted = await Promise.all(
				entries.map(async e => {
					const { viewable, locked } = await decryptJournalEntry(
						e,
						vault.key,
					);
					return { ...(viewable as JournalEntry), __locked: locked };
				}),
			);
			setEntries(prev => {
				if (prev.length !== decrypted.length) return prev;
				const same = prev.every((p, i) => {
					const d = decrypted[i];
					return p.id === d.id && p.__locked === d.__locked && p.notes === d.notes;
				});
				return same ? prev : decrypted;
			});
		})();
		// We intentionally watch only vault.key; entry refetches handle list changes.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [vault.key]);

	const fetchEntries = async () => {
		try {
			const response = await fetch('/api/journal');
			if (response.ok) {
				const data: JournalEntry[] = await response.json();
				const decrypted = await Promise.all(
					data.map(async e => {
						const { viewable, locked } = await decryptJournalEntry(
							e,
							vault.key,
						);
						return { ...(viewable as JournalEntry), __locked: locked };
					}),
				);
				setEntries(decrypted);
			} else {
				// Mock data
				const today = format(new Date(), 'yyyy-MM-dd');
				const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');

				setEntries([
					{
						id: '1',
						date: today,
						notes:
							'Daily logistics operations proceeding smoothly. All personnel accounted for.',
						retrospectivePersonnel:
							'Good attendance, Cpl. Müller performed excellently in vehicle maintenance.',
						retrospectiveInstruction:
							'Morning briefing was clear and comprehensive.',
						retrospectiveLogistics:
							'Supply deliveries completed on schedule. Fuel levels adequate.',
						retrospectiveConduct:
							'All soldiers demonstrated professional behavior during operations.',
						perspectivePersonnel:
							'Plan to assign additional driver training for new recruits.',
						perspectiveInstruction:
							'Need to review route planning procedures for efficiency.',
						perspectiveLogistics:
							'Consider increasing fuel reserve for upcoming exercise.',
						perspectiveConduct:
							'Maintain current high standards of military bearing.',
						createdAt: new Date().toISOString(),
						updatedAt: new Date().toISOString(),
					},
					{
						id: '2',
						date: yesterday,
						notes:
							'Equipment inspection day. Several items flagged for maintenance.',
						retrospectivePersonnel:
							'Full strength deployment, good morale throughout the platoon.',
						retrospectiveLogistics:
							'Identified maintenance requirements for 2 vehicles.',
						retrospectiveConduct:
							'Standard maintained during inspection procedures.',
						perspectiveLogistics: 'Schedule maintenance for identified issues.',
						createdAt: new Date(Date.now() - 86400000).toISOString(),
						updatedAt: new Date(Date.now() - 86400000).toISOString(),
					},
				]);
			}
		} catch (error) {
			console.error('Error fetching journal entries:', error);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		// Sensitive content must always be written encrypted. If the vault is
		// locked, prompt for the passphrase rather than silently regressing
		// to plaintext storage.
		if (vault.state !== 'unlocked' || !vault.key) {
			setShowVaultPrompt(true);
			return;
		}

		try {
			const method = editingEntry ? 'PUT' : 'POST';
			const url = editingEntry ? `/api/journal/${editingEntry.id}` : '/api/journal';

			const encrypted = await encryptJournalFields(
				{
					notes: formData.notes,
					retrospectivePersonnel: formData.retrospectivePersonnel,
					retrospectiveInstruction: formData.retrospectiveInstruction,
					retrospectiveLogistics: formData.retrospectiveLogistics,
					retrospectiveConduct: formData.retrospectiveConduct,
					perspectivePersonnel: formData.perspectivePersonnel,
					perspectiveInstruction: formData.perspectiveInstruction,
					perspectiveLogistics: formData.perspectiveLogistics,
					perspectiveConduct: formData.perspectiveConduct,
				},
				vault.key,
			);

			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ date: formData.date, ...encrypted }),
			});

			if (response.ok) {
				// Refetch all entries to ensure consistency
				await fetchEntries();
				// Set the date filter to show the saved entry
				if (formData.date) {
					setSelectedDate(formData.date as string);
				}
			} else {
				const errorData = await response.json();
				console.error('Error saving journal entry:', errorData);
				alert(`Failed to save entry: ${errorData.error || 'Unknown error'}`);
				return;
			}

			resetForm();
		} catch (error) {
			console.error('Error saving journal entry:', error);
			alert('Failed to save entry. Please check the console for details.');
		}
	};

	const resetForm = () => {
		setFormData({
			date: format(new Date(), 'yyyy-MM-dd'),
			notes: '',
			retrospectivePersonnel: '',
			retrospectiveInstruction: '',
			retrospectiveLogistics: '',
			retrospectiveConduct: '',
			perspectivePersonnel: '',
			perspectiveInstruction: '',
			perspectiveLogistics: '',
			perspectiveConduct: '',
		});
		setIsAddingEntry(false);
		setEditingEntry(null);
	};

	const handleEdit = (entry: JournalEntry) => {
		setEditingEntry(entry);
		setFormData(entry);
		setIsAddingEntry(true);
	};

	const handleDelete = async (id: string) => {
		if (!confirm(t('journal.deleteEntryConfirm'))) return;

		try {
			const response = await fetch(`/api/journal/${id}`, { method: 'DELETE' });
			if (response.ok) {
				setEntries(prev => prev.filter(e => e.id !== id));
			}
		} catch (error) {
			console.error('Error deleting journal entry:', error);
		}
	};

	const filteredEntries = entries
		.filter(entry => {
			if (selectedDate) {
				// Compare dates properly - entry.date is ISO string, selectedDate is yyyy-MM-dd
				const entryDateStr = format(new Date(entry.date), 'yyyy-MM-dd');
				return entryDateStr === selectedDate;
			}
			return true;
		})
		.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

	const printEntry = async (entry: JournalEntry) => {
		const esc = (s: string) =>
			s
				.replace(/&/g, '&amp;')
				.replace(/</g, '&lt;')
				.replace(/>/g, '&gt;')
				.replace(/"/g, '&quot;')
				.replace(/'/g, '&#39;');

		// Build the canonical body content for signing. Hash is over the
		// JSON shape rather than the rendered HTML so cosmetic CSS edits
		// don't invalidate signatures.
		const canonicalContent = JSON.stringify({
			id: entry.id,
			date: entry.date,
			notes: entry.notes ?? '',
			retrospectivePersonnel: entry.retrospectivePersonnel ?? '',
			retrospectiveInstruction: entry.retrospectiveInstruction ?? '',
			retrospectiveLogistics: entry.retrospectiveLogistics ?? '',
			retrospectiveConduct: entry.retrospectiveConduct ?? '',
			perspectivePersonnel: entry.perspectivePersonnel ?? '',
			perspectiveInstruction: entry.perspectiveInstruction ?? '',
			perspectiveLogistics: entry.perspectiveLogistics ?? '',
			perspectiveConduct: entry.perspectiveConduct ?? '',
		});

		let sig: {
			serial: string;
			signedAt: string;
			actorEmail: string;
			contentHash: string;
			signature: string;
		} | null = null;
		try {
			const r = await fetch('/api/print/sign', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				credentials: 'include',
				body: JSON.stringify({ content: canonicalContent }),
			});
			if (r.ok) sig = await r.json();
		} catch {
			// Non-fatal: print proceeds without signature.
		}

		const printWindow = window.open(
			'',
			'_blank',
			'width=900,height=700,scrollbars=yes,resizable=yes',
		);
		if (printWindow) {
			printWindow.document.write(`
        <html>
          <head>
            <title>Daily Report - ${format(
							new Date(entry.date),
							'dd.MM.yyyy',
						)}</title>
            <style>
              * { margin: 0; padding: 0; box-sizing: border-box; }
              
              @page { 
                size: A4;
                margin: 15mm; 
              }
              
              body { 
                font-family: Arial, sans-serif; 
                font-size: 11px; 
                line-height: 1.5; 
                color: #333;
                padding: 20px;
              }
              
              .header { 
                text-align: center; 
                border-bottom: 3px solid #4a5d23; 
                padding-bottom: 15px; 
                margin-bottom: 20px; 
              }
              .header h1 { font-size: 18px; color: #4a5d23; margin-bottom: 4px; }
              .header h2 { font-size: 14px; color: #666; font-weight: normal; margin-bottom: 8px; }
              .header p { font-size: 12px; color: #333; }
              
              .section { 
                margin-bottom: 20px; 
              }
              .section h3 { 
                background: #4a5d23; 
                color: white;
                padding: 8px 12px; 
                margin: 0 0 10px 0; 
                font-size: 12px; 
                text-transform: uppercase; 
                letter-spacing: 1px;
              }
              .section-content {
                padding: 0 10px;
                word-wrap: break-word;
                overflow-wrap: break-word;
                white-space: pre-wrap;
              }
              
              .pilc { 
                display: grid; 
                grid-template-columns: 1fr 1fr; 
                gap: 15px; 
              }
              .pilc-section { 
                border: 1px solid #ddd; 
                border-radius: 4px;
                overflow: hidden;
              }
              .pilc-section h4 { 
                margin: 0; 
                padding: 8px 10px;
                font-size: 11px; 
                font-weight: bold; 
                background: #f5f5f5;
                border-bottom: 1px solid #ddd;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: #4a5d23;
              }
              .pilc-section p { 
                margin: 0;
                padding: 10px;
                font-size: 10px;
                line-height: 1.5;
                word-wrap: break-word;
                overflow-wrap: break-word;
                white-space: pre-wrap;
                min-height: 40px;
              }
              
              .notes-section {
                background: #f9f9f9;
                border: 1px solid #ddd;
                border-radius: 4px;
                padding: 12px;
                margin-bottom: 20px;
              }
              .notes-section h3 {
                background: none;
                color: #4a5d23;
                padding: 0;
                margin-bottom: 8px;
                font-size: 12px;
              }
              .notes-section p {
                word-wrap: break-word;
                overflow-wrap: break-word;
                white-space: pre-wrap;
                line-height: 1.6;
              }
              
              .footer {
                margin-top: 30px; 
                border-top: 1px solid #ddd; 
                padding-top: 15px;
              }
              .footer p { margin-bottom: 8px; font-size: 10px; }
              .signature-line {
                display: inline-block;
                width: 200px;
                border-bottom: 1px solid #333;
                margin-left: 10px;
              }
              
              @media print { 
                body { padding: 0; }
                .no-print { display: none; } 
                .pilc-section { page-break-inside: avoid; }
                .section { page-break-inside: avoid; }
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>HERMES</h1>
              <h2>${t('journal.dailyCompanyReport')}</h2>
              <p><strong>${t('common.date')}:</strong> ${format(
								new Date(entry.date),
								'EEEE, dd MMMM yyyy',
							)}</p>
            </div>
            
            ${
							entry.notes
								? `
            <div class="notes-section">
              <h3>${t('journal.dailyNotes')}</h3>
              <p>${esc(entry.notes)}</p>
            </div>
            `
								: ''
						}
            
            <div class="section">
              <h3>${t('journal.pilc.retrospectiveAnalysis')}</h3>
              <div class="pilc">
                <div class="pilc-section">
                  <h4>${t('journal.pilc.personnel')}</h4>
                  <p>${esc(
										entry.retrospectivePersonnel || t('journal.pilc.noIssues'),
									)}</p>
                </div>
                <div class="pilc-section">
                  <h4>${t('journal.pilc.instruction')}</h4>
                  <p>${esc(
										entry.retrospectiveInstruction || t('journal.pilc.noIssues'),
									)}</p>
                </div>
                <div class="pilc-section">
                  <h4>${t('journal.pilc.logistics')}</h4>
                  <p>${esc(
										entry.retrospectiveLogistics || t('journal.pilc.noIssues'),
									)}</p>
                </div>
                <div class="pilc-section">
                  <h4>${t('journal.pilc.conduct')}</h4>
                  <p>${esc(
										entry.retrospectiveConduct || t('journal.pilc.noIssues'),
									)}</p>
                </div>
              </div>
            </div>
            
            <div class="section">
              <h3>${t('journal.pilc.futurePerspective')}</h3>
              <div class="pilc">
                <div class="pilc-section">
                  <h4>${t('journal.pilc.personnel')}</h4>
                  <p>${esc(
										entry.perspectivePersonnel || t('journal.pilc.noActions'),
									)}</p>
                </div>
                <div class="pilc-section">
                  <h4>${t('journal.pilc.instruction')}</h4>
                  <p>${esc(
										entry.perspectiveInstruction || t('journal.pilc.noActions'),
									)}</p>
                </div>
                <div class="pilc-section">
                  <h4>${t('journal.pilc.logistics')}</h4>
                  <p>${esc(
										entry.perspectiveLogistics || t('journal.pilc.noActions'),
									)}</p>
                </div>
                <div class="pilc-section">
                  <h4>${t('journal.pilc.conduct')}</h4>
                  <p>${esc(
										entry.perspectiveConduct || t('journal.pilc.noActions'),
									)}</p>
                </div>
              </div>
            </div>
            
            <div class="footer">
              <p><strong>${t('journal.reportCompiled')}:</strong> ${format(
								new Date(entry.createdAt),
								'dd.MM.yyyy HH:mm',
							)}</p>
              <p><strong>${t(
								'journal.platoonLeader',
							)}:</strong> <span class="signature-line"></span></p>
              <p><strong>${t(
								'common.date',
							)}:</strong> <span class="signature-line"></span></p>
            </div>
            ${
							sig
								? `
            <div style="margin-top:24px;padding:8px 10px;border:1px solid #999;font-family:'IBM Plex Mono',monospace;font-size:9px;line-height:1.4;color:#333;word-break:break-all">
              <div style="font-weight:bold;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:4px;color:#4a5d23">
                Authenticity / non-repudiation
              </div>
              <div>serial: ${esc(sig.serial)}</div>
              <div>signed-at: ${esc(sig.signedAt)}</div>
              <div>by: ${esc(sig.actorEmail)}</div>
              <div>sha256: ${esc(sig.contentHash)}</div>
              <div>ed25519-sig: ${esc(sig.signature)}</div>
              <div style="margin-top:4px;color:#777">
                Verify against /api/print/public-key.
              </div>
            </div>
            `
								: ''
						}
          </body>
        </html>
      `);
			printWindow.document.close();
			setTimeout(() => {
				printWindow.print();
			}, 300);
		}
	};

	return (
		<div>
			<div className="page-header" style={isMobile ? { padding: '16px' } : {}}>
				<h1 style={isMobile ? { fontSize: '1.25rem' } : {}}>{t('journal.title')}</h1>
				{!isMobile && <p>{t('journal.subtitle')}</p>}
			</div>

			<div
				className="flex flex-between items-center mb-3"
				style={
					isMobile
						? {
								flexDirection: 'column',
								alignItems: 'stretch',
								gap: '12px',
								padding: '0 16px',
							}
						: {}
				}
			>
				<div
					className="flex items-center gap-3"
					style={
						isMobile
							? { flexDirection: 'column', alignItems: 'stretch', width: '100%' }
							: {}
					}
				>
					<input
						type="date"
						value={selectedDate}
						onChange={e => setSelectedDate(e.target.value)}
						className="form-input"
						style={
							isMobile ? { width: '100%', fontSize: '16px' } : { width: '160px' }
						}
					/>
					{selectedDate && (
						<button
							className="btn btn-secondary"
							onClick={() => setSelectedDate('')}
							style={
								isMobile
									? { width: '100%', justifyContent: 'center' }
									: { padding: '6px 12px' }
							}
						>
							{t('journal.showAll')}
						</button>
					)}
					{!isMobile && (
						<span
							style={{ fontSize: '14px', color: 'var(--text-dark)', opacity: 0.7 }}
						>
							{filteredEntries.length}{' '}
							{filteredEntries.length === 1
								? t('journal.entry')
								: t('journal.entries')}{' '}
							{selectedDate
								? t('journal.forSelectedDate')
								: t('common.total').toLowerCase()}
						</span>
					)}
				</div>
				<button
					className="btn btn-primary"
					onClick={() => setIsAddingEntry(true)}
					style={isMobile ? { width: '100%', justifyContent: 'center' } : {}}
				>
					<Plus size={16} />
					{t('journal.newEntry')}
				</button>
			</div>

			{isAddingEntry && (
				<div className="card">
					<div className="card-header">
						<h2 className="card-title">
							{editingEntry ? t('journal.editEntry') : t('journal.createEntry')}
						</h2>
					</div>
					<form onSubmit={handleSubmit}>
						<div className="form-group">
							<label className="form-label">{t('common.date')}</label>
							<input
								type="date"
								className="form-input"
								value={formData.date || ''}
								onChange={e =>
									setFormData(prev => ({ ...prev, date: e.target.value }))
								}
								required
								style={{ width: '200px' }}
							/>
						</div>

						<div className="form-group">
							<label className="form-label">{t('journal.dailyNotes')}</label>
							<textarea
								className="form-textarea"
								value={formData.notes || ''}
								onChange={e =>
									setFormData(prev => ({ ...prev, notes: e.target.value }))
								}
								placeholder={t('journal.dailyNotesPlaceholder')}
								style={{ minHeight: '100px' }}
							/>
						</div>

						<div
							className="card"
							style={{ marginBottom: '20px', background: 'var(--bg-secondary)' }}
						>
							<h3 style={{ margin: '0 0 16px 0', color: 'var(--text-dark)' }}>
								{t('journal.pilc.retrospectiveAnalysis')}
							</h3>
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: '1fr 1fr',
									gap: '16px',
								}}
							>
								<div className="form-group">
									<label className="form-label">{t('journal.pilc.personnel')}</label>
									<textarea
										className="form-textarea"
										value={formData.retrospectivePersonnel || ''}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												retrospectivePersonnel: e.target.value,
											}))
										}
										style={{ minHeight: '80px' }}
									/>
								</div>
								<div className="form-group">
									<label className="form-label">
										{t('journal.pilc.instruction')}
									</label>
									<textarea
										className="form-textarea"
										value={formData.retrospectiveInstruction || ''}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												retrospectiveInstruction: e.target.value,
											}))
										}
										style={{ minHeight: '80px' }}
									/>
								</div>
								<div className="form-group">
									<label className="form-label">{t('journal.pilc.logistics')}</label>
									<textarea
										className="form-textarea"
										value={formData.retrospectiveLogistics || ''}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												retrospectiveLogistics: e.target.value,
											}))
										}
										style={{ minHeight: '80px' }}
									/>
								</div>
								<div className="form-group">
									<label className="form-label">{t('journal.pilc.conduct')}</label>
									<textarea
										className="form-textarea"
										value={formData.retrospectiveConduct || ''}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												retrospectiveConduct: e.target.value,
											}))
										}
										style={{ minHeight: '80px' }}
									/>
								</div>
							</div>
						</div>

						<div
							className="card"
							style={{ marginBottom: '20px', background: 'var(--bg-secondary)' }}
						>
							<h3 style={{ margin: '0 0 16px 0', color: 'var(--text-dark)' }}>
								{t('journal.pilc.futurePerspective')}
							</h3>
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: '1fr 1fr',
									gap: '16px',
								}}
							>
								<div className="form-group">
									<label className="form-label">{t('journal.pilc.personnel')}</label>
									<textarea
										className="form-textarea"
										value={formData.perspectivePersonnel || ''}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												perspectivePersonnel: e.target.value,
											}))
										}
										style={{ minHeight: '80px' }}
									/>
								</div>
								<div className="form-group">
									<label className="form-label">
										{t('journal.pilc.instruction')}
									</label>
									<textarea
										className="form-textarea"
										value={formData.perspectiveInstruction || ''}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												perspectiveInstruction: e.target.value,
											}))
										}
										style={{ minHeight: '80px' }}
									/>
								</div>
								<div className="form-group">
									<label className="form-label">{t('journal.pilc.logistics')}</label>
									<textarea
										className="form-textarea"
										value={formData.perspectiveLogistics || ''}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												perspectiveLogistics: e.target.value,
											}))
										}
										style={{ minHeight: '80px' }}
									/>
								</div>
								<div className="form-group">
									<label className="form-label">{t('journal.pilc.conduct')}</label>
									<textarea
										className="form-textarea"
										value={formData.perspectiveConduct || ''}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												perspectiveConduct: e.target.value,
											}))
										}
										style={{ minHeight: '80px' }}
									/>
								</div>
							</div>
						</div>

						<div
							style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}
						>
							<button
								type="button"
								className="btn btn-secondary"
								onClick={resetForm}
							>
								{t('common.cancel')}
							</button>
							<button type="submit" className="btn btn-primary">
								{editingEntry ? t('common.update') : t('common.save')}{' '}
								{t('journal.entry')}
							</button>
						</div>
					</form>
				</div>
			)}

			<div className="card">
				<div className="card-header">
					<h2 className="card-title">{t('journal.entries')}</h2>
				</div>
				{filteredEntries.length === 0 ? (
					<div
						style={{
							textAlign: 'center',
							padding: '40px',
							color: 'var(--text-dark)',
							opacity: 0.6,
						}}
					>
						<Calendar
							size={48}
							style={{
								marginBottom: '16px',
								display: 'block',
								margin: '0 auto 16px',
							}}
						/>
						<p>{t('journal.noEntriesFound')}</p>
						<button
							className="btn btn-primary mt-2"
							onClick={() => setIsAddingEntry(true)}
						>
							{t('journal.createFirstEntry')}
						</button>
					</div>
				) : (
					<div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
						{filteredEntries.map(entry => (
							<div
								key={entry.id}
								style={{
									border: '1px solid var(--border-color)',
									borderRadius: '8px',
									padding: '20px',
									background: 'white',
								}}
							>
								<div
									style={{
										display: 'flex',
										flexWrap: 'wrap',
										justifyContent: 'space-between',
										alignItems: 'flex-start',
										gap: '12px',
										marginBottom: '16px',
									}}
								>
									<div>
										<h3 style={{ margin: '0 0 4px 0', color: 'var(--olive-dark)' }}>
											{format(new Date(entry.date), 'EEEE, dd MMMM yyyy', {
												locale: getDateFnsLocale(),
											})}
										</h3>
										<div
											style={{
												fontSize: '12px',
												color: 'var(--text-dark)',
												opacity: 0.7,
											}}
										>
											Created:{' '}
											{format(new Date(entry.createdAt), 'dd.MM.yyyy HH:mm')}
											{entry.updatedAt !== entry.createdAt && (
												<span>
													{' '}
													• Updated:{' '}
													{format(new Date(entry.updatedAt), 'dd.MM.yyyy HH:mm')}
												</span>
											)}
										</div>
									</div>
									<div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
										<button
											className="btn btn-small btn-secondary"
											onClick={() => printEntry(entry)}
										>
											<FileText size={12} /> Print
										</button>
										<button
											className="btn btn-small btn-secondary"
											onClick={() => handleEdit(entry)}
										>
											<Edit2 size={12} /> Edit
										</button>
										<button
											className="btn btn-small btn-danger"
											onClick={() => handleDelete(entry.id)}
										>
											<Trash2 size={12} /> Delete
										</button>
									</div>
								</div>

								{entry.notes && (
									<div
										style={{
											marginBottom: '16px',
											padding: '12px',
											background: 'var(--bg-secondary)',
											borderRadius: '6px',
										}}
									>
										<strong>{t('journal.dailyNotes')}:</strong>
										<p
											style={{
												margin: '8px 0 0 0',
												whiteSpace: 'pre-wrap',
												wordBreak: 'break-word',
											}}
										>
											{entry.notes}
										</p>
									</div>
								)}

								<div
									style={{
										display: 'grid',
										gridTemplateColumns: '1fr 1fr',
										gap: '16px',
									}}
								>
									<div>
										<h4
											style={{
												margin: '0 0 8px 0',
												color: 'var(--olive-dark)',
												fontSize: '14px',
											}}
										>
											{t('journal.pilc.retrospective')} (PILC)
										</h4>
										<div style={{ fontSize: '12px' }}>
											{entry.retrospectivePersonnel && (
												<div style={{ marginBottom: '8px' }}>
													<strong>{t('journal.pilc.personnel')}:</strong>
													<p
														style={{
															margin: '4px 0 0 0',
															whiteSpace: 'pre-wrap',
															wordBreak: 'break-word',
														}}
													>
														{entry.retrospectivePersonnel}
													</p>
												</div>
											)}
											{entry.retrospectiveInstruction && (
												<div style={{ marginBottom: '8px' }}>
													<strong>{t('journal.pilc.instruction')}:</strong>
													<p
														style={{
															margin: '4px 0 0 0',
															whiteSpace: 'pre-wrap',
															wordBreak: 'break-word',
														}}
													>
														{entry.retrospectiveInstruction}
													</p>
												</div>
											)}
											{entry.retrospectiveLogistics && (
												<div style={{ marginBottom: '8px' }}>
													<strong>{t('journal.pilc.logistics')}:</strong>
													<p
														style={{
															margin: '4px 0 0 0',
															whiteSpace: 'pre-wrap',
															wordBreak: 'break-word',
														}}
													>
														{entry.retrospectiveLogistics}
													</p>
												</div>
											)}
											{entry.retrospectiveConduct && (
												<div style={{ marginBottom: '8px' }}>
													<strong>{t('journal.pilc.conduct')}:</strong>
													<p
														style={{
															margin: '4px 0 0 0',
															whiteSpace: 'pre-wrap',
															wordBreak: 'break-word',
														}}
													>
														{entry.retrospectiveConduct}
													</p>
												</div>
											)}
										</div>
									</div>
									<div>
										<h4
											style={{
												margin: '0 0 8px 0',
												color: 'var(--olive-dark)',
												fontSize: '14px',
											}}
										>
											{t('journal.pilc.perspective')} (PILC)
										</h4>
										<div style={{ fontSize: '12px' }}>
											{entry.perspectivePersonnel && (
												<div style={{ marginBottom: '8px' }}>
													<strong>{t('journal.pilc.personnel')}:</strong>
													<p
														style={{
															margin: '4px 0 0 0',
															whiteSpace: 'pre-wrap',
															wordBreak: 'break-word',
														}}
													>
														{entry.perspectivePersonnel}
													</p>
												</div>
											)}
											{entry.perspectiveInstruction && (
												<div style={{ marginBottom: '8px' }}>
													<strong>{t('journal.pilc.instruction')}:</strong>
													<p
														style={{
															margin: '4px 0 0 0',
															whiteSpace: 'pre-wrap',
															wordBreak: 'break-word',
														}}
													>
														{entry.perspectiveInstruction}
													</p>
												</div>
											)}
											{entry.perspectiveLogistics && (
												<div style={{ marginBottom: '8px' }}>
													<strong>{t('journal.pilc.logistics')}:</strong>
													<p
														style={{
															margin: '4px 0 0 0',
															whiteSpace: 'pre-wrap',
															wordBreak: 'break-word',
														}}
													>
														{entry.perspectiveLogistics}
													</p>
												</div>
											)}
											{entry.perspectiveConduct && (
												<div style={{ marginBottom: '8px' }}>
													<strong>{t('journal.pilc.conduct')}:</strong>
													<p
														style={{
															margin: '4px 0 0 0',
															whiteSpace: 'pre-wrap',
															wordBreak: 'break-word',
														}}
													>
														{entry.perspectiveConduct}
													</p>
												</div>
											)}
										</div>
									</div>
								</div>
							</div>
						))}
					</div>
				)}
			{showVaultPrompt && (
				<VaultUnlockPrompt onCancel={() => setShowVaultPrompt(false)} />
			)}
			{vault.state !== 'unlocked' && entries.some(e => e.__locked) && (
				<div className="journal-vault-banner">
					<Lock size={14} /> {t('vault.locked')} —{' '}
					<button onClick={() => setShowVaultPrompt(true)}>
						{t('vault.openPrompt')}
					</button>
				</div>
			)}
			</div>
		</div>
	);
}
