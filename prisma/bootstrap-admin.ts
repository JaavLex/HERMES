import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD env vars are required.');
    process.exit(1);
  }
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    console.error(`Refusing to bootstrap: ${userCount} user(s) already exist.`);
    process.exit(1);
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await prisma.user.create({
    data: {
      email,
      passwordHash,
      firstName: 'Admin',
      lastName: 'Root',
      role: 'ADMIN',
    },
  });
  console.log(`Created admin: ${admin.email} (id=${admin.id})`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
