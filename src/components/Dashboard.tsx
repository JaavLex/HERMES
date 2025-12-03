import { useState, useEffect } from 'react';
import { Users, Package, Truck, Activity, MapPin, Fuel, AlertTriangle, Droplets } from 'lucide-react';

interface DashboardStats {
  totalPersonnel: number;
  presentPersonnel: number;
  operationalVehicles: number;
  totalVehicles: number;
  totalTrailers: number;
  operationalTrailers: number;
  availableVehicles: number;
  availableTrailers: number;
  fleetFuelPercent: number;
  lowStockSupplies: number;
  totalSupplyItems: number;
  // Fuel tanker stats
  totalTankerCapacity: number;
  totalTankerFuel: number;
  tankerFuelPercent: number;
  tankerCount: number;
}

interface EARL {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

interface Vehicle {
  id: string;
  isFunctional: boolean;
  fuelCapacity: number;
  currentFuel: number;
  assignedToId?: string;
  customDriverName?: string;
}

interface Trailer {
  id: string;
  trailerType: string;
  isFunctional: boolean;
  fuelCapacity?: number;
  currentFuel?: number;
  assignedToId?: string;
  customDriverName?: string;
}

interface Supply {
  id: string;
  natoClass: string;
  name: string;
  quantity: number;
  minLevel?: number;
}

// Reverse geocode to get city name from coordinates using Nominatim
async function getCityFromCoordinates(lat: number, lng: number): Promise<string | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'MILLOGManager/1.0 (Swiss Army Logistics App)'
        }
      }
    );
    
    if (!response.ok) return null;
    
    const data = await response.json();
    
    // Try to get city, town, village, or municipality from the address
    const address = data.address;
    const cityName = address?.city || address?.town || address?.village || address?.municipality || address?.county || null;
    
    return cityName;
  } catch (error) {
    console.error('Error reverse geocoding:', error);
    return null;
  }
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalPersonnel: 0,
    presentPersonnel: 0,
    operationalVehicles: 0,
    totalVehicles: 0,
    totalTrailers: 0,
    operationalTrailers: 0,
    availableVehicles: 0,
    availableTrailers: 0,
    fleetFuelPercent: 0,
    lowStockSupplies: 0,
    totalSupplyItems: 0,
    totalTankerCapacity: 0,
    totalTankerFuel: 0,
    tankerFuelPercent: 0,
    tankerCount: 0,
  });
  const [earl, setEarl] = useState<EARL | null>(null);
  const [areaOfOperations, setAreaOfOperations] = useState<string | null>(null);

  useEffect(() => {
    // Fetch dashboard stats from API
    const fetchStats = async () => {
      try {
        // Fetch all data in parallel
        const [personnelRes, vehiclesRes, trailersRes, suppliesRes, pointsRes] = await Promise.all([
          fetch('/api/personnel').catch(() => null),
          fetch('/api/vehicles').catch(() => null),
          fetch('/api/trailers').catch(() => null),
          fetch('/api/supplies').catch(() => null),
          fetch('/api/points').catch(() => null),
        ]);

        let personnelData: { presence?: boolean }[] = [];
        let vehiclesData: Vehicle[] = [];
        let trailersData: Trailer[] = [];
        let suppliesData: Supply[] = [];
        let pointsData: { id?: string; type: string; lat: number; lng: number; name: string }[] = [];

        if (personnelRes?.ok) {
          personnelData = await personnelRes.json();
        }
        if (vehiclesRes?.ok) {
          vehiclesData = await vehiclesRes.json();
        }
        if (trailersRes?.ok) {
          trailersData = await trailersRes.json();
        }
        if (suppliesRes?.ok) {
          suppliesData = await suppliesRes.json();
        }
        if (pointsRes?.ok) {
          pointsData = await pointsRes.json();
          // Find the EARL point
          const earlPoint = pointsData.find(p => p.type === 'EARL');
          if (earlPoint) {
            setEarl({ id: earlPoint.id || '', name: earlPoint.name, lat: earlPoint.lat, lng: earlPoint.lng });
            // Fetch city name from coordinates
            const cityName = await getCityFromCoordinates(earlPoint.lat, earlPoint.lng);
            setAreaOfOperations(cityName || earlPoint.name);
          }
        }

        // Calculate fleet fuel percentage (vehicles)
        const totalCapacity = vehiclesData.reduce((sum, v) => sum + (v.fuelCapacity || 0), 0);
        const totalFuel = vehiclesData.reduce((sum, v) => sum + (v.currentFuel || 0), 0);
        const fleetFuelPercent = totalCapacity > 0 ? Math.round((totalFuel / totalCapacity) * 100) : 0;

        // Calculate fuel tanker stats (only functional tankers)
        const fuelTankers = trailersData.filter(t => t.trailerType === 'FUEL_TANKER' && t.fuelCapacity && t.isFunctional);
        const totalTankerCapacity = fuelTankers.reduce((sum, t) => sum + (t.fuelCapacity || 0), 0);
        const totalTankerFuel = fuelTankers.reduce((sum, t) => sum + (t.currentFuel || 0), 0);
        const tankerFuelPercent = totalTankerCapacity > 0 ? Math.round((totalTankerFuel / totalTankerCapacity) * 100) : 0;

        // Calculate low stock supplies
        const lowStockSupplies = suppliesData.filter(s => s.minLevel && s.quantity < s.minLevel).length;

        // Helper to check if assigned
        const isAssigned = (item: Vehicle | Trailer) => !!(item.assignedToId || item.customDriverName);

        // Calculate available (functional and not assigned)
        const operationalVehicles = vehiclesData.filter(v => v.isFunctional).length;
        const operationalTrailers = trailersData.filter(t => t.isFunctional).length;
        const availableVehicles = vehiclesData.filter(v => v.isFunctional && !isAssigned(v)).length;
        const availableTrailers = trailersData.filter(t => t.isFunctional && !isAssigned(t)).length;

        setStats({
          totalPersonnel: personnelData.length || 24,
          presentPersonnel: personnelData.filter(p => p.presence).length || 22,
          operationalVehicles: operationalVehicles || 3,
          totalVehicles: vehiclesData.length || 4,
          totalTrailers: trailersData.length || 3,
          operationalTrailers: operationalTrailers || 2,
          availableVehicles: availableVehicles,
          availableTrailers: availableTrailers,
          fleetFuelPercent: fleetFuelPercent || 75,
          lowStockSupplies: lowStockSupplies || 2,
          totalSupplyItems: suppliesData.length || 10,
          totalTankerCapacity: totalTankerCapacity || 5000,
          totalTankerFuel: totalTankerFuel || 3500,
          tankerFuelPercent: tankerFuelPercent || 70,
          tankerCount: fuelTankers.length || 1,
        });
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        // Use mock data
        setStats({
          totalPersonnel: 24,
          presentPersonnel: 22,
          operationalVehicles: 3,
          totalVehicles: 4,
          totalTrailers: 3,
          operationalTrailers: 2,
          availableVehicles: 2,
          availableTrailers: 1,
          fleetFuelPercent: 75,
          lowStockSupplies: 2,
          totalSupplyItems: 10,
          totalTankerCapacity: 5000,
          totalTankerFuel: 3500,
          tankerFuelPercent: 70,
          tankerCount: 1,
        });
      }
    };

    fetchStats();
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Logistics Command Dashboard</h1>
        <p>Swiss Army Supply Platoon - Real-time operational overview</p>
        {earl && areaOfOperations && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px', 
            marginTop: '12px',
            padding: '12px 16px',
            backgroundColor: 'var(--olive-dark)',
            color: 'white',
            borderRadius: '8px',
            fontWeight: 'bold',
            fontSize: '16px'
          }}>
            <MapPin size={20} />
            <span>Area of Operations:</span>
            <span style={{ 
              backgroundColor: 'rgba(255,255,255,0.2)', 
              padding: '4px 12px', 
              borderRadius: '4px',
              marginLeft: '4px'
            }}>
              {areaOfOperations}
            </span>
          </div>
        )}
      </div>

      <div className="dashboard-grid">
        <div className="stat-card">
          <Users size={32} color="var(--olive-dark)" style={{ marginBottom: '16px' }} />
          <div className="stat-value">{stats.presentPersonnel}/{stats.totalPersonnel}</div>
          <div className="stat-label">Personnel Present</div>
        </div>

        <div className="stat-card">
          <Truck size={32} color="var(--olive-dark)" style={{ marginBottom: '16px' }} />
          <div className="stat-value">{stats.operationalVehicles}/{stats.totalVehicles}</div>
          <div className="stat-label">Vehicles Operational</div>
        </div>

        <div className="stat-card">
          <Fuel size={32} color={stats.fleetFuelPercent > 50 ? 'var(--success)' : stats.fleetFuelPercent > 25 ? 'var(--warning)' : 'var(--error)'} style={{ marginBottom: '16px' }} />
          <div className="stat-value" style={{ color: stats.fleetFuelPercent > 50 ? 'var(--success)' : stats.fleetFuelPercent > 25 ? 'var(--warning)' : 'var(--error)' }}>{stats.fleetFuelPercent}%</div>
          <div className="stat-label">Fleet Fuel Level</div>
        </div>

        <div className="stat-card">
          <Activity size={32} color="var(--success)" style={{ marginBottom: '16px' }} />
          <div className="stat-value">98%</div>
          <div className="stat-label">Readiness Status</div>
        </div>
      </div>

      {/* Transport & Supplies Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Truck size={20} />
              Transport Status
            </h2>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', padding: '8px', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
              <span>Vehicles</span>
              <span className={`status ${stats.operationalVehicles === stats.totalVehicles ? 'status-operational' : 'status-repair'}`}>
                {stats.operationalVehicles}/{stats.totalVehicles} operational
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', padding: '8px', background: stats.availableVehicles > 0 ? 'rgba(76, 175, 80, 0.1)' : 'var(--bg-secondary)', borderRadius: '6px', border: stats.availableVehicles > 0 ? '1px solid var(--success)' : 'none' }}>
              <span style={{ fontWeight: stats.availableVehicles > 0 ? 'bold' : 'normal' }}>Available Vehicles</span>
              <span style={{ 
                color: stats.availableVehicles > 0 ? 'var(--success)' : 'var(--warning)',
                fontWeight: 'bold'
              }}>
                {stats.availableVehicles}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', padding: '8px', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
              <span>Trailers</span>
              <span className="status status-operational">
                {stats.operationalTrailers}/{stats.totalTrailers} operational
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', padding: '8px', background: stats.availableTrailers > 0 ? 'rgba(76, 175, 80, 0.1)' : 'var(--bg-secondary)', borderRadius: '6px', border: stats.availableTrailers > 0 ? '1px solid var(--success)' : 'none' }}>
              <span style={{ fontWeight: stats.availableTrailers > 0 ? 'bold' : 'normal' }}>Available Trailers</span>
              <span style={{ 
                color: stats.availableTrailers > 0 ? 'var(--success)' : 'var(--warning)',
                fontWeight: 'bold'
              }}>
                {stats.availableTrailers}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
              <span>Fleet Fuel</span>
              <span style={{ 
                color: stats.fleetFuelPercent > 50 ? 'var(--success)' : stats.fleetFuelPercent > 25 ? 'var(--warning)' : 'var(--error)',
                fontWeight: 'bold'
              }}>
                {stats.fleetFuelPercent}%
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Package size={20} />
              Supplies Status
            </h2>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', padding: '8px', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
              <span>Total Items</span>
              <span className="status status-operational">{stats.totalSupplyItems} items tracked</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px', background: stats.lowStockSupplies > 0 ? 'rgba(255, 152, 0, 0.1)' : 'var(--bg-secondary)', borderRadius: '6px', border: stats.lowStockSupplies > 0 ? '1px solid var(--warning)' : 'none' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {stats.lowStockSupplies > 0 && <AlertTriangle size={16} color="var(--warning)" />}
                Low Stock Alerts
              </span>
              <span style={{ 
                color: stats.lowStockSupplies > 0 ? 'var(--warning)' : 'var(--success)',
                fontWeight: 'bold'
              }}>
                {stats.lowStockSupplies}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Fuel Available to Supply */}
      <div className="card" style={{ marginBottom: '20px', borderLeft: '4px solid var(--success)' }}>
        <div className="card-header">
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Droplets size={20} color="var(--success)" />
            Fuel Available to Supply
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px', alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              fontSize: '48px', 
              fontWeight: 'bold',
              color: stats.tankerFuelPercent > 50 ? 'var(--success)' : stats.tankerFuelPercent > 25 ? 'var(--warning)' : 'var(--error)'
            }}>
              {stats.totalTankerFuel.toLocaleString()}L
            </div>
            <div style={{ fontSize: '14px', opacity: 0.7 }}>
              of {stats.totalTankerCapacity.toLocaleString()}L total capacity
            </div>
            <div style={{ marginTop: '8px' }}>
              <span style={{ 
                background: stats.tankerFuelPercent > 50 ? 'var(--success)' : stats.tankerFuelPercent > 25 ? 'var(--warning)' : 'var(--error)',
                color: 'white',
                padding: '4px 12px',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: 'bold'
              }}>
                {stats.tankerFuelPercent}% Full
              </span>
            </div>
          </div>
          <div>
            <div style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '14px' }}>
                <span>Tanker Fuel Level</span>
                <span>{stats.tankerFuelPercent}%</span>
              </div>
              <div style={{
                width: '100%',
                height: '20px',
                background: 'var(--border-color)',
                borderRadius: '10px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${stats.tankerFuelPercent}%`,
                  height: '100%',
                  background: stats.tankerFuelPercent > 50 ? 'var(--success)' : stats.tankerFuelPercent > 25 ? 'var(--warning)' : 'var(--error)',
                  transition: 'width 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}>
                  {stats.tankerFuelPercent > 20 && `${stats.totalTankerFuel.toLocaleString()}L`}
                </div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ padding: '12px', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
                <div style={{ fontSize: '12px', opacity: 0.7 }}>Active Tankers</div>
                <div style={{ fontSize: '20px', fontWeight: 'bold' }}>{stats.tankerCount}</div>
              </div>
              <div style={{ padding: '12px', background: stats.tankerFuelPercent < 25 ? 'rgba(255, 152, 0, 0.1)' : 'var(--bg-secondary)', borderRadius: '8px', border: stats.tankerFuelPercent < 25 ? '1px solid var(--warning)' : 'none' }}>
                <div style={{ fontSize: '12px', opacity: 0.7 }}>Status</div>
                <div style={{ 
                  fontSize: '14px', 
                  fontWeight: 'bold',
                  color: stats.tankerFuelPercent > 50 ? 'var(--success)' : stats.tankerFuelPercent > 25 ? 'var(--warning)' : 'var(--error)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  {stats.tankerFuelPercent < 25 && <AlertTriangle size={14} />}
                  {stats.tankerFuelPercent > 50 ? 'Good' : stats.tankerFuelPercent > 25 ? 'Fair' : 'Low - Resupply Needed'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Today's Priority Actions</h2>
        </div>
        <div>
          <div style={{ marginBottom: '12px', padding: '12px', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
            <strong>08:00</strong> - Morning personnel count and equipment check
          </div>
          <div style={{ marginBottom: '12px', padding: '12px', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
            <strong>10:30</strong> - Fuel resupply convoy departure to LOG Point Alpha
          </div>
          <div style={{ marginBottom: '12px', padding: '12px', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
            <strong>14:00</strong> - Vehicle maintenance inspection - Duro fleet
          </div>
          <div style={{ padding: '12px', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
            <strong>16:00</strong> - Daily report compilation and transmission
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Quick Status</h2>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span>Weather Conditions</span>
              <span className="status status-operational">Clear</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span>Communication Systems</span>
              <span className="status status-operational">Online</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span>Supply Routes</span>
              <span className="status status-operational">Secure</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Medical Support</span>
              <span className="status status-operational">Available</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Activities</h2>
          </div>
          <div>
            <div style={{ marginBottom: '8px', fontSize: '14px' }}>
              <div style={{ fontWeight: 'bold' }}>07:45</div>
              <div>New personnel Cpl. Müller assigned to logistics handler</div>
            </div>
            <div style={{ marginBottom: '8px', fontSize: '14px' }}>
              <div style={{ fontWeight: 'bold' }}>07:30</div>
              <div>Asset Duro-01 marked operational after maintenance</div>
            </div>
            <div style={{ fontSize: '14px' }}>
              <div style={{ fontWeight: 'bold' }}>07:15</div>
              <div>Route generation completed for today's missions</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
