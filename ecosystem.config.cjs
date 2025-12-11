// PM2 Configuration for Production
// Install PM2: npm install -g pm2
// Start: pm2 start ecosystem.config.cjs
// Monitor: pm2 monit
// Logs: pm2 logs

module.exports = {
	apps: [
		{
			name: 'hermes-api',
			script: 'server/index.ts',
			interpreter: 'node',
			interpreter_args: '--loader tsx',
			instances: 'max', // Use all CPU cores
			exec_mode: 'cluster',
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
			listen_timeout: 3000,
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
				'npm install --legacy-peer-deps && pm2 reload ecosystem.config.cjs --env production',
		},
	},
};
