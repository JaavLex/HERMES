import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

// https://vite.dev/config/
export default defineConfig({
	plugins: [
		react(),
		// secrets.js-grempe is a CommonJS lib that calls `require('crypto')`
		// at module load and pulls in the full Node hash tree
		// (crypto-browserify → create-hash → ripemd160 → readable-stream →
		// stream/events/util/process). Vite externalises Node builtins for
		// the browser, so without polyfills every transitive `require` of a
		// Node module returns a stub that throws on property access. This
		// plugin shims them all in one go (no manual alias maintenance).
		nodePolyfills({
			include: ['crypto', 'stream', 'events', 'util', 'buffer', 'process'],
			globals: { Buffer: true, global: true, process: true },
			protocolImports: false,
		}),
	],
	server: {
		proxy: {
			'/api': {
				target: 'http://localhost:3001',
				changeOrigin: true,
				secure: false,
			},
		},
	},
	resolve: {
		extensions: ['.js', '.ts', '.jsx', '.tsx', '.json'],
	},
	optimizeDeps: {
		include: ['secrets.js-grempe'],
	},
});
