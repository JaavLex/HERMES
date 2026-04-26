import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../server/utils/auth.js';
import {
  enforcePasswordPolicy,
  PasswordPolicyError,
} from '../server/utils/passwordPolicy.js';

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
  try {
    await enforcePasswordPolicy(password, 'admin-bootstrap');
  } catch (err) {
    if (err instanceof PasswordPolicyError) {
      console.error(`Refusing to bootstrap: ${err.message}`);
      console.error(
        'Generate a strong password with: openssl rand -base64 24',
      );
      process.exit(1);
    }
    throw err;
  }
  const passwordHash = await hashPassword(password);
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
