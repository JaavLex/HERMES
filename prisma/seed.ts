import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
	if (process.env.NODE_ENV === 'production') {
		console.error('Refusing to seed in production. Use `npm run admin:bootstrap` instead.');
		process.exit(1);
	}
	const { seedDev } = await import('./seed-dev');
	await seedDev(prisma);
}

main()
	.catch(e => {
		console.error(e);
		process.exit(1);
	})
	.finally(() => prisma.$disconnect());
