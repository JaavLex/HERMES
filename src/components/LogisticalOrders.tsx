import { useState, useEffect } from 'react';
import { Plus, Trash2, RotateCcw, Package, Fuel, Calendar, User, ChevronDown, ChevronRight, AlertTriangle, CheckCircle, Clock, Undo2 } from 'lucide-react';
import { format } from 'date-fns';

// Types
interface Supply {
  id: string;
  natoClass: NATOSupplyClass;
  name: string;
  quantity: number;
  unit: string;
  description?: string;
  linkedTrailerId?: string;
}

interface Trailer {
  id: string;
  name: string;
  trailerType: string;
  isFunctional: boolean;
  fuelCapacity?: number;
  currentFuel?: number;
}

interface OrderItem {
  supplyId?: string;
  trailerId?: string;
  name: string;
  natoClass: string;
  quantity: number;
  returned?: number;  // Quantity returned (optional, defaults to 0)
  unit: string;
  sourceName?: string;
}

type OrderStatus = 'PENDING' | 'DELIVERED';

interface LogisticalOrder {
  id: string;
  orderDate: string;
  platoon: string;
  company: string;
  personInChargeRank: string;
  personInChargeName: string;
  status: OrderStatus;
  notes?: string;
  orderItems: string; // JSON string
  createdAt: string;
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
const NATO_CLASSES: Record<NATOSupplyClass, { name: string; shortName: string; icon: string }> = {
  CLASS_I: { name: 'Class I - Subsistence', shortName: 'Subsistence', icon: '🍞' },
  CLASS_II: { name: 'Class II - Clothing & Equipment', shortName: 'Equipment', icon: '👕' },
  CLASS_III: { name: 'Class III - POL', shortName: 'POL/Fuel', icon: '⛽' },
  CLASS_IV: { name: 'Class IV - Construction', shortName: 'Construction', icon: '🏗️' },
  CLASS_V: { name: 'Class V - Ammunition', shortName: 'Ammunition', icon: '💥' },
  CLASS_VI: { name: 'Class VI - Personal Demand', shortName: 'Personal', icon: '🧴' },
  CLASS_VII: { name: 'Class VII - Major End Items', shortName: 'Major Items', icon: '🚛' },
  CLASS_VIII: { name: 'Class VIII - Medical', shortName: 'Medical', icon: '💊' },
  CLASS_IX: { name: 'Class IX - Repair Parts', shortName: 'Repair Parts', icon: '🔧' },
  CLASS_X: { name: 'Class X - Miscellaneous', shortName: 'Misc', icon: '📦' }
};

const RANKS: Record<string, string> = {
  SOLDIER: 'Sdt',
  CORPORAL: 'Cpl',
  SERGEANT: 'Sgt',
  STAFF_SERGEANT: 'Sgt-Chef',
  LIEUTENANT: 'Lt',
  CAPTAIN: 'Cpt',
  MAJOR: 'Maj'
};

export default function LogisticalOrders() {
  const [orders, setOrders] = useState<LogisticalOrder[]>([]);
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [fuelTankers, setFuelTankers] = useState<Trailer[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());
  
  // Return modal state
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returningOrder, setReturningOrder] = useState<LogisticalOrder | null>(null);
  const [returnQuantities, setReturnQuantities] = useState<Record<number, number>>({});

  // Form state
  const [formData, setFormData] = useState({
    orderDate: format(new Date(), 'yyyy-MM-dd'),
    platoon: '',
    company: '',
    personInChargeRank: 'SERGEANT',
    personInChargeName: '',
    notes: ''
  });

  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [showAddItem, setShowAddItem] = useState(false);
  const [selectedClass, setSelectedClass] = useState<NATOSupplyClass>('CLASS_I');

  // Fetch data
  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const fetchSupplies = async () => {
    try {
      const res = await fetch('/api/supplies');
      if (res.ok) {
        const data = await res.json();
        setSupplies(data);
      }
    } catch (error) {
      console.error('Error fetching supplies:', error);
      // Mock data
      setSupplies([
        { id: '1', natoClass: 'CLASS_I', name: 'Combat Rations (EPA)', quantity: 500, unit: 'pcs' },
        { id: '2', natoClass: 'CLASS_III', name: 'Diesel Fuel', quantity: 5000, unit: 'L' },
        { id: '3', natoClass: 'CLASS_V', name: '5.56mm NATO', quantity: 25000, unit: 'pcs' }
      ]);
    }
  };

