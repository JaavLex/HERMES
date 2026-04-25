import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Check, X, Shield } from 'lucide-react';
import SquadCard from './SquadCard';
import type { CommandSquad, SquadUpdate } from '../../types/org';

interface SelectingFor {
	type: 'squadLeader' | 'member';
	squadId: string;
}

interface Props {
	organigram: CommandSquad;
	isMobile: boolean;
	onCreateSquad: (name: string) => void;
	onUpdateSquad: (squadId: string, updates: SquadUpdate) => void;
	onDeleteSquad: (squadId: string) => void;
	onPrintSquad: (squadId: string) => void;
	onAssignSquadLeader: (info: SelectingFor) => void;
	onAddMember: (info: SelectingFor) => void;
	onUpdateMember: (memberId: string, updates: { isActingSquadLeader: boolean }) => void;
	onRemoveMember: (memberId: string) => void;
}

export default function OrgCanvas({
	organigram,
	isMobile,
	onCreateSquad,
	onUpdateSquad,
	onDeleteSquad,
	onPrintSquad,
	onAssignSquadLeader,
	onAddMember,
	onUpdateMember,
	onRemoveMember,
}: Props) {
	const { t } = useTranslation();

	const [expandedSquads, setExpandedSquads] = useState<Set<string>>(
		() => new Set(organigram.squads.map(s => s.id))
	);
	const [editingSquadId, setEditingSquadId] = useState<string | null>(null);
	const [showAddSquad, setShowAddSquad] = useState(false);
	const [newSquadName, setNewSquadName] = useState('');

	const toggleSquad = (squadId: string) => {
		setExpandedSquads(prev => {
			const next = new Set(prev);
			if (next.has(squadId)) next.delete(squadId);
			else next.add(squadId);
			return next;
		});
	};

	const handleCreate = () => {
		if (!newSquadName.trim()) return;
		onCreateSquad(newSquadName.trim());
		setNewSquadName('');
		setShowAddSquad(false);
	};

	return (
		<div className="squads-section">
			<div
				className="squads-header"
				style={isMobile ? { flexDirection: 'column', alignItems: 'stretch', gap: '12px' } : {}}
			>
				<h2 style={isMobile ? { fontSize: '1.1rem' } : {}}>{t('organigram.squads')}</h2>
				{!showAddSquad ? (
					<button
						className="btn-primary"
						onClick={() => setShowAddSquad(true)}
						style={isMobile ? { width: '100%', justifyContent: 'center' } : {}}
					>
						<Plus size={16} />
						{t('organigram.addSquad')}
					</button>
				) : (
					<div className="add-squad-form" style={isMobile ? { width: '100%' } : {}}>
						<input
							type="text"
							placeholder={t('organigram.squadNamePlaceholder')}
							value={newSquadName}
							onChange={e => setNewSquadName(e.target.value)}
							onKeyDown={e => {
								if (e.key === 'Enter') handleCreate();
								if (e.key === 'Escape') { setShowAddSquad(false); setNewSquadName(''); }
							}}
							autoFocus
							style={isMobile ? { flex: 1 } : {}}
						/>
						<button className="btn-icon success" onClick={handleCreate}>
							<Check size={16} />
						</button>
						<button className="btn-icon" onClick={() => { setShowAddSquad(false); setNewSquadName(''); }}>
							<X size={16} />
						</button>
					</div>
				)}
			</div>

			<div className="squads-grid">
				{organigram.squads.map(squad => (
					<SquadCard
						key={squad.id}
						squad={squad}
						expanded={expandedSquads.has(squad.id)}
						editingName={editingSquadId === squad.id}
						onToggle={() => toggleSquad(squad.id)}
						onStartEditName={() => setEditingSquadId(squad.id)}
						onCommitName={name => {
							onUpdateSquad(squad.id, { name });
							setEditingSquadId(null);
						}}
						onCancelEditName={() => setEditingSquadId(null)}
						onUpdate={updates => onUpdateSquad(squad.id, updates)}
						onDelete={() => {
							if (!confirm(t('organigram.deleteSquadConfirm'))) return;
							onDeleteSquad(squad.id);
						}}
						onPrint={() => onPrintSquad(squad.id)}
						onAssignSquadLeader={() =>
							onAssignSquadLeader({ type: 'squadLeader', squadId: squad.id })
						}
						onRemoveSquadLeader={() => onUpdateSquad(squad.id, { squadLeaderId: '' })}
						onAddMember={() => onAddMember({ type: 'member', squadId: squad.id })}
						onUpdateMember={onUpdateMember}
						onRemoveMember={onRemoveMember}
					/>
				))}

				{organigram.squads.length === 0 && (
					<div className="no-squads">
						<Shield size={48} />
						<p>{t('organigram.noSquadsYet')}</p>
						<button className="btn-primary" onClick={() => setShowAddSquad(true)}>
							<Plus size={16} />
							{t('organigram.createFirstSquad')}
						</button>
					</div>
				)}
			</div>
		</div>
	);
}
