import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Truck, Fuel, Wrench, CheckCircle, AlertTriangle, Droplets, User, UserX, Link, Unlink, Eye, History } from 'lucide-react';
import ActivityLogViewer from './ActivityLogViewer';

// Types
interface Personnel {
  id: string;
  firstName: string;
  lastName: string;
  rank: string;
  function: string;
}

interface Vehicle {
  id: string;
  licensePlate: string;
  name: string;
  vehicleType: VehicleType;
  isFunctional: boolean;
  fuelCapacity: number;
  currentFuel: number;
  notes?: string;
  // Assignment fields
  assignedToId?: string;
  customDriverRank?: string;
  customDriverName?: string;
  customDriverCompany?: string;
}

interface Trailer {
  id: string;
  licensePlate: string;
  name: string;
  trailerType: TrailerType;
  isFunctional: boolean;
  fuelCapacity?: number;  // Only for FUEL_TANKER
  currentFuel?: number;   // Only for FUEL_TANKER
  notes?: string;
  // Assignment fields
  assignedToId?: string;
  customDriverRank?: string;
  customDriverName?: string;
  customDriverCompany?: string;
}

type VehicleType = 'DURO' | 'DURO_GMTF' | 'PIRANHA' | 'EAGLE' | 'MOWAG' | 'STEYR' | 'CAR' | 'FORKLIFT' | 'OTHER';
type TrailerType = 'FUEL_TANKER' | 'CARGO' | 'KITCHEN' | 'GENERATOR' | 'OTHER';

// Labels
const VEHICLE_TYPES: Record<VehicleType, string> = {
  DURO: 'Duro',
  DURO_GMTF: 'Duro GMTF',
  PIRANHA: 'Piranha',
  EAGLE: 'Eagle',
  MOWAG: 'Mowag',
  STEYR: 'Steyr',
  CAR: 'Car (PW)',
  FORKLIFT: 'Forklift',
  OTHER: 'Other'
};

const TRAILER_TYPES: Record<TrailerType, string> = {
  FUEL_TANKER: 'Fuel Tanker',
  CARGO: 'Cargo Trailer',
  KITCHEN: 'Field Kitchen',
  GENERATOR: 'Generator',
  OTHER: 'Other'
};

const RANKS: Record<string, string> = {
  SOLDIER: 'Sdt',
  CORPORAL: 'Cpl',
  SERGEANT: 'Sgt',
  STAFF_SERGEANT: 'Sgt-Chef',
  LIEUTENANT: 'Lt'
};