  const fetchFuelTankers = async () => {
    try {
      const res = await fetch('/api/trailers');
      if (res.ok) {
        const data = await res.json();
        // Only include functional fuel tankers (not in repair)
        setFuelTankers(data.filter((t: Trailer) => t.trailerType === 'FUEL_TANKER' && t.isFunctional));
      }
    } catch (error) {
      console.error('Error fetching trailers:', error);
      // Mock data
      setFuelTankers([
        { id: '1', name: 'Fuel Tanker Alpha', trailerType: 'FUEL_TANKER', isFunctional: true, fuelCapacity: 5000, currentFuel: 3500 }
      ]);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchSupplies();
    fetchFuelTankers();
  }, []);

  // Get available quantity for a supply
  const getAvailableQuantity = (supplyId: string): number => {
    const supply = supplies.find(s => s.id === supplyId);
    if (!supply) return 0;
    
    // Subtract already added items from this order
    const alreadyOrdered = orderItems
      .filter(item => item.supplyId === supplyId)
      .reduce((sum, item) => sum + item.quantity, 0);
    
    return Math.max(0, supply.quantity - alreadyOrdered);
  };

  // Get available fuel for a tanker
  const getAvailableFuel = (trailerId: string): number => {
    const tanker = fuelTankers.find(t => t.id === trailerId);
    if (!tanker) return 0;
    
    // Subtract already added items from this order
    const alreadyOrdered = orderItems
      .filter(item => item.trailerId === trailerId)
      .reduce((sum, item) => sum + item.quantity, 0);
    
    return Math.max(0, (tanker.currentFuel || 0) - alreadyOrdered);
  };

  // Add item to order
  const addOrderItem = (supply: Supply, quantity: number) => {
    const available = getAvailableQuantity(supply.id);
    const actualQuantity = Math.min(quantity, available);
    
    if (actualQuantity <= 0) return;

    setOrderItems(prev => [...prev, {
      supplyId: supply.id,
      name: supply.name,
      natoClass: supply.natoClass,
      quantity: actualQuantity,
      unit: supply.unit
    }]);
    setShowAddItem(false);
  };

  // Add fuel from tanker
  const addFuelItem = (tanker: Trailer, quantity: number) => {
    const available = getAvailableFuel(tanker.id);
    const actualQuantity = Math.min(quantity, available);
    
    if (actualQuantity <= 0) return;

    setOrderItems(prev => [...prev, {
      trailerId: tanker.id,
      name: `Fuel from ${tanker.name}`,
      natoClass: 'CLASS_III',
      quantity: actualQuantity,
      unit: 'L',
      sourceName: tanker.name
    }]);
    setShowAddItem(false);
  };

  // Remove item from order
  const removeOrderItem = (index: number) => {
    setOrderItems(prev => prev.filter((_, i) => i !== index));
  };

