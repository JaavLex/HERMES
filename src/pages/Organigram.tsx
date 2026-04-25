import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users } from 'lucide-react';
import { useLookups } from '../contexts/LookupsContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useOrgTree } from '../hooks/org/useOrgTree';
import CommandSquadCard from '../components/org/CommandSquadCard';
import OrgCanvas from '../components/org/OrgCanvas';
import OrgExportControls from '../components/org/OrgExportControls';
import PersonnelPicker from '../components/org/PersonnelPicker';
import {
	printFullOrganigram,
	printSquad,
	printCommandSquad,
} from '../utils/print/orgPrint';
import { getRankAbbr, getFunctionAbbr, getRestrictionBadge } from '../components/org/orgHelpers';
import type { Personnel } from '../types/personnel';

type SelectingFor =
	| { type: 'platoonLeader' }
	| { type: 'helper' }
	| { type: 'squadLeader'; squadId: string }
	| { type: 'member'; squadId: string };

export default function Organigram() {
	const { t } = useTranslation();
	const { getLabel } = useLookups();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const {
		organigram,
		availablePersonnel,
		loading,
		updateCommandSquad,
		createSquad,
		updateSquad,
		deleteSquad,
		addMemberToSquad,
		updateMember,
		removeMember,
		addHelper,
		removeHelper,
	} = useOrgTree();

	const [selectingFor, setSelectingFor] = useState<SelectingFor | null>(null);

	// Label helpers passed to print utilities — close over LookupsContext + i18n
	const labelFns = {
		rankAbbr: (rank: string) => getRankAbbr(rank, t, getLabel('rank', rank)),
		functionAbbr: (func: string) => getFunctionAbbr(func, t, getLabel('function', func)),
		licenseLabel: (license: string) => getLabel('license', license),
		restrictionBadge: (type: 'noWeapon' | 'medical') => getRestrictionBadge(type, t),
	};

	// ── Personnel selection handler ──────────────────────────────────────────
	const handleSelectPerson = async (person: Personnel) => {
		if (!selectingFor || !organigram) return;
		setSelectingFor(null);

		if (selectingFor.type === 'platoonLeader') {
			await updateCommandSquad({ platoonLeaderId: person.id });
		} else if (selectingFor.type === 'helper') {
			await addHelper(person.id);
		} else if (selectingFor.type === 'squadLeader') {
			await updateSquad(selectingFor.squadId, { squadLeaderId: person.id });
		} else if (selectingFor.type === 'member') {
			await addMemberToSquad(selectingFor.squadId, person.id);
		}
	};

	// ── Print handlers ───────────────────────────────────────────────────────
	const handlePrintAll = () => {
		if (organigram) printFullOrganigram(organigram, labelFns);
	};

	const handlePrintSquad = (squadId: string) => {
		if (!organigram) return;
		const squad = organigram.squads.find(s => s.id === squadId);
		if (squad) printSquad(squad, organigram.name, labelFns, t);
	};

	const handlePrintCommandSquad = () => {
		if (organigram) printCommandSquad(organigram, labelFns, t);
	};

	// ── Render ───────────────────────────────────────────────────────────────
	if (loading) {
		return <div className="loading-state">{t('common.loading')}...</div>;
	}

	if (!organigram) {
		return <div className="error-state">{t('errors.loadFailed')}</div>;
	}

	return (
		<div className="organigram-container">
			<div
				className="page-header"
				style={isMobile ? { flexDirection: 'column', alignItems: 'flex-start' } : {}}
			>
				<div className="header-left">
					<Users size={isMobile ? 20 : 24} />
					<h1 style={isMobile ? { fontSize: '1.25rem' } : {}}>{t('organigram.title')}</h1>
				</div>

				<OrgExportControls
					organigram={organigram}
					availablePersonnel={availablePersonnel}
					isMobile={isMobile}
					onPrintAll={handlePrintAll}
				/>
			</div>

			<CommandSquadCard
				organigram={organigram}
				isMobile={isMobile}
				onAssignPlatoonLeader={() => setSelectingFor({ type: 'platoonLeader' })}
				onRemovePlatoonLeader={() => updateCommandSquad({ platoonLeaderId: '' })}
				onAddHelper={() => setSelectingFor({ type: 'helper' })}
				onRemoveHelper={removeHelper}
				onPrint={handlePrintCommandSquad}
			/>

			<OrgCanvas
				organigram={organigram}
				isMobile={isMobile}
				onCreateSquad={createSquad}
				onUpdateSquad={updateSquad}
				onDeleteSquad={deleteSquad}
				onPrintSquad={handlePrintSquad}
				onAssignSquadLeader={setSelectingFor}
				onAddMember={setSelectingFor}
				onUpdateMember={updateMember}
				onRemoveMember={removeMember}
			/>

			{selectingFor && (
				<PersonnelPicker
					availablePersonnel={availablePersonnel}
					onSelect={handleSelectPerson}
					onCancel={() => setSelectingFor(null)}
				/>
			)}
		</div>
	);
}
