import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

// ============ LOOKUP TABLE DEFAULTS ============
// Keys must match the values stored in existing Personnel/Vehicle/Trailer rows
// (e.g. 'SOLDIER', 'DURO') so labels resolve. Translations are sourced from
// the existing src/i18n/locales/{en,fr,de,it}.json files.

interface LookupDef {
	key: string;
	label: string;
	labelFr: string;
	labelDe: string;
	labelIt: string;
	order: number;
}

const RANK_DEFS: LookupDef[] = [
	{ key: 'SOLDIER', label: 'Soldier', labelFr: 'Soldat', labelDe: 'Soldat', labelIt: 'Soldato', order: 1 },
	{ key: 'CORPORAL', label: 'Corporal', labelFr: 'Appointé', labelDe: 'Gefreiter', labelIt: 'Appuntato', order: 2 },
	{ key: 'SERGEANT', label: 'Sergeant', labelFr: 'Sergent', labelDe: 'Wachtmeister', labelIt: 'Sergente', order: 3 },
	{ key: 'STAFF_SERGEANT', label: 'Staff Sergeant', labelFr: 'Sergent-Chef', labelDe: 'Oberwachtmeister', labelIt: 'Sergente capo', order: 4 },
	{ key: 'LIEUTENANT', label: 'Lieutenant', labelFr: 'Lieutenant', labelDe: 'Leutnant', labelIt: 'Tenente', order: 5 },
];

const FUNCTION_DEFS: LookupDef[] = [
	{ key: 'LOGISTICS_HANDLER', label: 'Logistics Handler', labelFr: 'Logisticien', labelDe: 'Logistiker', labelIt: 'Addetto logistica', order: 1 },
	{ key: 'HEAVY_VEHICLE_DRIVER', label: 'Heavy Vehicle Driver', labelFr: 'Conducteur poids lourd', labelDe: 'Schwere Fahrzeugführer', labelIt: 'Autista mezzi pesanti', order: 2 },
];

const LICENSE_DEFS: LookupDef[] = [
	{ key: 'CAR', label: 'Car', labelFr: 'Voiture', labelDe: 'Auto', labelIt: 'Auto', order: 1 },
	{ key: 'DURO', label: 'Duro', labelFr: 'Duro', labelDe: 'Duro', labelIt: 'Duro', order: 2 },
	{ key: 'TRUCK', label: 'Truck', labelFr: 'Camion', labelDe: 'LKW', labelIt: 'Camion', order: 3 },
];

const VEHICLE_TYPE_DEFS: LookupDef[] = [
	{ key: 'DURO', label: 'Duro', labelFr: 'Duro', labelDe: 'Duro', labelIt: 'Duro', order: 1 },
	{ key: 'DURO_GMTF', label: 'Duro GMTF', labelFr: 'Duro GMTF', labelDe: 'Duro GMTF', labelIt: 'Duro GMTF', order: 2 },
	{ key: 'PIRANHA', label: 'Piranha', labelFr: 'Piranha', labelDe: 'Piranha', labelIt: 'Piranha', order: 3 },
	{ key: 'EAGLE', label: 'Eagle', labelFr: 'Eagle', labelDe: 'Eagle', labelIt: 'Eagle', order: 4 },
	{ key: 'MOWAG', label: 'Mowag', labelFr: 'Mowag', labelDe: 'Mowag', labelIt: 'Mowag', order: 5 },
	{ key: 'STEYR', label: 'Steyr', labelFr: 'Steyr', labelDe: 'Steyr', labelIt: 'Steyr', order: 6 },
	{ key: 'CAR', label: 'Car', labelFr: 'Voiture', labelDe: 'Auto', labelIt: 'Auto', order: 7 },
	{ key: 'FORKLIFT', label: 'Forklift', labelFr: 'Chariot élévateur', labelDe: 'Gabelstapler', labelIt: 'Carrello elevatore', order: 8 },
	{ key: 'OTHER', label: 'Other', labelFr: 'Autre', labelDe: 'Andere', labelIt: 'Altro', order: 9 },
	// Extras: existing dev fixtures use these keys, so seed them too for label resolution.
	{ key: 'UNIMOG', label: 'Unimog', labelFr: 'Unimog', labelDe: 'Unimog', labelIt: 'Unimog', order: 10 },
	{ key: 'PINZGAUER', label: 'Pinzgauer', labelFr: 'Pinzgauer', labelDe: 'Pinzgauer', labelIt: 'Pinzgauer', order: 11 },
];

