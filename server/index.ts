import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';

// Import routes
import mapRoutes from './routes/map';
import personnelRoutes from './routes/personnel';
import vehiclesRoutes from './routes/vehicles';
import trailersRoutes from './routes/trailers';
import suppliesRoutes from './routes/supplies';
import journalRoutes from './routes/journal';
import routeGeneratorRoutes from './routes/routeGenerator';
import logStreamRoutes from './routes/logStream';
import ordersRoutes from './routes/orders';
import calendarRoutes from './routes/calendar';
import squadsRoutes from './routes/squads';
import activityLogRoutes from './routes/activityLog';
import bookingsRoutes from './routes/bookings';
import trailerBookingsRoutes from './routes/trailerBookings';
import convoysRoutes from './routes/convoys';

// Load environment variables
config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increased limit for convoy GeoJSON data
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Routes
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
