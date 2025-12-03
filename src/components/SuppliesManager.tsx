import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Package, AlertTriangle, ChevronDown, ChevronRight, Link, Wrench } from 'lucide-react';

// Types
interface Supply {
  id: string;
  natoClass: NATOSupplyClass;
  name: string;
  quantity: number;
  unit: string;
  description?: string;
  minLevel?: number;
  linkedTrailerId?: string; // If linked to a fuel tanker
}

interface Trailer {
  id: string;
  name: string;
  isFunctional: boolean;
}

type NATOSupplyClass = 
  | 'CLASS_I' 
  | 'CLASS_II' 
  | 'CLASS_III' 
  | 'CLASS_IV' 
  | 'CLASS_V' 
  | 'CLASS_VI' 
  | 'CLASS_VII' 
  | 'CLASS_VIII' 
  | 'CLASS_IX' 
  | 'CLASS_X';

// NATO Supply Class definitions
const NATO_CLASSES: Record<NATOSupplyClass, { name: string; description: string; icon: string }> = {
  CLASS_I: { 
    name: 'Class I - Subsistence', 
    description: 'Food, rations, water, and beverages',
    icon: '🍞'
  },
  CLASS_II: { 
    name: 'Class II - Clothing & Equipment', 
    description: 'Clothing, individual equipment, tools, hand tools, admin supplies',
    icon: '👕'
  },
  CLASS_III: { 
    name: 'Class III - POL', 
    description: 'Petroleum, oils, lubricants, fuels',
    icon: '⛽'
  },
  CLASS_IV: { 
    name: 'Class IV - Construction', 
    description: 'Construction and fortification materials, barrier materials',
    icon: '🏗️'
  },
  CLASS_V: { 
    name: 'Class V - Ammunition', 
    description: 'Ammunition, explosives, chemical agents',
    icon: '💥'
  },
  CLASS_VI: { 
    name: 'Class VI - Personal Demand', 
    description: 'Personal demand items, hygiene products, snacks',
    icon: '🧴'
  },
  CLASS_VII: { 
    name: 'Class VII - Major End Items', 
    description: 'Major end items like vehicles, aircraft, weapons systems',
    icon: '🚛'
  },
  CLASS_VIII: { 
    name: 'Class VIII - Medical', 
    description: 'Medical material, pharmaceuticals, blood',
    icon: '💊'
  },
  CLASS_IX: { 
    name: 'Class IX - Repair Parts', 
    description: 'Repair parts and components for equipment maintenance',
    icon: '🔧'
  },
  CLASS_X: { 
    name: 'Class X - Miscellaneous', 
    description: 'Non-military programs, agriculture, economic development',
    icon: '📦'
  }
};

const UNITS = ['pcs', 'kg', 'L', 'boxes', 'pallets', 'cases', 'rolls', 'bottles', 'cans', 'bags'];

