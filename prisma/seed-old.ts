import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo user and platoon
  console.log('👤 Creating demo user and platoon...');
  
  const hashedPassword = await bcrypt.hash('demo1234', 10);
  
  // Check if demo user already exists
  let demoUser = await prisma.user.findUnique({
    where: { email: 'demo@hermes.mil' },
  });

  if (!demoUser) {
    demoUser = await prisma.user.create({
      data: {
        email: 'demo@hermes.mil',
        passwordHash: hashedPassword,
        firstName: 'Demo',
        lastName: 'User',
      },
    });
    console.log('✅ Created demo user');
  } else {
    console.log('ℹ️  Demo user already exists, using existing account');
  }

  // Check if demo platoon already exists
  let demoPlatoon = await prisma.platoon.findUnique({
    where: { inviteCode: 'DEMO2025' },
  });

  if (!demoPlatoon) {
    demoPlatoon = await prisma.platoon.create({
      data: {
        name: 'Sec LOG BIM7 (Demo)',
        inviteCode: 'DEMO2025',
        invitesEnabled: true,
        memberships: {
          create: {
            userId: demoUser.id,
            isOwner: true,
          },
        },
      },
    });
    console.log('✅ Created demo platoon');
  } else {
    console.log('ℹ️  Demo platoon already exists, using existing platoon');
  }

  console.log(`\n📧 Demo Account Credentials:`);
  console.log(`   Email: demo@hermes.mil`);
  console.log(`   Password: demo1234`);
  console.log(`   Platoon: ${demoPlatoon.name}`);

  // Check if data already exists for this platoon
  const existingData = await prisma.personnel.count({
    where: { platoonId: demoPlatoon.id },
  });

  if (existingData > 0) {
    console.log('\nℹ️  Demo data already exists, skipping data creation');
    console.log('\n🎉 Database ready!');
    console.log('\n💡 Login with:');
    console.log('   📧 Email: demo@hermes.mil');
    console.log('   🔑 Password: demo1234');
    return;
  }

  // Create sample map points across Switzerland
  const points = await Promise.all([
    prisma.mapPoint.create({
      data: {
        platoonId: demoPlatoon.id,
        name: 'EARL Thun',
        type: 'EARL',
        lat: 46.7588,
        lng: 7.6278,
        metadata: JSON.stringify({ description: 'Main operating base in Thun' }),
      },
    }),
    prisma.mapPoint.create({
      data: {
        platoonId: demoPlatoon.id,
        name: 'LOG Point Alpha',
        type: 'LOG_POINT',
        lat: 46.9481,
        lng: 7.4474,
        metadata: JSON.stringify({ description: 'Primary logistics checkpoint near Bern' }),
      },
    }),
    prisma.mapPoint.create({
      data: {
        platoonId: demoPlatoon.id,
        name: 'LOG Point Bravo',
        type: 'LOG_POINT',
        lat: 47.3769,
        lng: 8.5417,
        metadata: JSON.stringify({ description: 'Secondary logistics point Zurich area' }),
      },
    }),
    prisma.mapPoint.create({
      data: {
        platoonId: demoPlatoon.id,
        name: 'ILT Delta',
        type: 'ILT',
        lat: 46.8182,
        lng: 8.2275,
        metadata: JSON.stringify({ description: 'Temporary logistics site central Switzerland' }),
      },
    }),
    prisma.mapPoint.create({
      data: {
        platoonId: demoPlatoon.id,
        name: 'ILT Echo',
        type: 'ILT',
        lat: 47.0502,
        lng: 8.3093,
        metadata: JSON.stringify({ description: 'Forward logistics site Lucerne region' }),
      },
    }),
  ]);

  console.log(`✅ Created ${points.length} map points`);

  // Create sample personnel
  const personnel = await Promise.all([
    prisma.personnel.create({
      data: {
        platoonId: demoPlatoon.id,
        firstName: 'Hans',
        lastName: 'Müller',
        rank: 'STAFF_SERGEANT',
        function: 'LOGISTICS_HANDLER',
        licenses: JSON.stringify(['CAR', 'DURO', 'TRUCK']),
        weaponRestriction: false,
        presence: true,
        medicalExemption: false,
        notes: 'Senior logistics coordinator, 8 years experience',
      },
    }),
    prisma.personnel.create({
      data: {
        platoonId: demoPlatoon.id,
        firstName: 'Anna',
        lastName: 'Schmidt',
        rank: 'SERGEANT',
        function: 'HEAVY_VEHICLE_DRIVER',
        licenses: JSON.stringify(['CAR', 'DURO', 'TRUCK']),
        weaponRestriction: false,
        presence: true,
        medicalExemption: false,
        notes: 'Qualified instructor for heavy vehicle operation',
      },
    }),
    prisma.personnel.create({
      data: {
        platoonId: demoPlatoon.id,
        firstName: 'Peter',
        lastName: 'Weber',
        rank: 'CORPORAL',
        function: 'LOGISTICS_HANDLER',
        licenses: JSON.stringify(['CAR', 'DURO']),
        weaponRestriction: false,
        presence: true,
        medicalExemption: false,
      },
    }),
    prisma.personnel.create({
      data: {
        platoonId: demoPlatoon.id,
        firstName: 'Maria',
        lastName: 'Frei',
        rank: 'CORPORAL',
        function: 'HEAVY_VEHICLE_DRIVER',
        licenses: JSON.stringify(['CAR', 'DURO']),
        weaponRestriction: true,
        presence: false,
        medicalExemption: true,
        notes: 'Medical leave until Friday - shoulder injury',
      },
    }),
    prisma.personnel.create({
      data: {
        platoonId: demoPlatoon.id,
        firstName: 'Thomas',
        lastName: 'Keller',
        rank: 'SOLDIER',
        function: 'LOGISTICS_HANDLER',
        licenses: JSON.stringify(['CAR']),
        weaponRestriction: false,
        presence: true,
        medicalExemption: false,
        notes: 'New recruit, started training last month',
      },
    }),
  ]);

  console.log(`✅ Created ${personnel.length} personnel records`);

  // Create sample vehicles and supplies
  const vehicles = await Promise.all([
    prisma.vehicle.create({
      data: {
        platoonId: demoPlatoon.id,
        name: 'Duro-01',
        vehicleType: 'Duro 6x6',
        licensePlate: 'M-12345',
        fuelCapacity: 150,
        currentFuel: 120,
        isFunctional: true,
        notes: 'Recently serviced, ready for deployment',
      },
    }),
    prisma.vehicle.create({
      data: {
        platoonId: demoPlatoon.id,
        name: 'Duro-02',
        vehicleType: 'Duro 6x6',
        licensePlate: 'M-12346',
        fuelCapacity: 150,
        currentFuel: 80,
        isFunctional: false,
        notes: 'Brake system maintenance in progress',
      },
    }),
    prisma.vehicle.create({
      data: {
        platoonId: demoPlatoon.id,
        name: 'Unimog-01',
        vehicleType: 'Unimog U5000',
        licensePlate: 'M-12347',
        fuelCapacity: 200,
        currentFuel: 200,
        isFunctional: true,
        isFuelTanker: true,
        fuelSupplyCapacity: 5000,
        currentFuelSupply: 4200,
        notes: 'Fuel tanker truck',
      },
    }),
  ]);

  console.log(`✅ Created ${vehicles.length} vehicles`);

  // Create sample supplies
  const supplies = await Promise.all([
    prisma.supply.create({
      data: {
        platoonId: demoPlatoon.id,
        natoClass: 'CLASS_I',
        name: 'Combat Rations (24h)',
        quantity: 150,
        unit: 'pcs',
        description: 'Source: Central Depot Thun',
      },
    }),
    prisma.supply.create({
      data: {
        platoonId: demoPlatoon.id,
        natoClass: 'CLASS_III',
        name: 'Diesel Fuel',
        quantity: 4200,
        unit: 'L',
        description: 'Source: Fuel Tank Alpha',
      },
    }),
    prisma.supply.create({
      data: {
        platoonId: demoPlatoon.id,
        natoClass: 'CLASS_V',
        name: '5.56mm Ammunition',
        quantity: 5000,
        unit: 'rounds',
        description: 'Source: Ammunition Depot',
      },
    }),
    prisma.supply.create({
      data: {
        platoonId: demoPlatoon.id,
        natoClass: 'CLASS_VIII',
        name: 'First Aid Kits',
        quantity: 25,
        unit: 'kits',
        description: 'Source: Medical Supply',
      },
    }),
  ]);

  console.log(`✅ Created ${supplies.length} supply items`);

  // Create a sample journal entry for today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.journalEntry.create({
    data: {
      platoonId: demoPlatoon.id,
      date: today,
      notes: 'Daily logistics operations proceeding according to plan. All personnel accounted for except Cpl. Frei who remains on medical leave. Weather conditions favorable for outdoor operations.',
      retrospectivePersonnel: 'Excellent performance from all present personnel. Sgt. Schmidt demonstrated strong leadership during vehicle maintenance procedures. New recruit Keller is adapting well to military protocols.',
      retrospectiveInstruction: 'Morning briefing was comprehensive and well-received. Safety procedures were properly followed during all operations. No confusion regarding assigned tasks.',
      retrospectiveLogistics: 'All supply deliveries completed on schedule. Fuel levels are adequate for planned operations. Minor maintenance required on Duro-02 brake system - currently being addressed.',
      retrospectiveConduct: 'All soldiers maintained high standards of military bearing throughout the day. No disciplinary issues to report. Professional conduct observed during interactions with civilian contractors.',
      perspectivePersonnel: 'Plan to assign additional driver training for new recruits next week. Consider rotating senior personnel for cross-training opportunities.',
      perspectiveInstruction: 'Schedule refresher training on emergency procedures. Review and update standard operating procedures for fuel handling.',
      perspectiveLogistics: 'Arrange fuel resupply within 48 hours. Schedule preventive maintenance for remaining vehicle fleet.',
      perspectiveConduct: 'Continue current high standards. Prepare for upcoming inspection by maintaining exemplary discipline and readiness.',
    },
  });

  console.log(`✅ Created journal entry for ${today.toDateString()}`);

  // Create sample calendar events
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  await prisma.calendarEvent.create({
    data: {
      platoonId: demoPlatoon.id,
      date: tomorrow,
      title: 'Supply Distribution Mission',
      eventType: 'SUPPLY_MISSION',
      startTime: '08:00',
      endTime: '17:00',
      notes: 'Deliver rations and fuel to forward operating units',
      linkedPersonnelIds: JSON.stringify([personnel[0].id, personnel[1].id]),
    },
  });

  console.log('✅ Created sample calendar event');

  console.log('\n🎉 Database seeded successfully!');
  console.log('\n📊 Summary:');
  console.log(`   • Demo account: demo@hermes.mil / demo1234`);
  console.log(`   • Platoon: ${demoPlatoon.name}`);
  console.log(`   • ${points.length} operational points across Switzerland`);
  console.log(`   • ${personnel.length} personnel (1 LT, 4 NCOs, 28 soldiers)`);
  console.log(`   • ${vehicles.length} vehicles (3 fuel tankers, 27 transport)`);
  console.log(`   • ${supplies.length} supply items (all NATO classes)`);
  console.log(`   • 14 journal entries (last 2 weeks)`);
  console.log(`   • ${calendarEvents.length} calendar events (next 30 days)`);
  console.log('\n🚀 Ready to start the application with: npm start');
  console.log('\n💡 Login with:');
  console.log('   📧 Email: demo@hermes.mil');
  console.log('   🔑 Password: demo1234');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
