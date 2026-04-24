import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config } from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import routes
import authRoutes from './routes/auth.js';
import mapRoutes from './routes/map.js';
import personnelRoutes from './routes/personnel.js';
import vehiclesRoutes from './routes/vehicles.js';
import trailersRoutes from './routes/trailers.js';
import suppliesRoutes from './routes/supplies.js';
import journalRoutes from './routes/journal.js';
import routeGeneratorRoutes from './routes/routeGenerator.js';
import logStreamRoutes from './routes/logStream.js';
import ordersRoutes from './routes/orders.js';
import calendarRoutes from './routes/calendar.js';
import squadsRoutes from './routes/squads.js';
import activityLogRoutes from './routes/activityLog.js';
import bookingsRoutes from './routes/bookings.js';
import trailerBookingsRoutes from './routes/trailerBookings.js';
import convoysRoutes from './routes/convoys.js';
import chatRoutes from './routes/chat.js';
import platoonRoutes from './routes/platoon.js';
import proxyRoutes from './routes/proxy.js';
import reconReportsRoutes from './routes/reconReports.js';
import adminRouter from './routes/admin/index.js';
import lookupsRouter from './routes/lookups.js';
import { prisma } from './utils/prisma.js';

// Load environment variables
config();

const app = express();
const PORT = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === 'production';

// Security: Helmet middleware for security headers
app.use(
	helmet({
		contentSecurityPolicy: {
			directives: {
				defaultSrc: ["'self'"],
				scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
				styleSrc: ["'self'", "'unsafe-inline'"],
				imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
				connectSrc: [
					"'self'",
					'https://nominatim.openstreetmap.org',
					'https://api.open-meteo.com',
					'https://*.tile.openstreetmap.org',
					'https://router.project-osrm.org',
					'https://routing.openstreetmap.de',
					'https://overpass-api.de',
				],
				fontSrc: ["'self'", 'data:'],
				objectSrc: ["'none'"],
				mediaSrc: ["'self'"],
				frameSrc: ["'none'"],
			},
		},
		crossOriginEmbedderPolicy: false,
	})
);

// Compression middleware — bypass SSE routes so responses flush in real time.
app.use(
	compression({
		filter: (req, res) => {
			if (req.originalUrl.startsWith('/api/logs/stream')) return false;
			return compression.filter(req, res);
		},
	})
);

// Logging middleware
if (isProduction) {
	const logFilePath = process.env.LOG_FILE_PATH;

	if (logFilePath) {
		const logDir = path.dirname(logFilePath);
		try {
			if (!fs.existsSync(logDir)) {
				fs.mkdirSync(logDir, { recursive: true });
			}
			const accessLogStream = fs.createWriteStream(logFilePath, { flags: 'a' });
			app.use(morgan('combined', { stream: accessLogStream }));
		} catch (error) {
			console.warn('Could not create log file, logging to console:', error);
			app.use(morgan('combined'));
		}
	} else {
		app.use(morgan('combined'));
	}
} else {
	app.use(morgan('dev'));
}

// Rate limiting
const generalLimiter = rateLimit({
	windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
	max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000'), // Increased from 100 to 1000
	standardHeaders: true,
	legacyHeaders: false,
	message: 'Too many requests from this IP, please try again later.',
});

const authLimiter = rateLimit({
	windowMs: parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
	max: parseInt(process.env.AUTH_RATE_LIMIT_MAX_REQUESTS || '20'), // Increased from 5 to 20
	standardHeaders: true,
	legacyHeaders: false,
	message: 'Too many authentication attempts, please try again later.',
	skipSuccessfulRequests: true,
});

// Apply rate limiting
app.use('/api/', generalLimiter);
app.use('/api/auth', authLimiter);

// CORS configuration
const allowedOrigins = isProduction
	? process.env.ALLOWED_ORIGINS?.split(',') || [
			process.env.FRONTEND_URL || 'https://your-domain.com',
	  ]
	: [
			'http://localhost:5173',
			'http://localhost:5174',
			'http://localhost:5175',
			'http://127.0.0.1:5173',
			'http://127.0.0.1:5174',
			'http://127.0.0.1:5175',
	  ];

app.use(
	cors({
		origin: allowedOrigins,
		credentials: true,
		methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
		allowedHeaders: ['Content-Type', 'Authorization'],
	})
);

app.use(cookieParser());
app.use(express.json({ limit: '50mb' })); // Increased limit for convoy GeoJSON data
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Auth routes (public)
app.use('/api/auth', authRoutes);

// Protected routes (require authentication) - we'll add auth middleware later
app.use('/api/points', mapRoutes);
app.use('/api/personnel', personnelRoutes);
app.use('/api/vehicles', vehiclesRoutes);
app.use('/api/trailers', trailersRoutes);
app.use('/api/supplies', suppliesRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/routes', routeGeneratorRoutes);
app.use('/api/logs', logStreamRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/squads', squadsRoutes);
app.use('/api/activity-log', activityLogRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/trailer-bookings', trailerBookingsRoutes);
app.use('/api/convoys', convoysRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/platoon', platoonRoutes);
app.use('/api/proxy', proxyRoutes);
app.use('/api/recon-reports', reconReportsRoutes);
app.use('/api/lookups', lookupsRouter);
app.use('/api/admin', adminRouter);

// Serve static files from the dist directory
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

// Health check
app.get('/api/health', (req, res) => {
	res.json({
		status: 'OK',
		message: 'HERMES Server is running',
		timestamp: new Date().toISOString(),
		environment: process.env.NODE_ENV || 'development',
		uptime: process.uptime(),
	});
});

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res) => {
	res.sendFile(path.join(distPath, 'index.html'));
});

// Metrics endpoint for Prometheus (optional)
app.get('/metrics', (req, res) => {
	// Add Prometheus metrics here if needed
	res.set('Content-Type', 'text/plain');
	res.send('# HELP hermes_up Server status\n# TYPE hermes_up gauge\nhermes_up 1\n');
});

// Error handling middleware
app.use((err: any, req: any, res: any, next: any) => {
	console.error('Error:', err);

	// Don't leak error details in production
	const errorMessage = isProduction
		? 'An error occurred processing your request'
		: err.message;

	res.status(err.status || 500).json({
		error: errorMessage,
		...(isProduction ? {} : { stack: err.stack }),
	});
});

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
	console.log(`\n${signal} received. Shutting down gracefully...`);

	// Stop accepting new connections
	server.close(() => {
		console.log('HTTP server closed');
	});

	// Close database connections
	await prisma.$disconnect();
	console.log('Database connections closed');

	process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
const server = app.listen(PORT, () => {
	console.log(`🚀 HERMES Server running on http://localhost:${PORT}`);
	console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
	console.log(`🔒 Environment: ${process.env.NODE_ENV || 'development'}`);
	if (isProduction) {
		console.log('✅ Production security enabled');
	}
});

export default app;
