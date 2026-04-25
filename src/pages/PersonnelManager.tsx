import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { usePersonnel } from '../hooks/personnel/usePersonnel';
import { usePersonnelForm } from '../hooks/personnel/usePersonnelForm';
import PersonnelControls from '../components/personnel/PersonnelControls';
import PersonnelForm from '../components/personnel/PersonnelForm';
import PersonnelTable from '../components/personnel/PersonnelTable';
import PersonnelCardMobile from '../components/personnel/PersonnelCardMobile';
import { printPersonnelRoster } from '../utils/print/personnelPrint';

export default function PersonnelManager() {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const {
		personnel,
		squadAssignments,
		filteredPersonnel,
		sortedPersonnel,
		filter,
		setFilter,
		sortColumn,
		sortDirection,
		handleSort,
		updatingReadiness,
		RANKS,
		FUNCTIONS,
		create,
		update,
		remove,
		toggleReadiness,
		togglePresence,
		syncAllReadiness,
	} = usePersonnel();

	const form = usePersonnelForm();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			if (form.editingPersonnel) {
				await update(form.editingPersonnel.id, form.formData);
			} else {
				await create(form.formData);
			}
			form.close();
		} catch (err) {
			console.error('Error saving personnel:', err);
		}
	};

	const handleDelete = async (id: string) => {
		if (!confirm(t('personnel.deletePersonConfirm'))) return;
		try {
			await remove(id);
		} catch (err) {
			console.error('Error deleting personnel:', err);
		}
	};

	const handlePrint = () =>
		printPersonnelRoster({ sortedPersonnel, squadAssignments, RANKS, FUNCTIONS, t });

	return (
		<div className="page-container">
			<div className="page-header">
				<div>
					<h1>{t('personnel.title')}</h1>
					<p className="cell-muted">{t('personnel.subtitle')}</p>
				</div>
			</div>

			<PersonnelControls
				isMobile={isMobile}
				filter={filter}
				onFilterChange={setFilter}
				filteredCount={filteredPersonnel.length}
				totalCount={personnel.length}
				sortedPersonnel={sortedPersonnel}
				updatingReadiness={updatingReadiness}
				onAddClick={form.openCreate}
				onPrint={handlePrint}
				onSyncReadiness={syncAllReadiness}
			/>

			{form.showForm && (
				<PersonnelForm
					formData={form.formData}
					editingPersonnel={form.editingPersonnel}
					newLicense={form.newLicense}
					isMobile={isMobile}
					onFieldChange={form.updateField}
					onNewLicenseChange={form.setNewLicense}
					onAddLicense={form.addLicense}
					onRemoveLicense={form.removeLicense}
					onSubmit={handleSubmit}
					onCancel={form.close}
				/>
			)}

			<section className="section">
				<div className="section-head">
					<h2>{t('personnel.roster')}</h2>
				</div>
				<div className="panel">
					{isMobile ? (
						<div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px' }}>
							{sortedPersonnel.map((person) => (
								<PersonnelCardMobile
									key={person.id}
									person={person}
									squadAssignment={squadAssignments[person.id]}
									RANKS={RANKS}
									FUNCTIONS={FUNCTIONS}
									onEdit={form.openEdit}
									onDelete={handleDelete}
									onTogglePresence={togglePresence}
									onToggleReadiness={toggleReadiness}
								/>
							))}
						</div>
					) : (
						<PersonnelTable
							sortedPersonnel={sortedPersonnel}
							squadAssignments={squadAssignments}
							RANKS={RANKS}
							FUNCTIONS={FUNCTIONS}
							sortColumn={sortColumn}
							sortDirection={sortDirection}
							onSort={handleSort}
							onEdit={form.openEdit}
							onDelete={handleDelete}
							onTogglePresence={togglePresence}
							onToggleReadiness={toggleReadiness}
						/>
					)}
				</div>
			</section>
		</div>
	);
}
