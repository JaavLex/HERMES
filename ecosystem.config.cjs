// PM2 Configuration for Production
// Install PM2: npm install -g pm2
// Start: pm2 start ecosystem.config.cjs
// Monitor: pm2 monit
// Logs: pm2 logs

module.exports = {
	apps: [
		{
			name: 'hermes-api',
			// Run the compiled server JS — do not use the tsx loader in
			// production. Build with `npm run build:server` (the Dockerfile
			// already does this).
			script: 'dist-server/server/index.js',
			interpreter: 'node',
			// Single instance: the SSE log-stream router (server/routes/logStream.ts)
			// keeps connected clients and recent-log buffers in module-level
			// state. Cluster mode would split that state across workers and
			// admins would only see logs emitted by the worker their SSE
			// connection happens to land on. If you need horizontal scale,
			// move the broadcast to Redis pub/sub first, then bump this back
			// to 'max'.
			instances: 1,
			exec_mode: 'fork',
			watch: false,
			max_memory_restart: '1G',
			env_production: {
				NODE_ENV: 'production',
				PORT: 3001,
			},
			error_file: '/var/log/hermes/pm2-error.log',
			out_file: '/var/log/hermes/pm2-out.log',
			log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
			merge_logs: true,
			autorestart: true,
			max_restarts: 10,
			min_uptime: '10s',
			kill_timeout: 5000,

			// Monitoring
			instance_var: 'INSTANCE_ID',

			// Graceful reload
			wait_ready: true,
			listen_timeout: 10000,

			// Post-deploy hooks
			post_update: [
				'npm install --legacy-peer-deps',
				'npm run db:generate',
				'npm run build',
				'npm run build:server',
			],
		},
	],

	// Deployment configuration
	deploy: {
		production: {
			user: 'deploy',
			host: 'your-server.com',
			ref: 'origin/main',
			repo: 'git@github.com:JaavLex/MILLog-Manager.git',
			path: '/var/www/hermes',
			'post-deploy':
				'npm install --legacy-peer-deps && npm run build && npm run build:server && pm2 reload ecosystem.config.cjs --env production',
		},
	},
};
