# Implementation Summary: Trailer Bookings & Vehicle Fuel Tankers

## ✅ Completed Backend Changes

### Database Schema (`prisma/schema.prisma`)

- ✅ Added `isFuelTanker`, `fuelSupplyCapacity`, `currentFuelSupply`, `linkedSupplyId` to Vehicle model
- ✅ Added `isLogisticPlatoon` to Trailer model
- ✅ Created `TrailerBooking` model (mirrors VehicleBooking)
- ✅ Updated Supply model to support both trailer and vehicle links
- ✅ Migration created and applied: `20251204192422_add_trailer_bookings_and_vehicle_fuel_tanker`

### Backend Routes

- ✅ Created `/server/routes/trailerBookings.ts` with full CRUD operations
- ✅ Updated `/server/index.ts` to include trailer bookings route
- ✅ Updated `/server/routes/vehicles.ts` to handle fuel tanker fields
- ✅ Updated `/server/routes/trailers.ts` to handle isLogisticPlatoon field

## 🔄 Required Frontend Changes

### TransportCentral.tsx - Interface Updates

```typescript
// Update Vehicle interface (around line 60)
interface Vehicle {
	id: string;
	licensePlate: string;
	name: string;
	vehicleType: string;
	isFunctional: boolean;
	fuelCapacity: number;
	currentFuel: number;
	// NEW: Fuel tanker fields
	isFuelTanker?: boolean;
	fuelSupplyCapacity?: number;
	currentFuelSupply?: number;
	linkedSupplyId?: string;
	notes?: string;
	ownerUnit?: string;
	isLogisticPlatoon: boolean;
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
	bookings?: VehicleBooking[];
}

// Update Trailer interface (around line 75)
interface Trailer {
	id: string;
	licensePlate: string;
	name: string;
	trailerType: TrailerType;
	customTrailerType?: string;
	isFunctional: boolean;
	fuelCapacity?: number;
	currentFuel?: number;
	notes?: string;
	// NEW: Add isLogisticPlatoon
	isLogisticPlatoon?: boolean;
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
	// NEW: Add bookings
	bookings?: TrailerBooking[];
}

// NEW: Add TrailerBooking interface (after VehicleBooking)
interface TrailerBooking {
	id: string;
	trailerId: string;
	customName: string;
	customUnit?: string;
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose?: string;
	eventId?: string;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
	notes?: string;
	trailer?: Trailer;
}
```

### TransportCentral.tsx - State & Functions

1. **Add trailer booking state** (around line 157):

```typescript
const [trailerBookings, setTrailerBookings] = useState<TrailerBooking[]>([]);
```

2. **Add fuel tanker helper functions**:

```typescript
const getFuelSupplyPercentage = (vehicle: Vehicle): number => {
	if (!vehicle.isFuelTanker || !vehicle.fuelSupplyCapacity) return 0;
	return Math.round(
		((vehicle.currentFuelSupply || 0) / vehicle.fuelSupplyCapacity) * 100
	);
};
```

3. **Update fetchTrailers** to include bookings:

```typescript
const res = await fetch('/api/trailers');
// Also fetch trailer bookings
const bookingsRes = await fetch('/api/trailer-bookings');
```

4. **Add trailer booking functions** (similar to vehicle bookings)

### TransportCentral.tsx - UI Updates

1. **Vehicle Form Modal**: Add fuel tanker checkbox and fields
2. **Trailer Form Modal**: Add `isLogisticPlatoon` checkbox
3. **Vehicles Table**: Add "Fuel Supply" column (show if isFuelTanker)
4. **Trailers Table**: Add "LOG" column, Add booking functionality
5. **Overview Tab**: Show LOG badge for trailers, show notes for trailers
6. **Print Function**: Add fuel supply column, add LOG column for trailers

### CalendarView.tsx - Updates

1. **Update Trailer interface** to include `isLogisticPlatoon` and `bookings`
2. **Add TrailerBooking interface**
3. **Update trailer rendering** to show LOG badge (similar to vehicles)
4. **Fetch trailer bookings** and check availability

### SuppliesManager.tsx - Updates

1. **Update Supply interface** to include `linkedVehicleId`
2. **Show linked vehicle** info (in addition to linked trailer)
3. **Handle vehicle fuel tanker** sync (similar to trailer)

## 📋 Step-by-Step Implementation Checklist

### Phase 1: Core Interfaces (Priority 1)