const TRAILER_TYPE_DEFS: LookupDef[] = [
	{ key: 'FUEL_TANKER', label: 'Fuel Tanker', labelFr: 'Citerne carburant', labelDe: 'Tanklaster', labelIt: 'Cisterna carburante', order: 1 },
	{ key: 'CARGO', label: 'Cargo Trailer', labelFr: 'Remorque cargo', labelDe: 'Frachtanhänger', labelIt: 'Rimorchio cargo', order: 2 },
	{ key: 'KITCHEN', label: 'Field Kitchen', labelFr: 'Cuisine de campagne', labelDe: 'Feldküche', labelIt: 'Cucina da campo', order: 3 },
	{ key: 'GENERATOR', label: 'Generator', labelFr: 'Générateur', labelDe: 'Generator', labelIt: 'Generatore', order: 4 },
	{ key: 'OTHER', label: 'Other', labelFr: 'Autre', labelDe: 'Andere', labelIt: 'Altro', order: 5 },
];

// `archived` is deliberately omitted from update branches: never resurrect a row
// the admin manually archived. Labels/order DO refresh on re-seed (dev only —
// admin label edits will be clobbered; acceptable for dev seed, not for prod).
async function seedLookups(prisma: PrismaClient): Promise<void> {
	for (const def of RANK_DEFS) {
		await prisma.rankDef.upsert({
			where: { key: def.key },
			update: { label: def.label, labelFr: def.labelFr, labelDe: def.labelDe, labelIt: def.labelIt, order: def.order },
			create: def,
		});
	}
	for (const def of FUNCTION_DEFS) {
		await prisma.functionDef.upsert({
			where: { key: def.key },
			update: { label: def.label, labelFr: def.labelFr, labelDe: def.labelDe, labelIt: def.labelIt, order: def.order },
			create: def,
		});
	}
	for (const def of LICENSE_DEFS) {
		await prisma.licenseDef.upsert({
			where: { key: def.key },
			update: { label: def.label, labelFr: def.labelFr, labelDe: def.labelDe, labelIt: def.labelIt, order: def.order },
			create: def,
		});
	}
	for (const def of VEHICLE_TYPE_DEFS) {
		await prisma.vehicleTypeDef.upsert({
			where: { key: def.key },
			update: { label: def.label, labelFr: def.labelFr, labelDe: def.labelDe, labelIt: def.labelIt, order: def.order },
			create: def,
		});
	}
	for (const def of TRAILER_TYPE_DEFS) {
		await prisma.trailerTypeDef.upsert({
			where: { key: def.key },
			update: { label: def.label, labelFr: def.labelFr, labelDe: def.labelDe, labelIt: def.labelIt, order: def.order },
			create: def,
		});
	}
	console.log(`✅ Seeded lookups (${RANK_DEFS.length} ranks, ${FUNCTION_DEFS.length} functions, ${LICENSE_DEFS.length} licenses, ${VEHICLE_TYPE_DEFS.length} vehicle types, ${TRAILER_TYPE_DEFS.length} trailer types)`);
}