  // Submit order
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (orderItems.length === 0) {
      alert('Please add at least one item to the order.');
      return;
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          orderItems
        })
      });

      if (res.ok) {
        fetchOrders();
        fetchSupplies();
        fetchFuelTankers();
        resetForm();
      }
    } catch (error) {
      console.error('Error creating order:', error);
      // For demo - create local order
      const orderId = crypto.randomUUID();
      const newOrder: LogisticalOrder = {
        id: orderId,
        ...formData,
        status: 'PENDING',
        orderItems: JSON.stringify(orderItems),
        createdAt: new Date().toISOString()
      };
      setOrders(prev => [newOrder, ...prev]);
      resetForm();
    }
  };

  // Delete order (simple)
  const deleteOrder = async (id: string) => {
    if (!confirm('Delete this order? Inventory will NOT be restored.')) return;
    
    try {
      await fetch(`/api/orders/${id}`, { method: 'DELETE' });
      setOrders(prev => prev.filter(o => o.id !== id));
    } catch (error) {
      console.error('Error deleting order:', error);
      setOrders(prev => prev.filter(o => o.id !== id));
    }
  };

  // Delete order and restore inventory
  const deleteAndRestore = async (id: string) => {
    if (!confirm('Delete this order and RESTORE all items to inventory?')) return;
    
    try {
      await fetch(`/api/orders/${id}/restore`, { method: 'DELETE' });
      fetchOrders();
      fetchSupplies();
      fetchFuelTankers();
    } catch (error) {
      console.error('Error deleting order:', error);
      setOrders(prev => prev.filter(o => o.id !== id));
    }
  };

  // Update order status
  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      // Update locally anyway
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
    }
  };

  // Open return modal
  const openReturnModal = (order: LogisticalOrder) => {
    setReturningOrder(order);
    setReturnQuantities({});
    setShowReturnModal(true);
  };

  // Close return modal
  const closeReturnModal = () => {
    setShowReturnModal(false);
    setReturningOrder(null);
    setReturnQuantities({});
  };

  // Process returns
  const processReturns = async () => {
    if (!returningOrder) return;
    
    const returns = Object.entries(returnQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([idx, qty]) => ({
        index: parseInt(idx),
        quantity: qty
      }));

    if (returns.length === 0) {
      alert('Please enter quantities for items to return.');
      return;
    }

    try {
      const res = await fetch(`/api/orders/${returningOrder.id}/return`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returns })
      });

      if (res.ok) {
        fetchOrders();
        fetchSupplies();
        fetchFuelTankers();
        closeReturnModal();
        alert('Returns processed successfully!');
      } else {
        const error = await res.json();
        alert(`Error: ${error.error || 'Failed to process returns'}`);
      }
    } catch (error) {
      console.error('Error processing returns:', error);
      alert('Failed to process returns. Please try again.');
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setFormData({
      orderDate: format(new Date(), 'yyyy-MM-dd'),
      platoon: '',
      company: '',
      personInChargeRank: 'SERGEANT',
      personInChargeName: '',
      notes: ''
    });
    setOrderItems([]);
    setShowAddItem(false);
  };

  const toggleOrderExpanded = (id: string) => {
    setExpandedOrders(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Get supplies filtered by class (excluding linked fuel tanker supplies)
  const getSuppliesByClass = (natoClass: NATOSupplyClass) => {
    return supplies.filter(s => s.natoClass === natoClass && !s.linkedTrailerId);
  };

  // Calculate total items in order by class
  const getOrderTotalsByClass = (items: OrderItem[]) => {
    const totals: Record<string, number> = {};
    for (const item of items) {
      totals[item.natoClass] = (totals[item.natoClass] || 0) + 1;
    }
    return totals;
  };

  return (
    <div>
      <div className="page-header">
        <h1>Logistical Orders</h1>
        <p>Create and manage supply requisitions for units</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
        <div className="stat-card">
          <Package size={28} color="var(--olive-dark)" style={{ marginBottom: '12px' }} />
          <div className="stat-value">{orders.length}</div>
          <div className="stat-label">Total Orders</div>
        </div>
        <div className="stat-card">
          <Calendar size={28} color="var(--olive-dark)" style={{ marginBottom: '12px' }} />
          <div className="stat-value">
            {orders.filter(o => {
              const orderDate = new Date(o.orderDate);
              const today = new Date();
              return orderDate.toDateString() === today.toDateString();
            }).length}
          </div>
          <div className="stat-label">Today's Orders</div>
        </div>
        <div className="stat-card">
          <Fuel size={28} color="var(--olive-dark)" style={{ marginBottom: '12px' }} />
          <div className="stat-value">
            {fuelTankers.reduce((sum, t) => sum + (t.currentFuel || 0), 0).toLocaleString()}L
          </div>
          <div className="stat-label">Fuel Available</div>
        </div>
        <div className="stat-card">
          <CheckCircle size={28} color="var(--success)" style={{ marginBottom: '12px' }} />
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {supplies.filter(s => !s.linkedTrailerId && s.quantity > 0).length}
          </div>
          <div className="stat-label">Items In Stock</div>
        </div>
      </div>

      {/* Create Order Button */}
      {!showForm && (
        <button className="btn btn-primary" onClick={() => setShowForm(true)} style={{ marginBottom: '20px' }}>
          <Plus size={16} /> Create New Order
        </button>
      )}

      {/* Order Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="card-header">
            <h2 className="card-title">New Logistical Order</h2>
          </div>
          <form onSubmit={handleSubmit}>
            {/* Order Details */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
              <div className="form-group">
                <label className="form-label">Order Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.orderDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, orderDate: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Platoon *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.platoon}
                  onChange={(e) => setFormData(prev => ({ ...prev, platoon: e.target.value }))}
                  placeholder="e.g., Log Platoon 1"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Company *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.company}
                  onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                  placeholder="e.g., Cp log 1"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Optional notes"
                />
              </div>
            </div>

            {/* Person in Charge */}
            <div style={{ 
              padding: '16px', 
              background: 'var(--bg-secondary)', 
              borderRadius: '8px', 
              marginBottom: '20px' 
            }}>
              <h3 style={{ fontSize: '14px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <User size={16} /> Person in Charge
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '16px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Rank *</label>
                  <select
                    className="form-select"
                    value={formData.personInChargeRank}
                    onChange={(e) => setFormData(prev => ({ ...prev, personInChargeRank: e.target.value }))}
                    required
                  >
                    {Object.entries(RANKS).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.personInChargeName}
                    onChange={(e) => setFormData(prev => ({ ...prev, personInChargeName: e.target.value }))}
                    placeholder="Last name"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Order Items */}
            <div style={{ 
              border: '2px solid var(--border-color)', 
              borderRadius: '8px', 
              padding: '16px',
              marginBottom: '20px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '14px', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Package size={16} /> Order Items ({orderItems.length})
                </h3>
                <button
                  type="button"
                  className="btn btn-small btn-primary"
                  onClick={() => setShowAddItem(true)}
                >
                  <Plus size={14} /> Add Item
                </button>
              </div>

              {/* Items List */}
              {orderItems.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', opacity: 0.6 }}>
                  No items added yet. Click "Add Item" to start.
                </div>
              ) : (
                <table className="data-table" style={{ marginBottom: 0 }}>
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Item</th>
                      <th>Source</th>
                      <th style={{ textAlign: 'right' }}>Quantity</th>
                      <th style={{ width: '60px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderItems.map((item, index) => (
                      <tr key={index}>
                        <td>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {NATO_CLASSES[item.natoClass as NATOSupplyClass]?.icon}
                            {NATO_CLASSES[item.natoClass as NATOSupplyClass]?.shortName}
                          </span>
                        </td>
                        <td>{item.name}</td>
                        <td>{item.sourceName || '-'}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                          {item.quantity.toLocaleString()} {item.unit}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-small btn-danger"
                            onClick={() => removeOrderItem(index)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Add Item Modal */}
            {showAddItem && (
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
                  width: '600px', 
                  maxHeight: '80vh', 
                  overflow: 'auto',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
                }}>
                  <div className="card-header" style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    position: 'sticky',
                    top: 0,
                    background: 'var(--bg-primary)',
                    zIndex: 1
                  }}>
                    <h2 className="card-title">Add Item to Order</h2>
                    <button 
                      type="button"
                      className="btn btn-small btn-secondary" 
                      onClick={() => setShowAddItem(false)}
                    >
                      ✕
                    </button>
                  </div>

                  {/* Class Selector */}
                  <div style={{ marginBottom: '16px' }}>
                    <label className="form-label">Select NATO Class</label>
                    <select
                      className="form-select"
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value as NATOSupplyClass)}
                    >
                      {Object.entries(NATO_CLASSES).map(([key, info]) => (
                        <option key={key} value={key}>{info.icon} {info.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Fuel Tankers (only for CLASS_III) */}
                  {selectedClass === 'CLASS_III' && fuelTankers.length > 0 && (
                    <div style={{ 
                      marginBottom: '16px', 
                      padding: '12px', 
                      background: 'linear-gradient(135deg, var(--olive-dark) 0%, #4a5c3a 100%)',
                      borderRadius: '8px',
                      color: 'white'
                    }}>
                      <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Fuel size={14} /> Fuel Tankers
                      </h4>
                      {fuelTankers.map(tanker => {
                        const available = getAvailableFuel(tanker.id);
                        return (
                          <div key={tanker.id} style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '12px',
                            padding: '8px',
                            background: 'rgba(255,255,255,0.1)',
                            borderRadius: '6px',
                            marginBottom: '8px'
                          }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 'bold' }}>{tanker.name}</div>
                              <div style={{ fontSize: '12px', opacity: 0.8 }}>
                                Available: {available.toLocaleString()}L / {(tanker.fuelCapacity || 0).toLocaleString()}L
                              </div>
                            </div>
                            {available > 0 && (
                              <AddQuantityButton
                                maxQuantity={available}
                                unit="L"
                                onAdd={(qty) => addFuelItem(tanker, qty)}
                              />
                            )}
                            {available === 0 && (
                              <span style={{ fontSize: '12px', opacity: 0.6 }}>Empty</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Supplies List */}
                  <div>
                    <h4 style={{ margin: '0 0 12px 0', fontSize: '13px' }}>
                      {NATO_CLASSES[selectedClass].icon} {NATO_CLASSES[selectedClass].shortName} Items
                    </h4>
                    {getSuppliesByClass(selectedClass).length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '20px', opacity: 0.6 }}>
                        No items available in this class.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {getSuppliesByClass(selectedClass).map(supply => {
                          const available = getAvailableQuantity(supply.id);
                          return (
                            <div key={supply.id} style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '12px',
                              padding: '10px',
                              background: 'var(--bg-secondary)',
                              borderRadius: '6px',
                              border: available === 0 ? '1px solid var(--warning)' : '1px solid var(--border-color)'
                            }}>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 'bold' }}>{supply.name}</div>
                                <div style={{ fontSize: '12px', color: available === 0 ? 'var(--warning)' : 'var(--text-muted)' }}>
                                  Available: {available.toLocaleString()} {supply.unit}
                                </div>
                              </div>
                              {available > 0 && (
                                <AddQuantityButton
                                  maxQuantity={available}
                                  unit={supply.unit}
                                  onAdd={(qty) => addOrderItem(supply, qty)}
                                />
                              )}
                              {available === 0 && (
                                <span style={{ fontSize: '12px', color: 'var(--warning)' }}>
                                  <AlertTriangle size={12} /> Out of stock
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Form Actions */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={orderItems.length === 0}
              >
                <CheckCircle size={16} style={{ marginRight: '6px' }} />
                Create Order
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Orders History */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Order History</h2>
        </div>
        
        {orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
            No orders yet. Create your first logistical order above.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {orders.map(order => {
              const items: OrderItem[] = JSON.parse(order.orderItems);
              const isExpanded = expandedOrders.has(order.id);
              const classTotals = getOrderTotalsByClass(items);
              
              return (
                <div key={order.id} style={{ 
                  border: '1px solid var(--border-color)', 
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}>
                  {/* Order Header */}
                  <div 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '16px',
                      padding: '16px',
                      background: 'var(--bg-secondary)',
                      cursor: 'pointer'
                    }}
                    onClick={() => toggleOrderExpanded(order.id)}
                  >
                    {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                    
                    <div style={{ 
                      fontWeight: 'bold', 
                      minWidth: '100px',
                      fontFamily: 'monospace'
                    }}>
                      {format(new Date(order.orderDate), 'dd.MM.yyyy')}
                    </div>
                    
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 'bold' }}>{order.platoon} - {order.company}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {RANKS[order.personInChargeRank] || order.personInChargeRank} {order.personInChargeName}
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {Object.entries(classTotals).map(([cls, count]) => (
                        <span key={cls} style={{ 
                          fontSize: '11px', 
                          padding: '2px 6px', 
                          background: 'var(--olive-dark)', 
                          color: 'white',
                          borderRadius: '4px'
                        }}>
                          {NATO_CLASSES[cls as NATOSupplyClass]?.icon} {count}
                        </span>
                      ))}
                    </div>

                    {/* Status Badge */}
                    <span style={{
                      fontSize: '11px',
                      padding: '4px 10px',
                      background: order.status === 'DELIVERED' ? 'var(--success)' : 'var(--warning)',
                      color: 'white',
                      borderRadius: '12px',
                      fontWeight: 'bold',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      {order.status === 'DELIVERED' ? <CheckCircle size={12} /> : <Clock size={12} />}
                      {order.status === 'DELIVERED' ? 'Delivered' : 'Pending'}
                    </span>
                    
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {items.length} items
                    </div>
                  </div>
                  
                  {/* Order Details (expanded) */}
                  {isExpanded && (
                    <div style={{ padding: '16px', borderTop: '1px solid var(--border-color)' }}>
                      {/* Status Toggle */}
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '16px', 
                        marginBottom: '16px',
                        padding: '12px',
                        background: 'var(--bg-secondary)',
                        borderRadius: '8px'
                      }}>
                        <span style={{ fontWeight: 'bold' }}>Status:</span>
                        <button
                          className={`btn btn-small ${order.status === 'PENDING' ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id, 'PENDING'); }}
                          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Clock size={14} /> Pending
                        </button>
                        <button
                          className={`btn btn-small ${order.status === 'DELIVERED' ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id, 'DELIVERED'); }}
                          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          <CheckCircle size={14} /> Delivered
                        </button>

                        <div style={{ marginLeft: 'auto' }}>
                          <button
                            className="btn btn-small btn-secondary"
                            onClick={(e) => { e.stopPropagation(); openReturnModal(order); }}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                          >
                            <Undo2 size={14} /> Recipient Return
                          </button>
                        </div>
                      </div>

                      {order.notes && (
                        <div style={{ 
                          marginBottom: '16px', 
                          padding: '8px', 
                          background: 'var(--bg-secondary)',
                          borderRadius: '4px',
                          fontSize: '13px'
                        }}>
                          <strong>Notes:</strong> {order.notes}
                        </div>
                      )}
                      
                      <table className="data-table" style={{ marginBottom: '16px' }}>
                        <thead>
                          <tr>
                            <th>Class</th>
                            <th>Item</th>
                            <th>Source</th>
                            <th style={{ textAlign: 'right' }}>Ordered</th>
                            <th style={{ textAlign: 'right' }}>Returned</th>
                            <th style={{ textAlign: 'right' }}>Used</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item, idx) => {
                            const returned = item.returned || 0;
                            const used = item.quantity - returned;
                            return (
                              <tr key={idx}>
                                <td>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {NATO_CLASSES[item.natoClass as NATOSupplyClass]?.icon}
                                    {NATO_CLASSES[item.natoClass as NATOSupplyClass]?.shortName}
                                  </span>
                                </td>
                                <td>{item.name}</td>
                                <td>{item.sourceName || '-'}</td>
                                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                                  {item.quantity.toLocaleString()} {item.unit}
                                </td>
                                <td style={{ 
                                  textAlign: 'right', 
                                  fontFamily: 'monospace',
                                  color: returned > 0 ? 'var(--success)' : 'var(--text-muted)'
                                }}>
                                  {returned > 0 ? `+${returned.toLocaleString()}` : '-'}
                                </td>
                                <td style={{ 
                                  textAlign: 'right', 
                                  fontFamily: 'monospace',
                                  fontWeight: 'bold'
                                }}>
                                  {used.toLocaleString()} {item.unit}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      
                      {/* Delete Actions */}
                      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                        <button 
                          className="btn btn-small btn-secondary"
                          onClick={(e) => { e.stopPropagation(); deleteAndRestore(order.id); }}
                          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                          <RotateCcw size={14} /> Delete & Restore Inventory
                        </button>
                        <button 
                          className="btn btn-small btn-danger"
                          onClick={(e) => { e.stopPropagation(); deleteOrder(order.id); }}
                          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Return Modal */}
      {showReturnModal && returningOrder && (
        <div className="modal-overlay" onClick={() => setShowReturnModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', width: '90%' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Undo2 size={20} /> Process Item Returns
            </h3>
            
            <div style={{ marginBottom: '16px', padding: '12px', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
              <p style={{ margin: 0, fontSize: '14px' }}>
                <strong>Order:</strong> {format(new Date(returningOrder.orderDate), 'dd MMM yyyy')} - {returningOrder.platoon}, {returningOrder.company}
              </p>
              <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: 'var(--text-muted)' }}>
                {returningOrder.personInChargeRank} {returningOrder.personInChargeName}
              </p>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Enter the quantity returned for each item. Returned items will be added back to inventory.
            </p>

            <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '16px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th style={{ textAlign: 'right' }}>Ordered</th>
                    <th style={{ textAlign: 'right' }}>Already Returned</th>
                    <th style={{ textAlign: 'center' }}>Return Now</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const items: OrderItem[] = JSON.parse(returningOrder.orderItems);
                    return items.map((item, idx) => {
                      const alreadyReturned = item.returned || 0;
                      const maxCanReturn = item.quantity - alreadyReturned;
                      const isFuelTankerItem = !!item.trailerId; // Fuel from tankers cannot be returned
                      return (
                        <tr key={idx} style={{ opacity: isFuelTankerItem ? 0.5 : 1 }}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {NATO_CLASSES[item.natoClass as NATOSupplyClass]?.icon}
                              <span>{item.name}</span>
                              {isFuelTankerItem && (
                                <span style={{ fontSize: '10px', color: 'var(--warning)', marginLeft: '4px' }}>
                                  (No return)
                                </span>
                              )}
                            </div>
                            {item.sourceName && (
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                Source: {item.sourceName}
                              </div>
                            )}
                          </td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                            {item.quantity.toLocaleString()} {item.unit}
                          </td>
                          <td style={{ 
                            textAlign: 'right', 
                            fontFamily: 'monospace',
                            color: alreadyReturned > 0 ? 'var(--success)' : 'var(--text-muted)'
                          }}>
                            {alreadyReturned > 0 ? `${alreadyReturned.toLocaleString()} ${item.unit}` : '-'}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {isFuelTankerItem ? (
                              <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Fuel cannot be returned</span>
                            ) : maxCanReturn > 0 ? (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                <input
                                  type="number"
                                  min="0"
                                  max={maxCanReturn}
                                  value={returnQuantities[idx] || 0}
                                  onChange={(e) => {
                                    const val = Math.min(maxCanReturn, Math.max(0, parseInt(e.target.value) || 0));
                                    setReturnQuantities(prev => ({ ...prev, [idx]: val }));
                                  }}
                                  style={{
                                    width: '80px',
                                    padding: '4px 8px',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '4px',
                                    fontSize: '13px',
                                    textAlign: 'right'
                                  }}
                                />
                                <span style={{ fontSize: '12px', opacity: 0.7 }}>{item.unit}</span>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>All returned</span>
                            )}
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button className="btn btn-secondary" onClick={() => setShowReturnModal(false)}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={processReturns}
                disabled={Object.values(returnQuantities).every(v => !v || v === 0)}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <CheckCircle size={16} /> Confirm Returns
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper component for adding quantity
function AddQuantityButton({ 
  maxQuantity, 
  unit, 
  onAdd 
}: { 
  maxQuantity: number; 
  unit: string; 
  onAdd: (qty: number) => void;
}) {
  const [quantity, setQuantity] = useState<number>(1);

  const handleAdd = () => {
    if (quantity > 0 && quantity <= maxQuantity) {
      onAdd(quantity);
      setQuantity(1);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <input
        type="number"
        min="1"
        max={maxQuantity}
        value={quantity}
        onChange={(e) => setQuantity(Math.min(maxQuantity, Math.max(1, parseInt(e.target.value) || 1)))}
        style={{
          width: '80px',
          padding: '4px 8px',
          border: '1px solid var(--border-color)',
          borderRadius: '4px',
          fontSize: '13px'
        }}
        onClick={(e) => e.stopPropagation()}
      />
      <span style={{ fontSize: '12px', opacity: 0.8 }}>{unit}</span>
      <button
        type="button"
        className="btn btn-small btn-primary"
        onClick={(e) => { e.stopPropagation(); handleAdd(); }}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
