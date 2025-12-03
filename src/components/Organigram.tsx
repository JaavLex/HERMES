import { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Shield,
  Star,
  AlertTriangle,
  UserPlus,
  X,
  Check,
  Crown,
  User,
} from 'lucide-react';

// Types
interface Personnel {
  id: string;
  firstName: string;
  lastName: string;
  rank: 'SOLDIER' | 'CORPORAL' | 'SERGEANT' | 'STAFF_SERGEANT' | 'LIEUTENANT';
  function: 'LOGISTICS_HANDLER' | 'HEAVY_VEHICLE_DRIVER';
  licenses: ('CAR' | 'DURO' | 'TRUCK')[];
  weaponRestriction: boolean;
  medicalExemption: boolean;
  presence: boolean;
}

interface SquadMember {
  id: string;
  personnelId: string;
  isActingSquadLeader: boolean;
  personnel?: Personnel;
}

interface Squad {
  id: string;
  name: string;
  order: number;
  squadLeaderId: string | null;
  squadLeaderActing: boolean;
  squadLeader?: Personnel;
  members: SquadMember[];
}

interface CommandSquad {
  id: string;
  name: string;
  platoonLeaderId: string | null;
  helperIds: string[];
  platoonLeader?: Personnel;
  helpers: Personnel[];
  squads: Squad[];
}

const RANKS: Record<string, string> = {
  SOLDIER: 'Sdt',
  CORPORAL: 'Cpl',
  SERGEANT: 'Sgt',
  STAFF_SERGEANT: 'SSgt',
  LIEUTENANT: 'Lt',
};

const FUNCTIONS: Record<string, string> = {
  LOGISTICS_HANDLER: 'Log Handler',
  HEAVY_VEHICLE_DRIVER: 'HV Driver',
};

const LICENSES: Record<string, string> = {
  CAR: 'Car',
  DURO: 'Duro',
  TRUCK: 'Truck',
};

