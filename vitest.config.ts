import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		// Run setup.ts before any test module is imported so env vars are
		// in place by the time server/utils/auth.ts validates them.
		setupFiles: ['./server/__tests__/setup.ts'],
		include: ['server/__tests__/**/*.test.ts'],
		environment: 'node',
		// JWT_SECRET / HIBP_DISABLE / DATABASE_URL are set by setup.ts but
		// we still pin a default here as a belt-and-braces fallback in
		// case a test bypasses setup (e.g. via vi.resetModules).
		env: {
			JWT_SECRET:
				'0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
			HIBP_DISABLE: '1',
			DATABASE_URL:
				'postgres://test:test@127.0.0.1:5432/test?schema=public',
		},
	},
});