export async function seedDev(prisma: PrismaClient): Promise<void> {
	console.log('🌱 Seeding comprehensive demo database...');

	// Lookups always reconcile (even on re-seed) so labels stay in sync.
	await seedLookups(prisma);

	const existing = await prisma.user.findFirst({ where: { email: 'admin@hermes.dev' } });
	if (existing) {
		console.log('⚠️  Dev admin already exists. Skipping seed.');
		console.log('   To reseed: rm prisma/dev.db && npm run db:push && npm run db:seed');
		return;
	}

	const adminHash = await bcrypt.hash('admin1234', 10);
	const userHash = await bcrypt.hash('user1234', 10);

	const admin = await prisma.user.create({
		data: {
			email: 'admin@hermes.dev',
			passwordHash: adminHash,
			firstName: 'Admin',
			lastName: 'Dev',
			role: 'ADMIN',
		},
	});
	console.log('✅ Created admin user');

	const demoUser = await prisma.user.create({
		data: {
			email: 'user@hermes.dev',
			passwordHash: userHash,
			firstName: 'Demo',
			lastName: 'User',
		},
	});
	console.log('✅ Created demo user');

	const demoPlatoon = await prisma.platoon.create({
		data: {
			name: 'Sec LOG BIM7 (Dev)',
			inviteCode: 'DEV2026',
			invitesEnabled: true,
			memberships: {
				create: [
					{ userId: admin.id, isOwner: true },
					{ userId: demoUser.id, isOwner: false },
				],
			},
		},
	});
	console.log('✅ Created demo platoon');

	console.log('\n📧 Dev Account Credentials:');
	console.log('   Admin Email: admin@hermes.dev');
	console.log('   Admin Password: admin1234');
	console.log('   User Email: user@hermes.dev');
	console.log('   User Password: user1234');
	console.log(`   Platoon: ${demoPlatoon.name}\n`);

	// Create 10 map points across Switzerland
	const points = await Promise.all([
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'EARL Thun',
				type: 'EARL',
				lat: 46.7583,
				lng: 7.6281,
				metadata: JSON.stringify({ capacity: 'High', status: 'Operational' }),
			},
		}),
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'LOG Point Bern',
				type: 'LOG_POINT',
				lat: 46.948,
				lng: 7.4474,
				metadata: JSON.stringify({ capacity: 'Medium', status: 'Operational' }),
			},
		}),
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'ILT Emmen',
				type: 'ILT',
				lat: 47.0925,
				lng: 8.3041,
				metadata: JSON.stringify({ capacity: 'High', status: 'Operational' }),
			},
		}),
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'LOG Point Lausanne',
				type: 'LOG_POINT',
				lat: 46.5197,
				lng: 6.6323,
				metadata: JSON.stringify({ capacity: 'Medium', status: 'Operational' }),
			},
		}),
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'ILT Lyss',
				type: 'ILT',
				lat: 47.0751,
				lng: 7.3071,
				metadata: JSON.stringify({ capacity: 'Low', status: 'Limited' }),
			},
		}),
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'EARL Sion',
				type: 'EARL',
				lat: 46.2296,
				lng: 7.3584,
				metadata: JSON.stringify({ capacity: 'High', status: 'Operational' }),
			},
		}),
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'LOG Point Fribourg',
				type: 'LOG_POINT',
				lat: 46.8027,
				lng: 7.1537,
				metadata: JSON.stringify({ capacity: 'Medium', status: 'Operational' }),
			},
		}),
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'ILT Chamblon',
				type: 'ILT',
				lat: 46.7203,
				lng: 6.5939,
				metadata: JSON.stringify({ capacity: 'High', status: 'Operational' }),
			},
		}),
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'LOG Point Payerne',
				type: 'LOG_POINT',
				lat: 46.8194,
				lng: 6.9369,
				metadata: JSON.stringify({ capacity: 'Medium', status: 'Operational' }),
			},
		}),
		prisma.mapPoint.create({
			data: {
				platoonId: demoPlatoon.id,
				name: 'EARL Drognens',
				type: 'EARL',
				lat: 46.6819,
				lng: 7.0289,
				metadata: JSON.stringify({ capacity: 'High', status: 'Operational' }),
			},
		}),
	]);
	console.log('✅ Created 10 map points');

	// Create 33 personnel: 1 LT, 4 NCOs, 28 soldiers
	const firstNames = [
		'Alexandre',
		'Hans',
		'Peter',
		'Thomas',
		'Marco',
		'Andreas',
		'Michael',
		'Daniel',
		'Stefan',
		'Christian',
		'David',
		'Patrick',
		'Reto',
		'Martin',
		'Simon',
		'Lukas',
		'Nicolas',
		'Fabian',
		'Adrian',
		'Raphael',
		'Philipp',
		'Matthias',
		'Jonas',
		'Dominik',
		'Marc',
		'Kevin',
		'Pascal',
		'Benjamin',
		'Tobias',
		'Sandro',
		'Oliver',
		'Florian',
		'Manuel',
	];
	const lastNames = [
		'Javet',
		'Müller',
		'Schmidt',
		'Weber',
		'Frei',
		'Keller',
		'Huber',
		'Steiner',
		'Meier',
		'Schmid',
		'Lehmann',
		'Fischer',
		'Gerber',
		'Brunner',
		'Moser',
		'Baumann',
		'Wyss',
		'Zimmermann',
		'Roth',
		'Graf',
		'Widmer',
		'Hofmann',
		'Bieri',
		'Stauffer',
		'Lüthi',
		'Berger',
		'Ammann',
		'Hofer',
		'Kaufmann',
		'Rickli',
		'Zurcher',
		'Stucki',
		'Aebi',
	];
	const ranks = [
		'LIEUTENANT',
		'STAFF_SERGEANT',
		'SERGEANT',
		'SERGEANT',
		'CORPORAL',
		...Array(28).fill('SOLDIER'),
	];
	const functions = [
		'LOGISTICS_HANDLER',
		'LOGISTICS_HANDLER',
		'HEAVY_VEHICLE_DRIVER',
		'LOGISTICS_HANDLER',
		'LOGISTICS_HANDLER',
		...Array(28).fill('LOGISTICS_HANDLER'),
	];

	const personnel = [];
	for (let i = 0; i < 33; i++) {
		const licenses =
			i < 5 ? ['CAR', 'DURO', 'TRUCK'] : i % 3 === 0 ? ['CAR', 'DURO'] : ['CAR'];
		personnel.push(
			await prisma.personnel.create({
				data: {
					platoonId: demoPlatoon.id,
					firstName: firstNames[i],
					lastName: lastNames[i],
					rank: ranks[i],
					function: functions[i],
					licenses: JSON.stringify(licenses),
					presence: i % 7 !== 0,
					weaponRestriction: i % 11 === 0,
					medicalExemption: i % 13 === 0,
				},
			})
		);
	}
	console.log('✅ Created 33 personnel (1 LT, 4 NCOs, 28 soldiers)');

	// Create 30 vehicles
	const vehicleTypes = ['DURO', 'UNIMOG', 'PINZGAUER', 'MOWAG'];
	const vehicles = [];

	// 3 Fuel tankers
	for (let i = 0; i < 3; i++) {
		vehicles.push(
			await prisma.vehicle.create({
				data: {
					platoonId: demoPlatoon.id,
					name: `Fuel Tanker ${i + 1}`,
					licensePlate: `M-90${1000 + i}`,
					vehicleType: 'UNIMOG',
					fuelCapacity: 200,
					currentFuel: 180 - i * 20,
					isFuelTanker: true,
					fuelSupplyCapacity: 2000,
					currentFuelSupply: 1800 - i * 300,
					isFunctional: i !== 2,
				},
			})
		);
	}

	// 27 Regular vehicles
	for (let i = 0; i < 27; i++) {
		const vType = vehicleTypes[i % vehicleTypes.length];
		const baseCapacity =
			vType === 'DURO'
				? 180
				: vType === 'UNIMOG'
				? 200
				: vType === 'PINZGAUER'
				? 90
				: 140;
		vehicles.push(
			await prisma.vehicle.create({
				data: {
					platoonId: demoPlatoon.id,
					name: `${vType}-${String(i + 1).padStart(2, '0')}`,
					licensePlate: `M-${100000 + i}`,
					vehicleType: vType,
					fuelCapacity: baseCapacity,
					currentFuel: Math.floor(baseCapacity * (0.3 + Math.random() * 0.7)),
					isFuelTanker: false,
					fuelSupplyCapacity: 0,
					currentFuelSupply: 0,
					isFunctional: i % 8 !== 0,
				},
			})
		);
	}
	console.log('✅ Created 30 vehicles (3 fuel tankers, 27 transport)');

	// Create 28 supplies across all NATO classes
	const supplies = await Promise.all([
		// Class I - Subsistence
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_I',
				name: 'Combat Rations',
				quantity: 2500,
				unit: 'units',
				description: 'Daily rations for field operations',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_I',
				name: 'Water Bottles',
				quantity: 1500,
				unit: 'bottles',
				description: '1.5L water bottles',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_I',
				name: 'MRE',
				quantity: 800,
				unit: 'meals',
				description: 'Emergency field meals',
			},
		}),
		// Class II - General Supplies
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_II',
				name: 'Camouflage Nets',
				quantity: 45,
				unit: 'nets',
				description: 'Vehicle camouflage nets',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_II',
				name: 'Jerry Cans',
				quantity: 120,
				unit: 'cans',
				description: '20L fuel containers',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_II',
				name: 'Tow Ropes',
				quantity: 35,
				unit: 'ropes',
				description: 'Heavy duty recovery ropes',
			},
		}),
		// Class III - Fuel
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_III',
				name: 'Diesel Fuel',
				quantity: 15000,
				unit: 'liters',
				description: 'Vehicle diesel supply',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_III',
				name: 'Motor Oil',
				quantity: 500,
				unit: 'liters',
				description: '10W-40 engine oil',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_III',
				name: 'Hydraulic Fluid',
				quantity: 200,
				unit: 'liters',
				description: 'Hydraulic system fluid',
			},
		}),
		// Class IV - Construction Materials
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_IV',
				name: 'Sandbags',
				quantity: 2000,
				unit: 'bags',
				description: 'Empty sandbags for fortification',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_IV',
				name: 'Wooden Pallets',
				quantity: 150,
				unit: 'pallets',
				description: 'Euro pallets for storage',
			},
		}),
		// Class V - Ammunition
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_V',
				name: '5.56mm Ammunition',
				quantity: 25000,
				unit: 'rounds',
				description: 'Standard rifle ammunition',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_V',
				name: '9mm Pistol Ammunition',
				quantity: 5000,
				unit: 'rounds',
				description: 'Sidearm ammunition',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_V',
				name: 'Hand Grenades',
				quantity: 120,
				unit: 'grenades',
				description: 'HG85 training grenades',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_V',
				name: 'Smoke Grenades',
				quantity: 80,
				unit: 'grenades',
				description: 'Colored smoke grenades',
			},
		}),
		// Class VI - Personal Items
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_VI',
				name: 'Tactical Gloves',
				quantity: 100,
				unit: 'pairs',
				description: 'Cold weather tactical gloves',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_VI',
				name: 'Sleeping Bags',
				quantity: 40,
				unit: 'bags',
				description: '-10°C rated sleeping bags',
			},
		}),
		// Class VII - Major End Items
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_VII',
				name: 'Trailer Axles',
				quantity: 8,
				unit: 'axles',
				description: 'Replacement trailer axles',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_VII',
				name: 'Vehicle Batteries',
				quantity: 15,
				unit: 'batteries',
				description: '12V heavy duty batteries',
			},
		}),
		// Class VIII - Medical
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_VIII',
				name: 'First Aid Kits',
				quantity: 80,
				unit: 'kits',
				description: 'Individual first aid kits',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_VIII',
				name: 'Trauma Kits',
				quantity: 25,
				unit: 'kits',
				description: 'Advanced trauma care kits',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_VIII',
				name: 'Stretchers',
				quantity: 10,
				unit: 'stretchers',
				description: 'Folding field stretchers',
			},
		}),
		// Class IX - Repair Parts
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_IX',
				name: 'Oil Filters',
				quantity: 60,
				unit: 'filters',
				description: 'Engine oil filters',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_IX',
				name: 'Air Filters',
				quantity: 45,
				unit: 'filters',
				description: 'Engine air filters',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_IX',
				name: 'Brake Pads',
				quantity: 80,
				unit: 'sets',
				description: 'Vehicle brake pad sets',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_IX',
				name: 'Spark Plugs',
				quantity: 100,
				unit: 'plugs',
				description: 'Engine spark plugs',
			},
		}),
		// Class X - Non-Military
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_X',
				name: 'Office Supplies',
				quantity: 50,
				unit: 'sets',
				description: 'Paper, pens, folders',
			},
		}),
		prisma.supply.create({
			data: {
				platoonId: demoPlatoon.id,
				natoClass: 'CLASS_X',
				name: 'Cleaning Supplies',
				quantity: 30,
				unit: 'sets',
				description: 'Mops, brooms, detergent',
			},
		}),
	]);
	console.log('✅ Created 28 supply items (all NATO classes)');

	// Create 14 journal entries (last 2 weeks)
	const today = new Date();
	today.setHours(0, 0, 0, 0);

	const journalTemplates = [
		{
			pr: 'Full platoon strength, all personnel present and accounted for',
			pp: 'No changes expected',
			ir: 'Morning briefing completed, safety protocols reviewed',
			ip: 'Vehicle maintenance training scheduled for 1400',
			lr: 'Fuel resupply completed - 3000L diesel received from EARL Thun',
			lp: 'Ammunition delivery expected 0800 tomorrow',
			cr: 'No incidents to report',
			cp: 'Standard operations continue',
			notes: 'Weather: Clear, 12°C, All systems operational',
		},
		{
			pr: '2 soldiers on medical leave, 1 on administrative leave',
			pp: 'Medical personnel return expected in 3 days',
			ir: 'Driver certification refresher completed for 8 personnel',
			ip: 'First aid recertification training scheduled',
			lr: 'Received 1500 rations, distributed to squads',
			lp: 'Major supply run to LOG Point Bern planned',
			cr: 'Minor vehicle accident (Duro-15) - no injuries, damage assessment ongoing',
			cp: 'Enhanced safety briefing before operations',
			notes: 'Weather: Overcast, 8°C, Duro-15 in maintenance',
		},
		{
			pr: '31 personnel present, 2 on leave',
			pp: 'Full strength by end of week',
			ir: 'Convoy operations briefing delivered by Lt Javet',
			ip: 'Night operations training planned for next week',
			lr: 'Class V supplies delivered - 15000 rounds 5.56mm',
			lp: 'Fuel tanker deployment to forward positions',
			cr: 'Excellent performance during convoy exercise',
			cp: 'Continue current training regimen',
			notes: 'Weather: Rain, 10°C, All vehicles serviceable',
		},
		{
			pr: 'Cpl Frei returned from medical leave, full operational status',
			pp: 'No personnel changes anticipated',
			ir: 'Weapons maintenance training completed',
			ip: 'Map reading and navigation refresher scheduled',
			lr: 'Routine supply check completed, all levels adequate',
			lp: 'Minor resupply run planned for Class I items',
			cr: 'No incidents',
			cp: 'Standard operations',
			notes: 'Weather: Sunny, 15°C, High morale reported',
		},
		{
			pr: '28 personnel present, 5 attending external course',
			pp: 'Course attendees return Friday',
			ir: 'No formal instruction, maintenance focus',
			ip: 'Squad leader meeting scheduled 0900 tomorrow',
			lr: 'Fuel consumption higher than expected - investigate',
			lp: 'Full inventory audit scheduled for Thursday',
			cr: 'Disciplinary action - Soldier Hofer (tardiness), verbal warning',
			cp: 'Monitor punctuality across platoon',
			notes: 'Weather: Fog, 6°C, Visibility issues morning',
		},
		{
			pr: 'Full platoon strength restored',
			pp: 'Weekend leave for 8 personnel approved',
			ir: 'External course debrief received from SSgt Müller',
			ip: 'Implement new procedures learned at course',
			lr: 'Major resupply completed - all NATO classes restocked',
			lp: 'Prepare for week-long field exercise',
			cr: 'Outstanding performance during inspection',
			cp: 'Maintain high standards',
			notes: 'Weather: Clear, 14°C, Commendation from battalion',
		},
		{
			pr: '25 personnel present (8 on weekend leave)',
			pp: 'Full strength Monday 0600',
			ir: 'Skeleton crew operations briefing',
			ip: 'Field exercise preparation begins Monday',
			lr: 'Light operations, minimal supply consumption',
			lp: 'Pre-exercise equipment check scheduled',
			cr: 'Quiet day, no incidents',
			cp: 'Rest and preparation for exercise',
			notes: 'Weather: Partly cloudy, 11°C, Weekend duty',
		},
		{
			pr: 'All personnel returned from leave, ready for field exercise',
			pp: 'Deploy to training area Tuesday morning',
			ir: 'Field exercise briefing - 5 day operation',
			ip: 'Convoy departs 0600, full tactical operations',
			lr: 'Complete supply loadout for field exercise completed',
			lp: 'Resupply convoy scheduled for day 3',
			cr: 'High readiness level achieved',
			cp: 'Execute exercise with precision',
			notes: 'Weather: Clear, 13°C, All vehicles loaded and ready',
		},
		{
			pr: 'Field exercise Day 2 - all personnel accounted for',
			pp: 'Continue operations as planned',
			ir: 'Tactical movement exercises executed successfully',
			ip: 'Resupply operations training tomorrow',
			lr: 'Fuel consumption 30% higher than planned - tactical movements',
			lp: 'Emergency fuel resupply requested for tomorrow',
			cr: 'Minor equipment issues - 2 vehicles requiring field repairs',
			cp: 'Mechanics working overnight on repairs',
			notes: 'Weather: Rain, 7°C, Challenging conditions, troops performing well',
		},
		{
			pr: 'Field exercise Day 4 - 1 soldier heat exhaustion (Soldier Berger), evacuated',
			pp: 'Monitor all personnel for fatigue signs',
			ir: 'Resupply operations executed per doctrine',
			ip: 'Final assault phase planned for tomorrow',
			lr: 'Emergency fuel resupply received, Class I running low',
			lp: 'Final resupply drop tomorrow 1000',
			cr: 'Soldier Berger medical evacuation handled professionally',
			cp: 'Enhanced hydration protocols implemented',
			notes: 'Weather: Hot, 24°C, Unusual heat wave',
		},
		{
			pr: 'Field exercise concluded, return to base, 32 personnel (1 in hospital)',
			pp: 'Stand down Friday, Soldier Berger returns Monday',
			ir: 'Exercise debrief conducted, lessons learned documented',
			ip: 'After-action review scheduled for Monday',
			lr: 'Significant supply depletion, full resupply required',
			lp: 'Major logistics operation scheduled for Saturday',
			cr: 'Excellent performance under challenging conditions',
			cp: 'Well-deserved rest for all personnel',
			notes: 'Weather: Clear, 16°C, Exercise objectives achieved',
		},
		{
			pr: '15 personnel on stand-down, 18 volunteered for resupply',
			pp: 'Full rest period ends tonight',
			ir: 'No formal instruction - recovery day',
			ip: 'Normal training resumes Monday',
			lr: 'Major resupply from LOG Point Bern - 15 vehicle convoy',
			lp: 'Equipment maintenance and inventory updates',
			cr: 'High morale despite fatigue',
			cp: 'Monitor personnel recovery',
			notes: 'Weather: Sunny, 15°C, Successful resupply',
		},
		{
			pr: 'Full platoon strength, Soldier Berger returned, fit for duty',
			pp: 'Normal operations schedule',
			ir: 'After-action review from field exercise',
			ip: 'Implement improvements identified in review',
			lr: 'All supply levels returned to normal',
			lp: 'Routine operations, minor resupply as needed',
			cr: 'Recognition ceremony for outstanding performance',
			cp: 'Maintain high standards',
			notes: 'Weather: Clear, 13°C, Commendation from brigade',
		},
		{
			pr: 'All personnel present and accounted for',
			pp: 'No changes expected',
			ir: 'Vehicle convoy operations refresher training',
			ip: 'Weapons qualification scheduled for next week',
			lr: 'Routine supply check, all adequate',
			lp: 'Plan for ammunition delivery Wednesday',
			cr: 'No incidents',
			cp: 'Standard operations',
			notes: 'Weather: Cloudy, 11°C, Normal training cycle',
		},
	];

	for (let i = 13; i >= 0; i--) {
		const entryDate = new Date(today);
		entryDate.setDate(entryDate.getDate() - i);
		const t = journalTemplates[13 - i];

		await prisma.journalEntry.create({
			data: {
				platoonId: demoPlatoon.id,
				date: entryDate,
				retrospectivePersonnel: t.pr,
				perspectivePersonnel: t.pp,
				retrospectiveInstruction: t.ir,
				perspectiveInstruction: t.ip,
				retrospectiveLogistics: t.lr,
				perspectiveLogistics: t.lp,
				retrospectiveConduct: t.cr,
				perspectiveConduct: t.cp,
				notes: t.notes,
			},
		});
	}
	console.log('✅ Created 14 journal entries (last 2 weeks)');

	// Create calendar events for next 30 days
	let eventCount = 0;

	for (let i = 1; i <= 30; i++) {
		const eventDate = new Date(today);
		eventDate.setDate(eventDate.getDate() + i);

		// Weekly supply missions
		if (i % 7 === 1) {
			await prisma.calendarEvent.create({
				data: {
					platoonId: demoPlatoon.id,
					date: eventDate,
					title: `Weekly Supply Run - EARL Thun`,
					eventType: 'SUPPLY_MISSION',
					startTime: '06:00',
					endTime: '16:00',
					notes: 'Routine supply pickup - fuel, rations, ammunition',
					linkedPersonnelIds: JSON.stringify([
						personnel[1].id,
						personnel[5].id,
						personnel[8].id,
					]),
				},
			});
			eventCount++;
		}

		// Regular transport missions
		if (i % 5 === 2) {
			await prisma.calendarEvent.create({
				data: {
					platoonId: demoPlatoon.id,
					date: eventDate,
					title: 'Transport Mission - LOG Point Bern',
					eventType: 'TRANSPORT',
					startTime: '08:00',
					endTime: '17:00',
					notes: 'Equipment transport to forward base',
					linkedPersonnelIds: JSON.stringify([
						personnel[2].id,
						personnel[6].id,
						personnel[10].id,
					]),
				},
			});
			eventCount++;
		}

		// Training exercises
		if (i === 5 || i === 15 || i === 25) {
			await prisma.calendarEvent.create({
				data: {
					platoonId: demoPlatoon.id,
					date: eventDate,
					title: 'Platoon Training Exercise',
					eventType: 'EXERCISE',
					startTime: '07:00',
					endTime: '18:00',
					notes: 'Full platoon tactical logistics exercise with convoy operations',
					linkedPersonnelIds: JSON.stringify(personnel.slice(0, 20).map(p => p.id)),
				},
			});
			eventCount++;
		}

		// Weekly NCO meetings
		if (i === 3 || i === 10 || i === 17 || i === 24) {
			await prisma.calendarEvent.create({
				data: {
					platoonId: demoPlatoon.id,
					date: eventDate,
					title: 'NCO Meeting',
					eventType: 'MEETING',
					startTime: '09:00',
					endTime: '11:00',
					notes: 'Weekly coordination meeting - NCOs and platoon commander',
					linkedPersonnelIds: JSON.stringify([
						personnel[0].id,
						personnel[1].id,
						personnel[2].id,
						personnel[3].id,
						personnel[4].id,
					]),
				},
			});
			eventCount++;
		}

		// Special events
		if (i === 8) {
			await prisma.calendarEvent.create({
				data: {
					platoonId: demoPlatoon.id,
					date: eventDate,
					title: 'Driver Certification Training',
					eventType: 'INSTRUCTION',
					startTime: '08:00',
					endTime: '17:00',
					notes: 'Category C and D license refresher course',
					linkedPersonnelIds: JSON.stringify([
						personnel[1].id,
						personnel[2].id,
						personnel[7].id,
						personnel[11].id,
					]),
				},
			});
			eventCount++;
		}

		if (i === 12) {
			await prisma.calendarEvent.create({
				data: {
					platoonId: demoPlatoon.id,
					date: eventDate,
					title: 'Medical Readiness Training',
					eventType: 'INSTRUCTION',
					startTime: '09:00',
					endTime: '15:00',
					notes: 'First aid and combat lifesaver certification',
					linkedPersonnelIds: JSON.stringify(personnel.slice(0, 15).map(p => p.id)),
				},
			});
			eventCount++;
		}

		if (i === 18) {
			await prisma.calendarEvent.create({
				data: {
					platoonId: demoPlatoon.id,
					date: eventDate,
					title: 'Vehicle Maintenance Day',
					eventType: 'OTHER',
					startTime: '07:00',
					endTime: '18:00',
					notes: 'Full fleet maintenance inspection and service',
					linkedPersonnelIds: JSON.stringify(personnel.slice(5, 25).map(p => p.id)),
				},
			});
			eventCount++;
		}

		// Multi-day field exercise
		if (i === 20 || i === 21 || i === 22) {
			await prisma.calendarEvent.create({
				data: {
					platoonId: demoPlatoon.id,
					date: eventDate,
					title: `3-Day Field Exercise - Day ${i - 19}`,
					eventType: 'EXERCISE',
					startTime: '06:00',
					endTime: '22:00',
					notes: `Extended field exercise with tactical logistics - Day ${
						i - 19
					} of 3`,
					linkedPersonnelIds: JSON.stringify(personnel.slice(0, 30).map(p => p.id)),
				},
			});
			eventCount++;
		}

		if (i === 28) {
			await prisma.calendarEvent.create({
				data: {
					platoonId: demoPlatoon.id,
					date: eventDate,
					title: 'Battalion Logistics Coordination Meeting',
					eventType: 'MEETING',
					startTime: '10:00',
					endTime: '14:00',
					notes: 'Monthly coordination meeting at battalion HQ',
					linkedPersonnelIds: JSON.stringify([personnel[0].id, personnel[1].id]),
				},
			});
			eventCount++;
		}
	}
	console.log(`✅ Created ${eventCount} calendar events (next 30 days)`);

	console.log('\n🎉 Comprehensive database seeded successfully!\n');
	console.log('📊 Summary:');
	console.log(`   • Admin account: admin@hermes.dev / admin1234`);
	console.log(`   • User account: user@hermes.dev / user1234`);
	console.log(`   • Platoon: ${demoPlatoon.name}`);
	console.log(`   • 10 operational points across Switzerland`);
	console.log(`   • 33 personnel (1 LT, 4 NCOs, 28 soldiers)`);
	console.log(`   • 30 vehicles (3 fuel tankers, 27 transport)`);
	console.log(`   • 28 supply items (all NATO classes)`);
	console.log(`   • 14 journal entries (last 2 weeks)`);
	console.log(`   • ${eventCount} calendar events (next 30 days)`);
	console.log('\n🚀 Ready to start: npm start');
	console.log('\n💡 Login with:');
	console.log('   Admin: admin@hermes.dev / admin1234');
	console.log('   User:  user@hermes.dev / user1234');
}