- [ ] Update Vehicle interface in TransportCentral.tsx
- [ ] Update Trailer interface in TransportCentral.tsx
- [ ] Add TrailerBooking interface in TransportCentral.tsx
- [ ] Update mock data to include new fields

### Phase 2: Vehicle Fuel Tanker (Priority 2)

- [ ] Add isFuelTanker checkbox to vehicle form modal
- [ ] Add fuel supply capacity/level fields (conditional on isFuelTanker)
- [ ] Add "Fuel Supply" column to Vehicles table
- [ ] Update vehicle form submission to include new fields
- [ ] Add fuel supply to print function
- [ ] Update SuppliesManager to show vehicle links

### Phase 3: Trailer LOG Platoon (Priority 3)

- [ ] Add isLogisticPlatoon checkbox to trailer form modal
- [ ] Add LOG badge to trailer displays (Overview, table)
- [ ] Update trailer form submission
- [ ] Add LOG column to print function for trailers

### Phase 4: Trailer Bookings (Priority 4)

- [ ] Add trailer booking state management
- [ ] Create trailer booking modal (copy from vehicle bookings)
- [ ] Add "Book" button to trailer rows
- [ ] Add booking calendar for trailers
- [ ] Implement availability checking
- [ ] Add trailer bookings to activity log

### Phase 5: CalendarView Integration (Priority 5)

- [ ] Update interfaces in CalendarView
- [ ] Add trailer booking checks
- [ ] Show LOG badges for trailers
- [ ] Handle trailer booking conflicts

### Phase 6: Testing & Polish

- [ ] Test vehicle fuel tanker creation/edit
- [ ] Test trailer LOG platoon marking
- [ ] Test trailer booking CRUD operations
- [ ] Test supply inventory sync for vehicle tankers
- [ ] Test calendar integration
- [ ] Test print functions
- [ ] Test activity logging

## 🔑 Key API Endpoints

### Vehicle Fuel Tankers

- `POST /api/vehicles` - Include: `isFuelTanker`, `fuelSupplyCapacity`, `currentFuelSupply`, `linkedSupplyId`
- `PUT /api/vehicles/:id` - Update fuel tanker fields
- `PATCH /api/vehicles/:id/fuel-supply` - Quick update fuel supply level

### Trailer Bookings

- `GET /api/trailer-bookings` - List all bookings
- `GET /api/trailer-bookings?upcoming=true` - Upcoming bookings
- `GET /api/trailer-bookings?trailerId=:id` - Bookings for specific trailer
- `POST /api/trailer-bookings` - Create booking
- `PUT /api/trailer-bookings/:id` - Update booking
- `DELETE /api/trailer-bookings/:id` - Delete booking
- `POST /api/trailer-bookings/check-availability` - Check conflicts

### Trailers

- `POST /api/trailers` - Include: `isLogisticPlatoon`
- `PUT /api/trailers/:id` - Update including `isLogisticPlatoon`

## 🎯 Quick Reference: Where to Add Features

| Feature                        | File                 | Approximate Line | Action                           |
| ------------------------------ | -------------------- | ---------------- | -------------------------------- |
| Vehicle fuel tanker interface  | TransportCentral.tsx | ~60              | Add fields to Vehicle interface  |
| Trailer LOG interface          | TransportCentral.tsx | ~75              | Add isLogisticPlatoon to Trailer |
| TrailerBooking interface       | TransportCentral.tsx | ~90              | Add new interface                |
| Vehicle form fuel tanker       | TransportCentral.tsx | ~1800-2000       | Add checkbox & fields            |
| Trailer form LOG checkbox      | TransportCentral.tsx | ~2100-2300       | Add checkbox                     |
| Vehicles table fuel supply     | TransportCentral.tsx | ~2900            | Add column                       |
| Trailer booking state          | TransportCentral.tsx | ~157             | Add useState                     |
| Print vehicle fuel supply      | TransportCentral.tsx | ~1200            | Add column to table              |
| Print trailer LOG              | TransportCentral.tsx | ~1300            | Add column to table              |
| CalendarView trailer interface | CalendarView.tsx     | ~240             | Update Trailer interface         |

## ⚠️ Important Notes

1. **Backward Compatibility**: All new fields are optional, existing data will work
2. **Supply Sync**: Vehicle fuel tankers behave exactly like trailer fuel tankers
3. **Booking Logic**: Trailer bookings use same logic as vehicle bookings
4. **Activity Logging**: All actions logged with BOOK/CANCEL_BOOKING actions
5. **Print Functions**: Must include new fields in all print layouts