export default function Organigram() {
  const [organigram, setOrganigram] = useState<CommandSquad | null>(null);
  const [availablePersonnel, setAvailablePersonnel] = useState<Personnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSquads, setExpandedSquads] = useState<Set<string>>(new Set());
  const [editingSquadId, setEditingSquadId] = useState<string | null>(null);
  const [newSquadName, setNewSquadName] = useState('');
  const [showAddSquad, setShowAddSquad] = useState(false);
  const [selectingFor, setSelectingFor] = useState<{
    type: 'platoonLeader' | 'helper' | 'squadLeader' | 'member';
    squadId?: string;
  } | null>(null);

  useEffect(() => {
    fetchOrganigram();
    fetchAvailablePersonnel();
  }, []);

  const fetchOrganigram = async () => {
    try {
      const response = await fetch('/api/squads/organigram');
      if (response.ok) {
        const data = await response.json();
        setOrganigram(data);
        // Expand all squads by default
        setExpandedSquads(new Set(data.squads.map((s: Squad) => s.id)));
      }
    } catch (error) {
      console.error('Error fetching organigram:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailablePersonnel = async () => {
    try {
      const response = await fetch('/api/squads/available-personnel');
      if (response.ok) {
        const data = await response.json();
        setAvailablePersonnel(data);
      }
    } catch (error) {
      console.error('Error fetching available personnel:', error);
    }
  };

  const toggleSquad = (squadId: string) => {
    setExpandedSquads(prev => {
      const next = new Set(prev);
      if (next.has(squadId)) {
        next.delete(squadId);
      } else {
        next.add(squadId);
      }
      return next;
    });
  };

  const updateCommandSquad = async (updates: { platoonLeaderId?: string; helperIds?: string[]; name?: string }) => {
    if (!organigram) return;
    try {
      await fetch(`/api/squads/command-squad/${organigram.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      fetchOrganigram();
      fetchAvailablePersonnel();
    } catch (error) {
      console.error('Error updating command squad:', error);
    }
  };

  const createSquad = async () => {
    if (!organigram || !newSquadName.trim()) return;
    try {
      await fetch('/api/squads/squads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newSquadName,
          commandSquadId: organigram.id,
        }),
      });
      setNewSquadName('');
      setShowAddSquad(false);
      fetchOrganigram();
    } catch (error) {
      console.error('Error creating squad:', error);
    }
  };

  const updateSquad = async (squadId: string, updates: Partial<Squad>) => {
    try {
      await fetch(`/api/squads/squads/${squadId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      fetchOrganigram();
      fetchAvailablePersonnel();
    } catch (error) {
      console.error('Error updating squad:', error);
    }
  };

  const deleteSquad = async (squadId: string) => {
    if (!confirm('Are you sure you want to delete this squad? All members will be unassigned.')) return;
    try {
      await fetch(`/api/squads/squads/${squadId}`, { method: 'DELETE' });
      fetchOrganigram();
      fetchAvailablePersonnel();
    } catch (error) {
      console.error('Error deleting squad:', error);
    }
  };

  const addMemberToSquad = async (squadId: string, personnelId: string) => {
    try {
      await fetch(`/api/squads/squads/${squadId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personnelId }),
      });
      setSelectingFor(null);
      fetchOrganigram();
      fetchAvailablePersonnel();
    } catch (error) {
      console.error('Error adding member:', error);
    }
  };

  const updateMember = async (memberId: string, updates: { isActingSquadLeader: boolean }) => {
    try {
      await fetch(`/api/squads/squad-members/${memberId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      fetchOrganigram();
    } catch (error) {
      console.error('Error updating member:', error);
    }
  };

  const removeMember = async (memberId: string) => {
    try {
      await fetch(`/api/squads/squad-members/${memberId}`, { method: 'DELETE' });
      fetchOrganigram();
      fetchAvailablePersonnel();
    } catch (error) {
      console.error('Error removing member:', error);
    }
  };

  const selectPerson = (personnel: Personnel) => {
    if (!selectingFor || !organigram) return;

    if (selectingFor.type === 'platoonLeader') {
      updateCommandSquad({ platoonLeaderId: personnel.id });
    } else if (selectingFor.type === 'helper') {
      // Add to helpers array
      const newHelperIds = [...organigram.helperIds, personnel.id];
      updateCommandSquad({ helperIds: newHelperIds });
    } else if (selectingFor.type === 'squadLeader' && selectingFor.squadId) {
      updateSquad(selectingFor.squadId, { squadLeaderId: personnel.id });
    } else if (selectingFor.type === 'member' && selectingFor.squadId) {
      addMemberToSquad(selectingFor.squadId, personnel.id);
    }
    setSelectingFor(null);
  };

  const removeHelper = (helperId: string) => {
    if (!organigram) return;
    const newHelperIds = organigram.helperIds.filter(id => id !== helperId);
    updateCommandSquad({ helperIds: newHelperIds });
  };

  const PersonnelBadge = ({ person, showDetails = false }: { person: Personnel; showDetails?: boolean }) => (
    <div className="personnel-badge">
      <div className="personnel-badge-main">
        <span className="personnel-rank">{RANKS[person.rank]}</span>
        <span className="personnel-name">{person.lastName} {person.firstName}</span>
      </div>
      {showDetails && (
        <div className="personnel-badge-details">
          <span className="personnel-function">{FUNCTIONS[person.function]}</span>
          {person.licenses.length > 0 && (
            <span className="personnel-licenses">
              {person.licenses.map(l => LICENSES[l]).join(', ')}
            </span>
          )}
          {person.weaponRestriction && (
            <span className="weapon-restriction-badge" title="Weapon Restriction">
              <AlertTriangle size={12} /> No Weapon
            </span>
          )}
          {person.medicalExemption && (
            <span className="med-badge" title="Medical Exemption">Med</span>
          )}
        </div>
      )}
    </div>
  );

  const PersonnelSelector = ({ 
    onSelect, 
    onCancel,
    excludeIds = [],
  }: { 
    onSelect: (p: Personnel) => void; 
    onCancel: () => void;
    excludeIds?: string[];
  }) => {
    const filtered = availablePersonnel.filter(p => !excludeIds.includes(p.id));
    
    return (
      <div className="personnel-selector-overlay" onClick={onCancel}>
        <div className="personnel-selector" onClick={e => e.stopPropagation()}>
          <div className="personnel-selector-header">
            <h3>Select Personnel</h3>
            <button className="btn-icon" onClick={onCancel}>
              <X size={18} />
            </button>
          </div>
          <div className="personnel-selector-list">
            {filtered.length === 0 ? (
              <p className="no-personnel">No available personnel</p>
            ) : (
              filtered.map(person => (
                <button
                  key={person.id}
                  className="personnel-option"
                  onClick={() => onSelect(person)}
                >
                  <div className="personnel-option-main">
                    <span className="option-rank">{RANKS[person.rank]}</span>
                    <span className="option-name">{person.lastName} {person.firstName}</span>
                  </div>
                  <div className="personnel-option-details">
                    <span className="option-function">{FUNCTIONS[person.function]}</span>
                    <span className="option-licenses">
                      {person.licenses.map(l => LICENSES[l]).join(', ') || 'No licenses'}
                    </span>
                    {person.weaponRestriction && (
                      <span className="weapon-restriction-indicator" title="Weapon Restriction">
                        <AlertTriangle size={12} /> No Weapon
                      </span>
                    )}
                    {person.medicalExemption && (
                      <span className="med-indicator" title="Medical Exemption">Med</span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return <div className="loading-state">Loading organigram...</div>;
  }

  if (!organigram) {
    return <div className="error-state">Failed to load organigram</div>;
  }

  return (
    <div className="organigram-container">
      <div className="page-header">
        <div className="header-left">
          <Users size={24} />
          <h1>Organigram & Squads</h1>
        </div>
        <div className="header-stats">
          <div className="stat-badge">
            <Shield size={14} />
            {organigram.squads.length} Squads
          </div>
          <div className="stat-badge">
            <Users size={14} />
            {organigram.squads.reduce((acc, s) => acc + s.members.length + (s.squadLeader ? 1 : 0), 0) + 
              (organigram.platoonLeader ? 1 : 0) + organigram.helpers.length} Assigned
          </div>
          <div className="stat-badge available">
            <User size={14} />
            {availablePersonnel.length} Available
          </div>
        </div>
      </div>

      {/* Command Squad */}
      <div className="command-squad-card">
        <div className="command-squad-header">
          <Crown size={20} />
          <h2>Command Squad</h2>
        </div>
        <div className="command-squad-content">
          {/* Platoon Leader */}
          <div className="command-role">
            <div className="role-header">
              <span className="role-title">Platoon Leader</span>
            </div>
            {organigram.platoonLeader ? (
              <div className="role-person">
                <PersonnelBadge person={organigram.platoonLeader} showDetails />
                <button
                  className="btn-icon-small danger"
                  onClick={() => updateCommandSquad({ platoonLeaderId: '' })}
                  title="Remove"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                className="btn-assign"
                onClick={() => setSelectingFor({ type: 'platoonLeader' })}
              >
                <UserPlus size={14} />
                Assign Platoon Leader
              </button>
            )}
          </div>

          {/* Helpers */}
          <div className="command-role helpers-section">
            <div className="role-header">
              <span className="role-title">Helpers</span>
              <button
                className="btn-add-helper"
                onClick={() => setSelectingFor({ type: 'helper' })}
              >
                <Plus size={14} />
                Add Helper
              </button>
            </div>
            {organigram.helpers.length > 0 ? (
              <div className="helpers-list">
                {organigram.helpers.map(helper => (
                  <div key={helper.id} className="role-person">
                    <PersonnelBadge person={helper} showDetails />
                    <button
                      className="btn-icon-small danger"
                      onClick={() => removeHelper(helper.id)}
                      title="Remove"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-helpers">No helpers assigned</p>
            )}
          </div>
        </div>
      </div>

      {/* Squads */}
      <div className="squads-section">
        <div className="squads-header">
          <h2>Squads</h2>
          {!showAddSquad ? (
            <button className="btn-primary" onClick={() => setShowAddSquad(true)}>
              <Plus size={16} />
              Add Squad
            </button>
          ) : (
            <div className="add-squad-form">
              <input
                type="text"
                placeholder="Squad name..."
                value={newSquadName}
                onChange={e => setNewSquadName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && createSquad()}
                autoFocus
              />
              <button className="btn-icon success" onClick={createSquad}>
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
            <div key={squad.id} className="squad-card">
              <div 
                className="squad-header"
                onClick={() => toggleSquad(squad.id)}
              >
                <div className="squad-title">
                  {editingSquadId === squad.id ? (
                    <input
                      type="text"
                      defaultValue={squad.name}
                      onBlur={e => {
                        updateSquad(squad.id, { name: e.target.value });
                        setEditingSquadId(null);
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          updateSquad(squad.id, { name: (e.target as HTMLInputElement).value });
                          setEditingSquadId(null);
                        }
                      }}
                      onClick={e => e.stopPropagation()}
                      autoFocus
                    />
                  ) : (
                    <h3 onDoubleClick={(e) => { e.stopPropagation(); setEditingSquadId(squad.id); }}>
                      {squad.name}
                    </h3>
                  )}
                  <span className="member-count">
                    {squad.members.length + (squad.squadLeader ? 1 : 0)} members
                  </span>
                </div>
                <div className="squad-actions">
                  <button
                    className="btn-icon-small danger"
                    onClick={e => { e.stopPropagation(); deleteSquad(squad.id); }}
                    title="Delete Squad"
                  >
                    <Trash2 size={14} />
                  </button>
                  {expandedSquads.has(squad.id) ? (
                    <ChevronUp size={18} />
                  ) : (
                    <ChevronDown size={18} />
                  )}
                </div>
              </div>

              {expandedSquads.has(squad.id) && (
                <div className="squad-content">
                  {/* Squad Leader */}
                  <div className="squad-leader-section">
                    <div className="role-header">
                      <span className="role-title">
                        <Star size={14} />
                        Squad Leader
                      </span>
                      {squad.squadLeader && (
                        <label className="acting-checkbox">
                          <input
                            type="checkbox"
                            checked={squad.squadLeaderActing}
                            onChange={e => updateSquad(squad.id, { squadLeaderActing: e.target.checked })}
                          />
                          <span>Acting Plt Ldr</span>
                        </label>
                      )}
                    </div>
                    {squad.squadLeader ? (
                      <div className="role-person">
                        <PersonnelBadge person={squad.squadLeader} showDetails />
                        <button
                          className="btn-icon-small danger"
                          onClick={() => updateSquad(squad.id, { squadLeaderId: '' })}
                          title="Remove"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        className="btn-assign"
                        onClick={() => setSelectingFor({ type: 'squadLeader', squadId: squad.id })}
                      >
                        <UserPlus size={14} />
                        Assign Squad Leader
                      </button>
                    )}
                  </div>

                  {/* Squad Members */}
                  <div className="squad-members-section">
                    <div className="members-header">
                      <span>Members</span>
                      <button
                        className="btn-add-member"
                        onClick={() => setSelectingFor({ type: 'member', squadId: squad.id })}
                      >
                        <Plus size={14} />
                        Add
                      </button>
                    </div>
                    {squad.members.length === 0 ? (
                      <p className="no-members">No members assigned</p>
                    ) : (
                      <div className="members-list">
                        {squad.members.map(member => member.personnel && (
                          <div key={member.id} className="member-row">
                            <PersonnelBadge person={member.personnel} showDetails />
                            <div className="member-actions">
                              <label className="acting-checkbox small">
                                <input
                                  type="checkbox"
                                  checked={member.isActingSquadLeader}
                                  onChange={e => updateMember(member.id, { isActingSquadLeader: e.target.checked })}
                                />
                                <span>Act. Sqd Ldr</span>
                              </label>
                              <button
                                className="btn-icon-small danger"
                                onClick={() => removeMember(member.id)}
                                title="Remove"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}

          {organigram.squads.length === 0 && (
            <div className="no-squads">
              <Shield size={48} />
              <p>No squads created yet</p>
              <button className="btn-primary" onClick={() => setShowAddSquad(true)}>
                <Plus size={16} />
                Create First Squad
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Personnel Selector Modal */}
      {selectingFor && (
        <PersonnelSelector
          onSelect={selectPerson}
          onCancel={() => setSelectingFor(null)}
        />
      )}
    </div>
  );
}
