import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';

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

// Load environment variables
config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(
	cors({
		origin: [
			'http://localhost:5173',
			'http://localhost:5174',
			'http://localhost:5175',
			'http://127.0.0.1:5173',
			'http://127.0.0.1:5174',
			'http://127.0.0.1:5175',
		], // Allow multiple Vite ports
		credentials: true, // Allow cookies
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

// Health check
app.get('/api/health', (req, res) => {
	res.json({ status: 'OK', message: 'HERMES Server is running' });
});

// Error handling middleware
app.use((err: any, req: any, res: any, next: any) => {
	console.error(err.stack);
	res.status(500).json({ error: 'Something went wrong!' });
});

// Graceful shutdown
process.on('SIGINT', async () => {
	console.log('Shutting down gracefully...');
	await prisma.$disconnect();
	process.exit(0);
});

app.listen(PORT, () => {
	console.log(`🚀 Server running on http://localhost:${PORT}`);
	console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});

export default app;