export default function TransportCentral() {
  const [activeTab, setActiveTab] = useState<'overview' | 'vehicles' | 'trailers' | 'activity'>('overview');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [trailers, setTrailers] = useState<Trailer[]>([]);
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<Vehicle | Trailer | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assigningItem, setAssigningItem] = useState<{ type: 'vehicle' | 'trailer'; item: Vehicle | Trailer } | null>(null);
  const [assignmentType, setAssignmentType] = useState<'personnel' | 'custom'>('personnel');
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<string>('');
  const [customDriver, setCustomDriver] = useState({ rank: 'SOLDIER', name: '', company: '' });

  // Vehicle form state
  const [vehicleForm, setVehicleForm] = useState<Partial<Vehicle>>({
    licensePlate: '',
    name: '',
    vehicleType: 'DURO',
    isFunctional: true,
    fuelCapacity: 200,
    currentFuel: 0,
    notes: ''
  });

  // Trailer form state
  const [trailerForm, setTrailerForm] = useState<Partial<Trailer>>({
    licensePlate: '',
    name: '',
    trailerType: 'CARGO',
    isFunctional: true,
    fuelCapacity: undefined,
    currentFuel: undefined,
    notes: ''
  });

  const fetchVehicles = async () => {
    try {
      const res = await fetch('/api/vehicles');
      if (res.ok) {
        const data = await res.json();
        setVehicles(data);
      }
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      // Mock data for development
      setVehicles([
        { id: '1', licensePlate: 'M 123 456', name: 'Duro-01', vehicleType: 'DURO', isFunctional: true, fuelCapacity: 200, currentFuel: 150, notes: '' },
        { id: '2', licensePlate: 'M 123 457', name: 'Duro-02', vehicleType: 'DURO', isFunctional: true, fuelCapacity: 200, currentFuel: 80, notes: 'Recently serviced' },
        { id: '3', licensePlate: 'M 234 567', name: 'Duro GMTF-01', vehicleType: 'DURO_GMTF', isFunctional: false, fuelCapacity: 250, currentFuel: 100, notes: 'Brake issues - in repair' },
        { id: '4', licensePlate: 'M 345 678', name: 'Steyr-01', vehicleType: 'STEYR', isFunctional: true, fuelCapacity: 400, currentFuel: 350, notes: '' }
      ]);
    }
  };

  const fetchTrailers = async () => {
    try {
      const res = await fetch('/api/trailers');
      if (res.ok) {
        const data = await res.json();
        setTrailers(data);
      }
    } catch (error) {
      console.error('Error fetching trailers:', error);
      // Mock data for development
      setTrailers([
        { id: '1', licensePlate: 'M 111 000', name: 'Fuel Tanker Alpha', trailerType: 'FUEL_TANKER', isFunctional: true, fuelCapacity: 5000, currentFuel: 3500, notes: '' },
        { id: '2', licensePlate: 'M 111 001', name: 'Cargo-01', trailerType: 'CARGO', isFunctional: true, notes: '' },
        { id: '3', licensePlate: 'M 111 002', name: 'Field Kitchen', trailerType: 'KITCHEN', isFunctional: true, notes: 'For 100 pax' }
      ]);
    }
  };

  const fetchPersonnel = async () => {
    try {
      const res = await fetch('/api/personnel');
      if (res.ok) {
        const data = await res.json();
        setPersonnel(data);
      }
    } catch (error) {
      console.error('Error fetching personnel:', error);
      // Mock data for development
      setPersonnel([
        { id: '1', firstName: 'Hans', lastName: 'Müller', rank: 'SERGEANT', function: 'HEAVY_VEHICLE_DRIVER' },
        { id: '2', firstName: 'Peter', lastName: 'Schmidt', rank: 'CORPORAL', function: 'HEAVY_VEHICLE_DRIVER' },
        { id: '3', firstName: 'Max', lastName: 'Weber', rank: 'SOLDIER', function: 'LOGISTICS_HANDLER' }
      ]);
    }
  };

  useEffect(() => {
    fetchVehicles();
    fetchTrailers();
    fetchPersonnel();
  }, []);

  const getFuelPercentage = (vehicle: Vehicle) => {
    if (!vehicle.fuelCapacity || vehicle.fuelCapacity === 0) return 0;
    return Math.round((vehicle.currentFuel / vehicle.fuelCapacity) * 100);
  };

  const handleVehicleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingItem ? 'PUT' : 'POST';
      const url = editingItem ? `/api/vehicles/${editingItem.id}` : '/api/vehicles';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vehicleForm)
      });

      if (res.ok) {
        fetchVehicles();
        resetForm();
      }
    } catch (error) {
      console.error('Error saving vehicle:', error);
      // For demo, add to local state
      if (!editingItem) {
        setVehicles(prev => [...prev, { ...vehicleForm, id: Date.now().toString() } as Vehicle]);
      } else {
        setVehicles(prev => prev.map(v => v.id === editingItem.id ? { ...vehicleForm, id: editingItem.id } as Vehicle : v));
      }
      resetForm();
    }
  };

  const handleTrailerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingItem ? 'PUT' : 'POST';
      const url = editingItem ? `/api/trailers/${editingItem.id}` : '/api/trailers';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trailerForm)
      });

      if (res.ok) {
        fetchTrailers();
        resetForm();
      }
    } catch (error) {
      console.error('Error saving trailer:', error);
      // For demo, add to local state
      if (!editingItem) {
        setTrailers(prev => [...prev, { ...trailerForm, id: Date.now().toString() } as Trailer]);
      } else {
        setTrailers(prev => prev.map(t => t.id === editingItem.id ? { ...trailerForm, id: editingItem.id } as Trailer : t));
      }
      resetForm();
    }
  };

  const toggleVehicleFunctional = async (id: string, isFunctional: boolean) => {
    try {
      await fetch(`/api/vehicles/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFunctional })
      });
      setVehicles(prev => prev.map(v => v.id === id ? { ...v, isFunctional } : v));
    } catch (error) {
      console.error('Error updating vehicle:', error);
      setVehicles(prev => prev.map(v => v.id === id ? { ...v, isFunctional } : v));
    }
  };

  const toggleTrailerFunctional = async (id: string, isFunctional: boolean) => {
    try {
      await fetch(`/api/trailers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFunctional })
      });
      setTrailers(prev => prev.map(t => t.id === id ? { ...t, isFunctional } : t));
    } catch (error) {
      console.error('Error updating trailer:', error);
      setTrailers(prev => prev.map(t => t.id === id ? { ...t, isFunctional } : t));
    }
  };

  const updateFuelLevel = async (id: string, currentFuel: number) => {
    try {
      await fetch(`/api/vehicles/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentFuel })
      });
      setVehicles(prev => prev.map(v => v.id === id ? { ...v, currentFuel } : v));
    } catch (error) {
      console.error('Error updating fuel level:', error);
      setVehicles(prev => prev.map(v => v.id === id ? { ...v, currentFuel } : v));
    }
  };

  // Update fuel tanker fuel level (also updates linked supply)
  const updateTankerFuelLevel = async (id: string, currentFuel: number) => {
    try {
      await fetch(`/api/trailers/${id}/fuel`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentFuel })
      });
      setTrailers(prev => prev.map(t => t.id === id ? { ...t, currentFuel } : t));
    } catch (error) {
      console.error('Error updating tanker fuel level:', error);
      setTrailers(prev => prev.map(t => t.id === id ? { ...t, currentFuel } : t));
    }
  };

  const getTankerFuelPercentage = (trailer: Trailer) => {
    if (!trailer.fuelCapacity || trailer.fuelCapacity === 0) return 0;
    return Math.round(((trailer.currentFuel || 0) / trailer.fuelCapacity) * 100);
  };

  const deleteVehicle = async (id: string) => {
    if (!confirm('Are you sure you want to delete this vehicle?')) return;
    try {
      await fetch(`/api/vehicles/${id}`, { method: 'DELETE' });
      setVehicles(prev => prev.filter(v => v.id !== id));
    } catch (error) {
      console.error('Error deleting vehicle:', error);
      setVehicles(prev => prev.filter(v => v.id !== id));
    }
  };

  const deleteTrailer = async (id: string) => {
    if (!confirm('Are you sure you want to delete this trailer?')) return;
    try {
      await fetch(`/api/trailers/${id}`, { method: 'DELETE' });
      setTrailers(prev => prev.filter(t => t.id !== id));
    } catch (error) {
      console.error('Error deleting trailer:', error);
      setTrailers(prev => prev.filter(t => t.id !== id));
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingItem(null);
    setVehicleForm({
      licensePlate: '',
      name: '',
      vehicleType: 'DURO',
      isFunctional: true,
      fuelCapacity: 200,
      currentFuel: 0,
      notes: ''
    });
    setTrailerForm({
      licensePlate: '',
      name: '',
      trailerType: 'CARGO',
      isFunctional: true,
      fuelCapacity: undefined,
      currentFuel: undefined,
      notes: ''
    });
  };

  const editVehicle = (vehicle: Vehicle) => {
    setEditingItem(vehicle);
    setVehicleForm(vehicle);
    setActiveTab('vehicles');
    setShowForm(true);
  };

  const editTrailer = (trailer: Trailer) => {
    setEditingItem(trailer);
    setTrailerForm(trailer);
    setActiveTab('trailers');
    setShowForm(true);
  };

  // Assignment functions
  const openAssignModal = (type: 'vehicle' | 'trailer', item: Vehicle | Trailer) => {
    setAssigningItem({ type, item });
    setAssignmentType('personnel');
    setSelectedPersonnelId('');
    setCustomDriver({ rank: 'SOLDIER', name: '', company: '' });
    setShowAssignModal(true);
  };

  const closeAssignModal = () => {
    setShowAssignModal(false);
    setAssigningItem(null);
    setAssignmentType('personnel');
    setSelectedPersonnelId('');
    setCustomDriver({ rank: 'SOLDIER', name: '', company: '' });
  };

  const handleAssignment = async () => {
    if (!assigningItem) return;

    const assignmentData = assignmentType === 'personnel' 
      ? { 
          assignedToId: selectedPersonnelId || undefined,
          customDriverRank: undefined as string | undefined,
          customDriverName: undefined as string | undefined,
          customDriverCompany: undefined as string | undefined
        }
      : {
          assignedToId: undefined as string | undefined,
          customDriverRank: customDriver.rank,
          customDriverName: customDriver.name,
          customDriverCompany: customDriver.company
        };

    try {
      const endpoint = assigningItem.type === 'vehicle' 
        ? `/api/vehicles/${assigningItem.item.id}`
        : `/api/trailers/${assigningItem.item.id}`;

      await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assignmentData)
      });

      // Update local state
      if (assigningItem.type === 'vehicle') {
        setVehicles(prev => prev.map(v => 
          v.id === assigningItem.item.id ? { ...v, ...assignmentData } as Vehicle : v
        ));
      } else {
        setTrailers(prev => prev.map(t => 
          t.id === assigningItem.item.id ? { ...t, ...assignmentData } as Trailer : t
        ));
      }

      closeAssignModal();
    } catch (error) {
      console.error('Error assigning:', error);
      // Update locally anyway for demo
      if (assigningItem.type === 'vehicle') {
        setVehicles(prev => prev.map(v => 
          v.id === assigningItem.item.id ? { ...v, ...assignmentData } as Vehicle : v
        ));
      } else {
        setTrailers(prev => prev.map(t => 
          t.id === assigningItem.item.id ? { ...t, ...assignmentData } as Trailer : t
        ));
      }
      closeAssignModal();
    }
  };

  const unassign = async (type: 'vehicle' | 'trailer', id: string) => {
    const clearData: Partial<Vehicle & Trailer> = {
      assignedToId: undefined,
      customDriverRank: undefined,
      customDriverName: undefined,
      customDriverCompany: undefined
    };

    try {
      const endpoint = type === 'vehicle' ? `/api/vehicles/${id}` : `/api/trailers/${id}`;
      await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          assignedToId: null,
          customDriverRank: null,
          customDriverName: null,
          customDriverCompany: null
        })
      });
    } catch (error) {
      console.error('Error unassigning:', error);
    }

    // Update local state
    if (type === 'vehicle') {
      setVehicles(prev => prev.map(v => v.id === id ? { ...v, ...clearData } as Vehicle : v));
    } else {
      setTrailers(prev => prev.map(t => t.id === id ? { ...t, ...clearData } as Trailer : t));
    }
  };

  const isAssigned = (item: Vehicle | Trailer) => {
    return !!(item.assignedToId || item.customDriverName);
  };

  const getAssignedName = (item: Vehicle | Trailer) => {
    if (item.assignedToId) {
      const person = personnel.find(p => p.id === item.assignedToId);
      return person ? `${RANKS[person.rank] || person.rank} ${person.lastName}` : 'Unknown';
    }
    if (item.customDriverName) {
      return `${RANKS[item.customDriverRank || ''] || item.customDriverRank} ${item.customDriverName}${item.customDriverCompany ? ` (${item.customDriverCompany})` : ''}`;
    }
    return null;
  };

  // Calculate stats
  const functionalVehicles = vehicles.filter(v => v.isFunctional).length;
  const functionalTrailers = trailers.filter(t => t.isFunctional).length;
  const availableVehicles = vehicles.filter(v => v.isFunctional && !isAssigned(v)).length;
  const availableTrailers = trailers.filter(t => t.isFunctional && !isAssigned(t)).length;
  const usedVehicles = vehicles.filter(v => isAssigned(v)).length;
  const usedTrailers = trailers.filter(t => isAssigned(t)).length;
  const totalFuelCapacity = vehicles.reduce((sum, v) => sum + (v.fuelCapacity || 0), 0);
  const totalCurrentFuel = vehicles.reduce((sum, v) => sum + (v.currentFuel || 0), 0);

  return (
    <div>
      <div className="page-header">
        <h1>Transport Central</h1>
        <p>Vehicle and trailer fleet management</p>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '16px', marginBottom: '24px' }}>
        <div className="stat-card">
          <Truck size={28} color="var(--olive-dark)" style={{ marginBottom: '12px' }} />
          <div className="stat-value">{functionalVehicles}/{vehicles.length}</div>
          <div className="stat-label">Vehicles Operational</div>
        </div>
        <div className="stat-card" style={{ borderColor: availableVehicles > 0 ? 'var(--success)' : 'var(--warning)' }}>
          <CheckCircle size={28} color={availableVehicles > 0 ? 'var(--success)' : 'var(--warning)'} style={{ marginBottom: '12px' }} />
          <div className="stat-value" style={{ color: availableVehicles > 0 ? 'var(--success)' : 'var(--warning)' }}>{availableVehicles}</div>
          <div className="stat-label">Vehicles Available</div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: '28px', marginBottom: '12px' }}>🚛</div>
          <div className="stat-value">{functionalTrailers}/{trailers.length}</div>
          <div className="stat-label">Trailers Operational</div>
        </div>
        <div className="stat-card" style={{ borderColor: availableTrailers > 0 ? 'var(--success)' : 'var(--warning)' }}>
          <CheckCircle size={28} color={availableTrailers > 0 ? 'var(--success)' : 'var(--warning)'} style={{ marginBottom: '12px' }} />
          <div className="stat-value" style={{ color: availableTrailers > 0 ? 'var(--success)' : 'var(--warning)' }}>{availableTrailers}</div>
          <div className="stat-label">Trailers Available</div>
        </div>
        <div className="stat-card">
          <User size={28} color="var(--olive-dark)" style={{ marginBottom: '12px' }} />
          <div className="stat-value">{usedVehicles + usedTrailers}</div>
          <div className="stat-label">In Use</div>
        </div>
        <div className="stat-card">
          <Fuel size={28} color="var(--olive-dark)" style={{ marginBottom: '12px' }} />
          <div className="stat-value">{totalFuelCapacity > 0 ? Math.round((totalCurrentFuel / totalFuelCapacity) * 100) : 0}%</div>
          <div className="stat-label">Fleet Fuel</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '0', borderBottom: '2px solid var(--border-color)' }}>
          <button
            className={`btn ${activeTab === 'overview' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setActiveTab('overview'); resetForm(); }}
            style={{ 
              borderRadius: '8px 8px 0 0', 
              borderBottom: activeTab === 'overview' ? '2px solid var(--olive-dark)' : 'none',
              marginBottom: '-2px'
            }}
          >
            <Eye size={16} style={{ marginRight: '8px' }} />
            Overview
          </button>
          <button
            className={`btn ${activeTab === 'vehicles' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setActiveTab('vehicles'); resetForm(); }}
            style={{ 
              borderRadius: '8px 8px 0 0', 
              borderBottom: activeTab === 'vehicles' ? '2px solid var(--olive-dark)' : 'none',
              marginBottom: '-2px'
            }}
          >
            <Truck size={16} style={{ marginRight: '8px' }} />
            Vehicles ({vehicles.length})
          </button>
          <button
            className={`btn ${activeTab === 'trailers' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setActiveTab('trailers'); resetForm(); }}
            style={{ 
              borderRadius: '8px 8px 0 0', 
              borderBottom: activeTab === 'trailers' ? '2px solid var(--olive-dark)' : 'none',
              marginBottom: '-2px'
            }}
          >
            <span style={{ marginRight: '8px' }}>🚛</span>
            Trailers ({trailers.length})
          </button>
          <button
            className={`btn ${activeTab === 'activity' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setActiveTab('activity'); resetForm(); }}
            style={{ 
              borderRadius: '8px 8px 0 0', 
              borderBottom: activeTab === 'activity' ? '2px solid var(--olive-dark)' : 'none',
              marginBottom: '-2px'
            }}
          >
            <History size={16} style={{ marginRight: '8px' }} />
            Activity
          </button>
        </div>
      </div>

      {/* Add Button - only show on vehicles/trailers tabs */}
      {activeTab !== 'overview' && (
        <button className="btn btn-primary" onClick={() => setShowForm(true)} style={{ marginBottom: '20px' }}>
          <Plus size={16} /> Add {activeTab === 'vehicles' ? 'Vehicle' : 'Trailer'}
        </button>
      )}

      {/* Vehicle Form */}
      {showForm && activeTab === 'vehicles' && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <h2 className="card-title">{editingItem ? 'Edit' : 'Add New'} Vehicle</h2>
          </div>
          <form onSubmit={handleVehicleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">License Plate *</label>
                <input
                  type="text"
                  className="form-input"
                  value={vehicleForm.licensePlate || ''}
                  onChange={(e) => setVehicleForm(prev => ({ ...prev, licensePlate: e.target.value }))}
                  placeholder="M 123 456"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={vehicleForm.name || ''}
                  onChange={(e) => setVehicleForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Duro-01"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle Type *</label>
                <select
                  className="form-select"
                  value={vehicleForm.vehicleType || 'DURO'}
                  onChange={(e) => setVehicleForm(prev => ({ ...prev, vehicleType: e.target.value as VehicleType }))}
                  required
                >
                  {Object.entries(VEHICLE_TYPES).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Fuel Capacity (L) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={vehicleForm.fuelCapacity || ''}
                  onChange={(e) => setVehicleForm(prev => ({ ...prev, fuelCapacity: parseFloat(e.target.value) || 0 }))}
                  placeholder="200"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Current Fuel (L)</label>
                <input
                  type="number"
                  className="form-input"
                  value={vehicleForm.currentFuel || ''}
                  onChange={(e) => setVehicleForm(prev => ({ ...prev, currentFuel: parseFloat(e.target.value) || 0 }))}
                  placeholder="150"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={vehicleForm.isFunctional ? 'true' : 'false'}
                  onChange={(e) => setVehicleForm(prev => ({ ...prev, isFunctional: e.target.value === 'true' }))}
                >
                  <option value="true">Operational</option>
                  <option value="false">In Repair</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                className="form-textarea"
                value={vehicleForm.notes || ''}
                onChange={(e) => setVehicleForm(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Maintenance info, special equipment, etc."
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
              <button type="submit" className="btn btn-primary">{editingItem ? 'Update' : 'Add'} Vehicle</button>
            </div>
          </form>
        </div>
      )}

      {/* Trailer Form */}
      {showForm && activeTab === 'trailers' && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <h2 className="card-title">{editingItem ? 'Edit' : 'Add New'} Trailer</h2>
          </div>
          <form onSubmit={handleTrailerSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">License Plate *</label>
                <input
                  type="text"
                  className="form-input"
                  value={trailerForm.licensePlate || ''}
                  onChange={(e) => setTrailerForm(prev => ({ ...prev, licensePlate: e.target.value }))}
                  placeholder="M 111 000"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Trailer Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={trailerForm.name || ''}
                  onChange={(e) => setTrailerForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Fuel Tanker Alpha"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Trailer Type *</label>
                <select
                  className="form-select"
                  value={trailerForm.trailerType || 'CARGO'}
                  onChange={(e) => {
                    const newType = e.target.value as TrailerType;
                    setTrailerForm(prev => ({
                      ...prev,
                      trailerType: newType,
                      // Reset fuel fields if not a fuel tanker
                      fuelCapacity: newType === 'FUEL_TANKER' ? (prev.fuelCapacity || 5000) : undefined,
                      currentFuel: newType === 'FUEL_TANKER' ? (prev.currentFuel || 0) : undefined
                    }));
                  }}
                  required
                >
                  {Object.entries(TRAILER_TYPES).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Fuel Tanker specific fields */}
            {trailerForm.trailerType === 'FUEL_TANKER' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginTop: '16px', padding: '16px', background: 'rgba(76, 175, 80, 0.1)', borderRadius: '8px', border: '1px solid var(--success)' }}>
                <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <Droplets size={20} color="var(--success)" />
                  <strong style={{ color: 'var(--success)' }}>Fuel Tanker Configuration</strong>
                  <span style={{ fontSize: '12px', opacity: 0.7 }}>(Creates linked Class III Supply item)</span>
                </div>
                <div className="form-group">
                  <label className="form-label">Fuel Capacity (L) *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={trailerForm.fuelCapacity || ''}
                    onChange={(e) => setTrailerForm(prev => ({ ...prev, fuelCapacity: parseFloat(e.target.value) || 0 }))}
                    placeholder="5000"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Current Fuel Level (L)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={trailerForm.currentFuel || ''}
                    onChange={(e) => setTrailerForm(prev => ({ ...prev, currentFuel: parseFloat(e.target.value) || 0 }))}
                    placeholder="0"
                    max={trailerForm.fuelCapacity}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fill Percentage</label>
                  <div style={{ 
                    padding: '10px', 
                    background: 'var(--bg-primary)', 
                    borderRadius: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <div style={{
                      flex: 1,
                      height: '8px',
                      background: 'var(--border-color)',
                      borderRadius: '4px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        width: `${trailerForm.fuelCapacity ? Math.round(((trailerForm.currentFuel || 0) / trailerForm.fuelCapacity) * 100) : 0}%`,
                        height: '100%',
                        background: 'var(--success)',
                        transition: 'width 0.3s ease'
                      }} />
                    </div>
                    <span style={{ fontWeight: 'bold', minWidth: '40px' }}>
                      {trailerForm.fuelCapacity ? Math.round(((trailerForm.currentFuel || 0) / trailerForm.fuelCapacity) * 100) : 0}%
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={trailerForm.isFunctional ? 'true' : 'false'}
                  onChange={(e) => setTrailerForm(prev => ({ ...prev, isFunctional: e.target.value === 'true' }))}
                >
                  <option value="true">Operational</option>
                  <option value="false">In Repair</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <input
                  type="text"
                  className="form-input"
                  value={trailerForm.notes || ''}
                  onChange={(e) => setTrailerForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Capacity, special info..."
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
              <button type="submit" className="btn btn-primary">{editingItem ? 'Update' : 'Add'} Trailer</button>
            </div>
          </form>
        </div>
      )}

      {/* Overview Tab Content */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Available Section */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle color="var(--success)" size={20} />
                Available ({availableVehicles + availableTrailers})
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
              {/* Available Vehicles */}
              {vehicles.filter(v => v.isFunctional && !isAssigned(v)).map(vehicle => (
                <div key={vehicle.id} style={{
                  padding: '16px',
                  background: 'var(--bg-secondary)',
                  borderRadius: '8px',
                  border: '2px solid var(--success)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <Truck size={16} color="var(--olive-dark)" />
                      <span style={{ fontWeight: 'bold' }}>{vehicle.name}</span>
                      <span style={{ 
                        fontSize: '10px', 
                        padding: '2px 6px', 
                        background: 'var(--success)', 
                        color: 'white', 
                        borderRadius: '4px' 
                      }}>AVAILABLE</span>
                    </div>
                    <div style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}>{vehicle.licensePlate}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {VEHICLE_TYPES[vehicle.vehicleType]} • Fuel: {getFuelPercentage(vehicle)}%
                    </div>
                  </div>
                  <button 
                    className="btn btn-small btn-primary"
                    onClick={() => openAssignModal('vehicle', vehicle)}
                    style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Link size={12} /> Assign
                  </button>
                </div>
              ))}
              
              {/* Available Trailers */}
              {trailers.filter(t => t.isFunctional && !isAssigned(t)).map(trailer => (
                <div key={trailer.id} style={{
                  padding: '16px',
                  background: 'var(--bg-secondary)',
                  borderRadius: '8px',
                  border: '2px solid var(--success)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '16px' }}>🚛</span>
                      <span style={{ fontWeight: 'bold' }}>{trailer.name}</span>
                      <span style={{ 
                        fontSize: '10px', 
                        padding: '2px 6px', 
                        background: 'var(--success)', 
                        color: 'white', 
                        borderRadius: '4px' 
                      }}>AVAILABLE</span>
                    </div>
                    <div style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}>{trailer.licensePlate}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {TRAILER_TYPES[trailer.trailerType]}
                      {trailer.trailerType === 'FUEL_TANKER' && trailer.fuelCapacity && ` • ${getTankerFuelPercentage(trailer)}% full`}
                    </div>
                  </div>
                  <button 
                    className="btn btn-small btn-primary"
                    onClick={() => openAssignModal('trailer', trailer)}
                    style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Link size={12} /> Assign
                  </button>
                </div>
              ))}

              {availableVehicles + availableTrailers === 0 && (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', opacity: 0.6 }}>
                  No vehicles or trailers available. All are either in use or non-functional.
                </div>
              )}
            </div>
          </div>

          {/* In Use Section */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <User color="var(--olive-dark)" size={20} />
                In Use ({usedVehicles + usedTrailers})
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
              {/* Used Vehicles */}
              {vehicles.filter(v => isAssigned(v)).map(vehicle => (
                <div key={vehicle.id} style={{
                  padding: '16px',
                  background: 'var(--bg-secondary)',
                  borderRadius: '8px',
                  border: '2px solid var(--olive-dark)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <Truck size={16} color="var(--olive-dark)" />
                      <span style={{ fontWeight: 'bold' }}>{vehicle.name}</span>
                      <span style={{ 
                        fontSize: '10px', 
                        padding: '2px 6px', 
                        background: 'var(--olive-dark)', 
                        color: 'white', 
                        borderRadius: '4px' 
                      }}>IN USE</span>
                    </div>
                    <div style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}>{vehicle.licensePlate}</div>
                    <div style={{ 
                      fontSize: '13px', 
                      marginTop: '8px', 
                      padding: '6px 10px', 
                      background: 'var(--bg-tertiary)', 
                      borderRadius: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      <User size={14} />
                      <span style={{ fontWeight: '500' }}>{getAssignedName(vehicle)}</span>
                    </div>
                  </div>
                  <button 
                    className="btn btn-small btn-secondary"
                    onClick={() => unassign('vehicle', vehicle.id)}
                    style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Unlink size={12} /> Release
                  </button>
                </div>
              ))}

              {/* Used Trailers */}
              {trailers.filter(t => isAssigned(t)).map(trailer => (
                <div key={trailer.id} style={{
                  padding: '16px',
                  background: 'var(--bg-secondary)',
                  borderRadius: '8px',
                  border: '2px solid var(--olive-dark)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '16px' }}>🚛</span>
                      <span style={{ fontWeight: 'bold' }}>{trailer.name}</span>
                      <span style={{ 
                        fontSize: '10px', 
                        padding: '2px 6px', 
                        background: 'var(--olive-dark)', 
                        color: 'white', 
                        borderRadius: '4px' 
                      }}>IN USE</span>
                    </div>
                    <div style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}>{trailer.licensePlate}</div>
                    <div style={{ 
                      fontSize: '13px', 
                      marginTop: '8px', 
                      padding: '6px 10px', 
                      background: 'var(--bg-tertiary)', 
                      borderRadius: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      <User size={14} />
                      <span style={{ fontWeight: '500' }}>{getAssignedName(trailer)}</span>
                    </div>
                  </div>
                  <button 
                    className="btn btn-small btn-secondary"
                    onClick={() => unassign('trailer', trailer.id)}
                    style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Unlink size={12} /> Release
                  </button>
                </div>
              ))}

              {usedVehicles + usedTrailers === 0 && (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', opacity: 0.6 }}>
                  No vehicles or trailers currently in use.
                </div>
              )}
            </div>
          </div>

          {/* Non-Functional Section */}
          {vehicles.filter(v => !v.isFunctional).length + trailers.filter(t => !t.isFunctional).length > 0 && (
            <div className="card" style={{ borderLeft: '4px solid var(--warning)' }}>
              <div className="card-header">
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Wrench color="var(--warning)" size={20} />
                  In Repair ({vehicles.filter(v => !v.isFunctional).length + trailers.filter(t => !t.isFunctional).length})
                </h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                {vehicles.filter(v => !v.isFunctional).map(vehicle => (
                  <div key={vehicle.id} style={{
                    padding: '16px',
                    background: 'var(--bg-secondary)',
                    borderRadius: '8px',
                    border: '1px solid var(--warning)',
                    opacity: 0.8
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <Truck size={16} color="var(--warning)" />
                      <span style={{ fontWeight: 'bold' }}>{vehicle.name}</span>
                    </div>
                    <div style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}>{vehicle.licensePlate}</div>
                    {vehicle.notes && (
                      <div style={{ fontSize: '12px', color: 'var(--warning)', marginTop: '8px' }}>{vehicle.notes}</div>
                    )}
                  </div>
                ))}
                {trailers.filter(t => !t.isFunctional).map(trailer => (
                  <div key={trailer.id} style={{
                    padding: '16px',
                    background: 'var(--bg-secondary)',
                    borderRadius: '8px',
                    border: '1px solid var(--warning)',
                    opacity: 0.8
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '16px' }}>🚛</span>
                      <span style={{ fontWeight: 'bold' }}>{trailer.name}</span>
                    </div>
                    <div style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}>{trailer.licensePlate}</div>
                    {trailer.notes && (
                      <div style={{ fontSize: '12px', color: 'var(--warning)', marginTop: '8px' }}>{trailer.notes}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Vehicles Table */}
      {activeTab === 'vehicles' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Vehicle Fleet</h2>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>License Plate</th>
                <th>Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>Fuel Level</th>
                <th>Quick Fuel</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map(vehicle => (
                <tr key={vehicle.id} style={{ opacity: vehicle.isFunctional ? 1 : 0.7 }}>
                  <td>
                    <strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>{vehicle.licensePlate}</strong>
                  </td>
                  <td>{vehicle.name}</td>
                  <td>{VEHICLE_TYPES[vehicle.vehicleType]}</td>
                  <td>
                    <button
                      className={`status ${vehicle.isFunctional ? 'status-operational' : 'status-repair'}`}
                      onClick={() => toggleVehicleFunctional(vehicle.id, !vehicle.isFunctional)}
                      style={{ border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                    >
                      {vehicle.isFunctional ? <CheckCircle size={12} /> : <Wrench size={12} />}
                      {vehicle.isFunctional ? 'Operational' : 'In Repair'}
                    </button>
                  </td>
                  <td>
                    <div>
                      <div style={{ fontSize: '12px', marginBottom: '4px' }}>
                        {vehicle.currentFuel}L / {vehicle.fuelCapacity}L ({getFuelPercentage(vehicle)}%)
                      </div>
                      <div style={{
                        width: '100px',
                        height: '8px',
                        background: 'var(--border-color)',
                        borderRadius: '4px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          width: `${getFuelPercentage(vehicle)}%`,
                          height: '100%',
                          background: getFuelPercentage(vehicle) > 75 ? 'var(--success)' :
                                     getFuelPercentage(vehicle) > 25 ? 'var(--warning)' : 'var(--error)',
                          transition: 'width 0.3s ease'
                        }} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                      <Fuel size={12} />
                      <input
                        type="number"
                        style={{
                          width: '60px',
                          padding: '2px 4px',
                          fontSize: '12px',
                          border: '1px solid var(--border-color)',
                          borderRadius: '4px'
                        }}
                        placeholder="Level"
                        max={vehicle.fuelCapacity}
                        onBlur={(e) => {
                          const value = parseFloat(e.target.value);
                          if (value >= 0 && value <= vehicle.fuelCapacity) {
                            updateFuelLevel(vehicle.id, value);
                            e.target.value = '';
                          }
                        }}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.currentTarget.blur();
                          }
                        }}
                      />
                    </div>
                  </td>
                  <td>
                    {vehicle.notes ? (
                      <div style={{ fontSize: '12px', maxWidth: '150px' }}>{vehicle.notes}</div>
                    ) : (
                      <span style={{ opacity: 0.5 }}>-</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-small btn-secondary" onClick={() => editVehicle(vehicle)}>
                        <Edit2 size={12} />
                      </button>
                      <button className="btn btn-small btn-danger" onClick={() => deleteVehicle(vehicle.id)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {vehicles.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
                    No vehicles registered. Click "Add Vehicle" to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Trailers Table */}
      {activeTab === 'trailers' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Trailer Fleet</h2>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>License Plate</th>
                <th>Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>Fuel Level</th>
                <th>Quick Update</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {trailers.map(trailer => (
                <tr key={trailer.id} style={{ opacity: trailer.isFunctional ? 1 : 0.7 }}>
                  <td>
                    <strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>{trailer.licensePlate}</strong>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {trailer.trailerType === 'FUEL_TANKER' && <Droplets size={14} color="var(--success)" />}
                      {trailer.name}
                    </div>
                  </td>
                  <td>{TRAILER_TYPES[trailer.trailerType]}</td>
                  <td>
                    <button
                      className={`status ${trailer.isFunctional ? 'status-operational' : 'status-repair'}`}
                      onClick={() => toggleTrailerFunctional(trailer.id, !trailer.isFunctional)}
                      style={{ border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                    >
                      {trailer.isFunctional ? <CheckCircle size={12} /> : <Wrench size={12} />}
                      {trailer.isFunctional ? 'Operational' : 'In Repair'}
                    </button>
                  </td>
                  <td>
                    {trailer.trailerType === 'FUEL_TANKER' && trailer.fuelCapacity ? (
                      <div>
                        <div style={{ fontSize: '12px', marginBottom: '4px' }}>
                          {trailer.currentFuel || 0}L / {trailer.fuelCapacity}L ({getTankerFuelPercentage(trailer)}%)
                        </div>
                        <div style={{
                          width: '100px',
                          height: '8px',
                          background: 'var(--border-color)',
                          borderRadius: '4px',
                          overflow: 'hidden'
                        }}>
                          <div style={{
                            width: `${getTankerFuelPercentage(trailer)}%`,
                            height: '100%',
                            background: getTankerFuelPercentage(trailer) > 75 ? 'var(--success)' :
                                       getTankerFuelPercentage(trailer) > 25 ? 'var(--warning)' : 'var(--error)',
                            transition: 'width 0.3s ease'
                          }} />
                        </div>
                      </div>
                    ) : (
                      <span style={{ opacity: 0.5 }}>N/A</span>
                    )}
                  </td>
                  <td>
                    {trailer.trailerType === 'FUEL_TANKER' && trailer.fuelCapacity && (
                      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                        <Droplets size={12} color="var(--success)" />
                        <input
                          type="number"
                          style={{
                            width: '70px',
                            padding: '2px 4px',
                            fontSize: '12px',
                            border: '1px solid var(--border-color)',
                            borderRadius: '4px'
                          }}
                          placeholder="Liters"
                          max={trailer.fuelCapacity}
                          onBlur={(e) => {
                            const value = parseFloat(e.target.value);
                            if (value >= 0 && value <= trailer.fuelCapacity!) {
                              updateTankerFuelLevel(trailer.id, value);
                              e.target.value = '';
                            }
                          }}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.currentTarget.blur();
                            }
                          }}
                        />
                      </div>
                    )}
                  </td>
                  <td>
                    {trailer.notes ? (
                      <div style={{ fontSize: '12px', maxWidth: '200px' }}>{trailer.notes}</div>
                    ) : (
                      <span style={{ opacity: 0.5 }}>-</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-small btn-secondary" onClick={() => editTrailer(trailer)}>
                        <Edit2 size={12} />
                      </button>
                      <button className="btn btn-small btn-danger" onClick={() => deleteTrailer(trailer.id)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {trailers.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
                    No trailers registered. Click "Add Trailer" to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Activity Log Tab */}
      {activeTab === 'activity' && (
        <div className="card" style={{ height: '600px' }}>
          <ActivityLogViewer 
            moduleFilter="TRANSPORT" 
            showFilters={false} 
            limit={50}
            title="Transport Activity"
            compact={false}
          />
        </div>
      )}

      {/* Vehicles needing attention */}
      {activeTab !== 'activity' && vehicles.filter(v => !v.isFunctional || getFuelPercentage(v) < 25).length > 0 && (
        <div className="card" style={{ marginTop: '20px', borderLeft: '4px solid var(--warning)' }}>
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle color="var(--warning)" size={20} />
              Vehicles Requiring Attention
            </h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px' }}>
            {vehicles.filter(v => !v.isFunctional || getFuelPercentage(v) < 25).map(vehicle => (
              <div key={vehicle.id} style={{
                padding: '12px',
                background: 'var(--bg-secondary)',
                borderRadius: '8px',
                border: '1px solid var(--border-color)'
              }}>
                <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{vehicle.name}</div>
                <div style={{ fontSize: '12px', fontFamily: 'monospace' }}>{vehicle.licensePlate}</div>
                {!vehicle.isFunctional && (
                  <div style={{ color: 'var(--error)', fontSize: '12px', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Wrench size={12} /> In Repair
                  </div>
                )}
                {vehicle.isFunctional && getFuelPercentage(vehicle) < 25 && (
                  <div style={{ color: 'var(--warning)', fontSize: '12px', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Fuel size={12} /> Low Fuel ({getFuelPercentage(vehicle)}%)
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {showAssignModal && assigningItem && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ 
            width: '450px', 
            maxHeight: '90vh', 
            overflow: 'auto',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
          }}>
            <div className="card-header" style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              borderBottom: '1px solid var(--border-color)',
              paddingBottom: '12px'
            }}>
              <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Link size={20} color="var(--olive-dark)" />
                Assign {assigningItem.type === 'vehicle' ? 'Vehicle' : 'Trailer'}
              </h2>
              <button 
                className="btn btn-small btn-secondary" 
                onClick={closeAssignModal}
                style={{ padding: '4px 8px' }}
              >
                ✕
              </button>
            </div>

            {/* Item Info */}
            <div style={{ 
              padding: '12px', 
              background: 'var(--bg-secondary)', 
              borderRadius: '8px', 
              marginBottom: '20px' 
            }}>
              <div style={{ fontWeight: 'bold' }}>
                {assigningItem.type === 'vehicle' 
                  ? (assigningItem.item as Vehicle).name 
                  : (assigningItem.item as Trailer).name}
              </div>
              <div style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}>
                {assigningItem.item.licensePlate}
              </div>
            </div>

            {/* Assignment Type Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
              <button
                className={`btn ${assignmentType === 'personnel' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAssignmentType('personnel')}
                style={{ flex: 1 }}
              >
                <User size={16} style={{ marginRight: '8px' }} />
                From Personnel
              </button>
              <button
                className={`btn ${assignmentType === 'custom' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAssignmentType('custom')}
                style={{ flex: 1 }}
              >
                <UserX size={16} style={{ marginRight: '8px' }} />
                Custom Driver
              </button>
            </div>

            {/* Personnel Selection */}
            {assignmentType === 'personnel' && (
              <div className="form-group">
                <label className="form-label">Select Personnel</label>
                <select
                  className="form-select"
                  value={selectedPersonnelId}
                  onChange={(e) => setSelectedPersonnelId(e.target.value)}
                >
                  <option value="">-- Select a person --</option>
                  {personnel.filter(p => 
                    p.function === 'HEAVY_VEHICLE_DRIVER' || 
                    p.function === 'LOGISTICS_HANDLER'
                  ).map(person => (
                    <option key={person.id} value={person.id}>
                      {RANKS[person.rank] || person.rank} {person.firstName} {person.lastName}
                    </option>
                  ))}
                  {personnel.filter(p => 
                    p.function !== 'HEAVY_VEHICLE_DRIVER' && 
                    p.function !== 'LOGISTICS_HANDLER'
                  ).length > 0 && (
                    <optgroup label="Other Personnel">
                      {personnel.filter(p => 
                        p.function !== 'HEAVY_VEHICLE_DRIVER' && 
                        p.function !== 'LOGISTICS_HANDLER'
                      ).map(person => (
                        <option key={person.id} value={person.id}>
                          {RANKS[person.rank] || person.rank} {person.firstName} {person.lastName}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
                {personnel.length === 0 && (
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
                    No personnel available. Add personnel in the Personnel tab or use a custom driver.
                  </p>
                )}
              </div>
            )}

            {/* Custom Driver Form */}
            {assignmentType === 'custom' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Rank</label>
                  <select
                    className="form-select"
                    value={customDriver.rank}
                    onChange={(e) => setCustomDriver(prev => ({ ...prev, rank: e.target.value }))}
                  >
                    {Object.entries(RANKS).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={customDriver.name}
                    onChange={(e) => setCustomDriver(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Last name"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Company Number (optional)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={customDriver.company}
                    onChange={(e) => setCustomDriver(prev => ({ ...prev, company: e.target.value }))}
                    placeholder="e.g., Cp log 1"
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '24px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={closeAssignModal}>
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={handleAssignment}
                disabled={
                  (assignmentType === 'personnel' && !selectedPersonnelId) ||
                  (assignmentType === 'custom' && !customDriver.name.trim())
                }
              >
                <Link size={14} style={{ marginRight: '6px' }} />
                Assign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