export default function SuppliesManager() {
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [trailers, setTrailers] = useState<Trailer[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingSupply, setEditingSupply] = useState<Supply | null>(null);
  const [expandedClasses, setExpandedClasses] = useState<Set<NATOSupplyClass>>(new Set(['CLASS_I', 'CLASS_III', 'CLASS_V']));
  const [filterClass, setFilterClass] = useState<NATOSupplyClass | 'ALL'>('ALL');

  const [formData, setFormData] = useState<Partial<Supply>>({
    natoClass: 'CLASS_I',
    name: '',
    quantity: 0,
    unit: 'pcs',
    description: '',
    minLevel: undefined
  });

  const fetchSupplies = async () => {
    try {
      const res = await fetch('/api/supplies');
      if (res.ok) {
        const data = await res.json();
        setSupplies(data);
      }
    } catch (error) {
      console.error('Error fetching supplies:', error);
      // Mock data for development
      setSupplies([
        { id: '1', natoClass: 'CLASS_I', name: 'Combat Rations (EPA)', quantity: 500, unit: 'pcs', description: 'Emergency rations for 24h', minLevel: 100 },
        { id: '2', natoClass: 'CLASS_I', name: 'Drinking Water', quantity: 2000, unit: 'L', description: 'Bottled water 1.5L', minLevel: 500 },
        { id: '3', natoClass: 'CLASS_II', name: 'Combat Boots', quantity: 50, unit: 'pcs', description: 'Sizes 40-46', minLevel: 20 },
        { id: '4', natoClass: 'CLASS_III', name: 'Diesel Fuel', quantity: 5000, unit: 'L', description: 'For vehicles', minLevel: 1000 },
        { id: '5', natoClass: 'CLASS_III', name: 'Engine Oil 10W-40', quantity: 200, unit: 'L', minLevel: 50 },
        { id: '6', natoClass: 'CLASS_V', name: '5.56mm NATO', quantity: 25000, unit: 'pcs', description: 'Ball ammunition', minLevel: 5000 },
        { id: '7', natoClass: 'CLASS_V', name: '9mm Parabellum', quantity: 10000, unit: 'pcs', minLevel: 2000 },
        { id: '8', natoClass: 'CLASS_VIII', name: 'First Aid Kits', quantity: 100, unit: 'pcs', description: 'Individual soldier kits', minLevel: 30 },
        { id: '9', natoClass: 'CLASS_IX', name: 'Duro Brake Pads', quantity: 24, unit: 'pcs', description: 'Front and rear sets', minLevel: 8 },
        { id: '10', natoClass: 'CLASS_VI', name: 'Toiletries Kits', quantity: 150, unit: 'pcs', description: 'Soap, toothpaste, razors', minLevel: 50 }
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
    }
  };

  // Check if a linked trailer is in repair
  const isLinkedTrailerInRepair = (linkedTrailerId?: string): boolean => {
    if (!linkedTrailerId) return false;
    const trailer = trailers.find(t => t.id === linkedTrailerId);
    return trailer ? !trailer.isFunctional : false;
  };

  useEffect(() => {
    fetchSupplies();
    fetchTrailers();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingSupply ? 'PUT' : 'POST';
      const url = editingSupply ? `/api/supplies/${editingSupply.id}` : '/api/supplies';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        fetchSupplies();
        resetForm();
      }
    } catch (error) {
      console.error('Error saving supply:', error);
      // For demo, update local state
      if (!editingSupply) {
        setSupplies(prev => [...prev, { ...formData, id: Date.now().toString() } as Supply]);
      } else {
        setSupplies(prev => prev.map(s => s.id === editingSupply.id ? { ...formData, id: editingSupply.id } as Supply : s));
      }
      resetForm();
    }
  };

  const handleEdit = (supply: Supply) => {
    setEditingSupply(supply);
    setFormData(supply);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this supply item?')) return;
    try {
      await fetch(`/api/supplies/${id}`, { method: 'DELETE' });
      setSupplies(prev => prev.filter(s => s.id !== id));
    } catch (error) {
      console.error('Error deleting supply:', error);
      setSupplies(prev => prev.filter(s => s.id !== id));
    }
  };

  const updateQuantity = async (id: string, quantity: number) => {
    try {
      await fetch(`/api/supplies/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity })
      });
      setSupplies(prev => prev.map(s => s.id === id ? { ...s, quantity } : s));
    } catch (error) {
      console.error('Error updating quantity:', error);
      setSupplies(prev => prev.map(s => s.id === id ? { ...s, quantity } : s));
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingSupply(null);
    setFormData({
      natoClass: 'CLASS_I',
      name: '',
      quantity: 0,
      unit: 'pcs',
      description: '',
      minLevel: undefined
    });
  };

  const toggleClass = (natoClass: NATOSupplyClass) => {
    setExpandedClasses(prev => {
      const newSet = new Set(prev);
      if (newSet.has(natoClass)) {
        newSet.delete(natoClass);
      } else {
        newSet.add(natoClass);
      }
      return newSet;
    });
  };

  // Group supplies by NATO class
  const suppliesByClass = supplies.reduce((acc, supply) => {
    if (!acc[supply.natoClass]) {
      acc[supply.natoClass] = [];
    }
    acc[supply.natoClass].push(supply);
    return acc;
  }, {} as Record<NATOSupplyClass, Supply[]>);

  // Check if supply is below minimum level
  const isBelowMin = (supply: Supply) => supply.minLevel && supply.quantity < supply.minLevel;

  // Calculate stats
  const totalItems = supplies.length;
  const lowStockItems = supplies.filter(s => isBelowMin(s)).length;
  const classesWithItems = Object.keys(suppliesByClass).length;

  // Filter supplies for display
  const filteredClasses = filterClass === 'ALL' 
    ? (Object.keys(NATO_CLASSES) as NATOSupplyClass[])
    : [filterClass];

  return (
    <div>
      <div className="page-header">
        <h1>Supply Inventory</h1>
        <p>NATO Supply Class Inventory System</p>
      </div>

      {/* Stats Cards */}
      <div className="dashboard-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <Package size={32} color="var(--olive-dark)" style={{ marginBottom: '16px' }} />
          <div className="stat-value">{totalItems}</div>
          <div className="stat-label">Total Supply Items</div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: '32px', marginBottom: '16px' }}>📊</div>
          <div className="stat-value">{classesWithItems}/10</div>
          <div className="stat-label">Active NATO Classes</div>
        </div>
        <div className="stat-card" style={{ borderColor: lowStockItems > 0 ? 'var(--warning)' : undefined }}>
          <AlertTriangle size={32} color={lowStockItems > 0 ? 'var(--warning)' : 'var(--olive-dark)'} style={{ marginBottom: '16px' }} />
          <div className="stat-value" style={{ color: lowStockItems > 0 ? 'var(--warning)' : undefined }}>{lowStockItems}</div>
          <div className="stat-label">Low Stock Alerts</div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: '32px', marginBottom: '16px' }}>🎯</div>
          <div className="stat-value">{totalItems > 0 ? Math.round(((totalItems - lowStockItems) / totalItems) * 100) : 100}%</div>
          <div className="stat-label">Stock Level OK</div>
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} /> Add Supply Item
        </button>
        <select
          className="form-select"
          value={filterClass}
          onChange={(e) => setFilterClass(e.target.value as NATOSupplyClass | 'ALL')}
          style={{ width: '250px' }}
        >
          <option value="ALL">All NATO Classes</option>
          {(Object.keys(NATO_CLASSES) as NATOSupplyClass[]).map(cls => (
            <option key={cls} value={cls}>
              {NATO_CLASSES[cls].icon} {NATO_CLASSES[cls].name}
            </option>
          ))}
        </select>
        <button 
          className="btn btn-secondary"
          onClick={() => setExpandedClasses(new Set(Object.keys(NATO_CLASSES) as NATOSupplyClass[]))}
        >
          Expand All
        </button>
        <button 
          className="btn btn-secondary"
          onClick={() => setExpandedClasses(new Set())}
        >
          Collapse All
        </button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <h2 className="card-title">{editingSupply ? 'Edit' : 'Add New'} Supply Item</h2>
          </div>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">NATO Class *</label>
                <select
                  className="form-select"
                  value={formData.natoClass || 'CLASS_I'}
                  onChange={(e) => setFormData(prev => ({ ...prev, natoClass: e.target.value as NATOSupplyClass }))}
                  required
                >
                  {(Object.keys(NATO_CLASSES) as NATOSupplyClass[]).map(cls => (
                    <option key={cls} value={cls}>
                      {NATO_CLASSES[cls].icon} {NATO_CLASSES[cls].name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Item Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Combat Rations (EPA)"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.description || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional details..."
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Quantity *</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.quantity || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, quantity: parseFloat(e.target.value) || 0 }))}
                  placeholder="0"
                  min="0"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Unit *</label>
                <select
                  className="form-select"
                  value={formData.unit || 'pcs'}
                  onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                  required
                >
                  {UNITS.map(unit => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Minimum Level (Alert)</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.minLevel || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, minLevel: e.target.value ? parseFloat(e.target.value) : undefined }))}
                  placeholder="Optional - triggers low stock alert"
                  min="0"
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
              <button type="submit" className="btn btn-primary">{editingSupply ? 'Update' : 'Add'} Supply</button>
            </div>
          </form>
        </div>
      )}

      {/* NATO Classes Accordion */}
      {filteredClasses.map(natoClass => {
        const classSupplies = suppliesByClass[natoClass] || [];
        const isExpanded = expandedClasses.has(natoClass);
        const hasLowStock = classSupplies.some(s => isBelowMin(s));

        return (
          <div key={natoClass} className="card" style={{ 
            marginBottom: '12px',
            borderLeft: hasLowStock ? '4px solid var(--warning)' : undefined
          }}>
            <div 
              className="card-header" 
              onClick={() => toggleClass(natoClass)}
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                <span style={{ fontSize: '24px' }}>{NATO_CLASSES[natoClass].icon}</span>
                <div>
                  <h3 className="card-title" style={{ margin: 0 }}>{NATO_CLASSES[natoClass].name}</h3>
                  <div style={{ fontSize: '12px', opacity: 0.7 }}>{NATO_CLASSES[natoClass].description}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ 
                  background: classSupplies.length > 0 ? 'var(--olive-dark)' : 'var(--border-color)', 
                  color: 'white', 
                  padding: '4px 12px', 
                  borderRadius: '12px',
                  fontSize: '14px'
                }}>
                  {classSupplies.length} items
                </span>
                {hasLowStock && (
                  <AlertTriangle size={18} color="var(--warning)" />
                )}
              </div>
            </div>

            {isExpanded && (
              <div>
                {classSupplies.length > 0 ? (
                  <table className="table" style={{ marginBottom: 0 }}>
                    <thead>
                      <tr>
                        <th>Item Name</th>
                        <th>Quantity</th>
                        <th>Min Level</th>
                        <th>Description</th>
                        <th>Quick Update</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classSupplies.map(supply => (
                        <tr key={supply.id} style={{ 
                          backgroundColor: isBelowMin(supply) ? 'rgba(255, 152, 0, 0.1)' : 
                                          supply.linkedTrailerId ? (isLinkedTrailerInRepair(supply.linkedTrailerId) ? 'rgba(255, 0, 0, 0.05)' : 'rgba(76, 175, 80, 0.05)') : undefined,
                          opacity: isLinkedTrailerInRepair(supply.linkedTrailerId) ? 0.6 : 1
                        }}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              {isBelowMin(supply) && <AlertTriangle size={14} color="var(--warning)" />}
                              {supply.linkedTrailerId && <Link size={14} color={isLinkedTrailerInRepair(supply.linkedTrailerId) ? 'var(--danger)' : 'var(--success)'} />}
                              <strong>{supply.name}</strong>
                              {supply.linkedTrailerId && (
                                <span style={{ 
                                  fontSize: '10px', 
                                  background: isLinkedTrailerInRepair(supply.linkedTrailerId) ? 'var(--danger)' : 'var(--success)', 
                                  color: 'white', 
                                  padding: '2px 6px', 
                                  borderRadius: '4px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  {isLinkedTrailerInRepair(supply.linkedTrailerId) && <Wrench size={10} />}
                                  {isLinkedTrailerInRepair(supply.linkedTrailerId) ? 'Tanker In Repair' : 'Fuel Tanker'}
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <span style={{ 
                              fontWeight: 'bold',
                              color: isBelowMin(supply) ? 'var(--warning)' : undefined
                            }}>
                              {supply.quantity} {supply.unit}
                            </span>
                          </td>
                          <td>
                            {supply.minLevel ? (
                              <span style={{ opacity: 0.7 }}>{supply.minLevel} {supply.unit}</span>
                            ) : (
                              <span style={{ opacity: 0.4 }}>-</span>
                            )}
                          </td>
                          <td>
                            {supply.description ? (
                              <span style={{ fontSize: '12px' }}>{supply.description}</span>
                            ) : (
                              <span style={{ opacity: 0.4 }}>-</span>
                            )}
                          </td>
                          <td>
                            {supply.linkedTrailerId ? (
                              <span style={{ fontSize: '12px', opacity: 0.6, fontStyle: 'italic' }}>
                                Update via Transport Central
                              </span>
                            ) : (
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <input
                                  type="number"
                                  style={{
                                    width: '80px',
                                    padding: '4px 8px',
                                    fontSize: '12px',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '4px'
                                  }}
                                  placeholder="New qty"
                                  min="0"
                                  onBlur={(e) => {
                                    const value = parseFloat(e.target.value);
                                    if (value >= 0) {
                                      updateQuantity(supply.id, value);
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
                            {supply.linkedTrailerId ? (
                              <span style={{ fontSize: '11px', opacity: 0.5 }}>
                                Linked to tanker
                              </span>
                            ) : (
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button className="btn btn-small btn-secondary" onClick={() => handleEdit(supply)}>
                                  <Edit2 size={12} />
                                </button>
                                <button className="btn btn-small btn-danger" onClick={() => handleDelete(supply.id)}>
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div style={{ padding: '24px', textAlign: 'center', opacity: 0.6 }}>
                    No items in this class. Click "Add Supply Item" to add one.
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Low Stock Summary */}
      {lowStockItems > 0 && (
        <div className="card" style={{ marginTop: '20px', borderLeft: '4px solid var(--warning)' }}>
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle color="var(--warning)" size={20} />
              Low Stock Alerts ({lowStockItems})
            </h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px' }}>
            {supplies.filter(s => isBelowMin(s)).map(supply => (
              <div key={supply.id} style={{
                padding: '12px',
                background: 'rgba(255, 152, 0, 0.1)',
                borderRadius: '8px',
                border: '1px solid var(--warning)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span>{NATO_CLASSES[supply.natoClass].icon}</span>
                  <strong>{supply.name}</strong>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--warning)' }}>
                  Current: {supply.quantity} {supply.unit} / Min: {supply.minLevel} {supply.unit}
                </div>
                <div style={{ 
                  marginTop: '8px',
                  height: '4px',
                  background: 'var(--border-color)',
                  borderRadius: '2px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    width: `${Math.min((supply.quantity / (supply.minLevel || 1)) * 100, 100)}%`,
                    height: '100%',
                    background: 'var(--warning)'
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
