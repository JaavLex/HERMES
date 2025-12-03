import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create sample map points across Switzerland
  const points = await Promise.all([
    prisma.mapPoint.create({
      data: {
        name: 'EARL Thun',
        type: 'EARL',
        lat: 46.7588,
        lng: 7.6278,
        metadata: JSON.stringify({ description: 'Main operating base in Thun' }),
      },
    }),
    prisma.mapPoint.create({
      data: {
        name: 'LOG Point Alpha',
        type: 'LOG_POINT',
        lat: 46.9481,
        lng: 7.4474,
        metadata: JSON.stringify({ description: 'Primary logistics checkpoint near Bern' }),
      },
    }),
    prisma.mapPoint.create({
      data: {
        name: 'LOG Point Bravo',
        type: 'LOG_POINT',
        lat: 47.3769,
        lng: 8.5417,
        metadata: JSON.stringify({ description: 'Secondary logistics point Zurich area' }),
      },
    }),
    prisma.mapPoint.create({
      data: {
        name: 'ILT Delta',
        type: 'ILT',
        lat: 46.8182,
        lng: 8.2275,
        metadata: JSON.stringify({ description: 'Temporary logistics site central Switzerland' }),
      },
    }),
    prisma.mapPoint.create({
      data: {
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

  // Create sample assets
  const assets = await Promise.all([
    prisma.asset.create({
      data: {
        name: 'Duro-01',
        category: 'VEHICLE',
        subtype: 'Military Transport Truck',
        availability: 'OPERATIONAL',
        notes: 'Recently serviced, ready for deployment',
      },
    }),
    prisma.asset.create({
      data: {
        name: 'Duro-02',
        category: 'VEHICLE',
        subtype: 'Military Transport Truck',
        availability: 'IN_REPAIR',
        notes: 'Brake system maintenance in progress',
      },
    }),
    prisma.asset.create({
      data: {
        name: 'Fuel Tank Alpha',
        category: 'FUEL_TANK',
        availability: 'OPERATIONAL',
        capacity: 5000,
        currentLevel: 4200,
        notes: 'Main fuel depot, recently topped up',
      },
    }),
    prisma.asset.create({
      data: {
        name: 'Fuel Tank Bravo',
        category: 'FUEL_TANK',
        availability: 'OPERATIONAL',
        capacity: 3000,
        currentLevel: 1800,
        notes: 'Secondary fuel reserve, needs refill soon',
      },
    }),
    prisma.asset.create({
      data: {
        name: 'Equipment Trailer-01',
        category: 'TRAILER',
        availability: 'OPERATIONAL',
        notes: 'Mobile workshop equipment',
      },
    }),
    prisma.asset.create({
      data: {
        name: '5.56mm Ammunition Store',
        category: 'AMMUNITION',
        availability: 'OPERATIONAL',
        ammoType: '5.56mm NATO',
        ammoQty: 10000,
        notes: 'Primary ammunition storage, well stocked',
      },
    }),
    prisma.asset.create({
      data: {
        name: '9mm Ammunition Store',
        category: 'AMMUNITION',
        availability: 'OPERATIONAL',
        ammoType: '9mm Parabellum',
        ammoQty: 5000,
        notes: 'Sidearm ammunition reserve',
      },
    }),
  ]);

  console.log(`✅ Created ${assets.length} assets`);

  // Clear existing routes - new system will generate realistic road-based routes
  await prisma.route.deleteMany();
  console.log('🗑️  Cleared existing routes');

  // Note: Routes are now generated on-demand using OSRM for realistic road routing
  // Users can generate routes by selecting LOG Point and ILT, then clicking "Generate Routes"
  console.log('ℹ️  Routes will be generated on-demand using real road data via OSRM');

  // Create a sample journal entry for today (if it doesn't exist)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existingEntry = await prisma.journalEntry.findUnique({
    where: { date: today }
  });

  if (!existingEntry) {
    await prisma.journalEntry.create({
    data: {
      date: today,
      notes: 'Daily logistics operations proceeding according to plan. All personnel accounted for except Cpl. Frei who remains on medical leave. Weather conditions favorable for outdoor operations.',
      retrospectivePersonnel: 'Excellent performance from all present personnel. Sgt. Schmidt demonstrated strong leadership during vehicle maintenance procedures. New recruit Keller is adapting well to military protocols.',
      retrospectiveInstruction: 'Morning briefing was comprehensive and well-received. Safety procedures were properly followed during all operations. No confusion regarding assigned tasks.',
      retrospectiveLogistics: 'All supply deliveries completed on schedule. Fuel levels are adequate for planned operations. Minor maintenance required on Duro-02 brake system - currently being addressed.',
      retrospectiveConduct: 'All soldiers maintained high standards of military bearing throughout the day. No disciplinary issues to report. Professional conduct observed during interactions with civilian contractors.',
      perspectivePersonnel: 'Plan to assign additional driver training for new recruits next week. Consider rotating senior personnel for cross-training opportunities.',
      perspectiveInstruction: 'Schedule refresher training on emergency procedures. Review and update standard operating procedures for fuel handling.',
      perspectiveLogistics: 'Arrange fuel resupply for Fuel Tank Bravo within 48 hours. Schedule preventive maintenance for remaining vehicle fleet.',
      perspectiveConduct: 'Continue current high standards. Prepare for upcoming inspection by maintaining exemplary discipline and readiness.',
    },
  });

  console.log(`✅ Created journal entry for ${today.toDateString()}`);
  } else {
    console.log(`ℹ️  Journal entry for ${today.toDateString()} already exists, skipping`);
  }

  console.log('\n🎉 Database seeded successfully!');
  console.log('\n📊 Summary:');
  console.log(`   • ${points.length} operational points across Switzerland`);
  console.log(`   • ${personnel.length} personnel records`);
  console.log(`   • ${assets.length} logistics assets`);
  console.log(`   • 0 routes (generate on-demand using real road data)`);
  console.log(`   • 1 sample daily journal entry`);
  console.log('\n🚀 Ready to start the application with: npm start');
  console.log('💡 Generate realistic routes by selecting points and clicking "Generate Routes"');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
