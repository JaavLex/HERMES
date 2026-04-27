// Vitest globalSetup-equivalent. Runs before the first test file is
// imported so that any module reading these env vars at the top of its
// file (e.g. server/utils/auth.ts validates JWT_SECRET length) sees the
// values below.

process.env.JWT_SECRET =
	process.env.JWT_SECRET ||
	'0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

// Skip the live HIBP network call in unit tests. The policy itself is
// covered by its own dedicated suite.
process.env.HIBP_DISABLE = process.env.HIBP_DISABLE ?? '1';

// Tests don't (and shouldn't) reach a real database, but several modules
// instantiate the Prisma client at import time. A bogus URL is enough.
process.env.DATABASE_URL =
	process.env.DATABASE_URL ||
	'postgres://test:test@127.0.0.1:5432/test?schema=public';
