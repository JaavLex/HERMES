#!/bin/bash
set -e

cd /home/ajavet/dev/MILLOGManager/server/routes

echo "Fixing orders.ts..."
# Fix all route handlers
sed -i "s/router\.get('\/', async (req, res)/router.get('\/', authenticateToken, async (req: AuthRequest, res)/" orders.ts
sed -i "s/router\.get('\/:id', async (req, res)/router.get('\/:id', authenticateToken, async (req: AuthRequest, res)/" orders.ts
sed -i "s/router\.post('\/', async (req, res)/router.post('\/', authenticateToken, async (req: AuthRequest, res)/" orders.ts
sed -i "s/router\.patch('\/:id\/status', async (req, res)/router.patch('\/:id\/status', authenticateToken, async (req: AuthRequest, res)/" orders.ts
sed -i "s/router\.post('\/:id\/return', async (req, res)/router.post('\/:id\/return', authenticateToken, async (req: AuthRequest, res)/" orders.ts
sed -i "s/router\.delete('\/:id', async (req, res)/router.delete('\/:id', authenticateToken, async (req: AuthRequest, res)/" orders.ts
sed -i "s/router\.delete('\/:id\/restore', async (req, res)/router.delete('\/:id\/restore', authenticateToken, async (req: AuthRequest, res)/" orders.ts

echo "Fixing trailers.ts..."
sed -i "s/import { logActivity } from '..\/utils\/activityLogger';/import { logActivity } from '..\/utils\/activityLogger';\nimport { authenticateToken, getPlatoonId, type AuthRequest } from '..\/utils\/auth.js';/" trailers.ts
sed -i "s/router\.get('\/', async (req, res)/router.get('\/', authenticateToken, async (req: AuthRequest, res)/" trailers.ts
sed -i "s/router\.post('\/', async (req, res)/router.post('\/', authenticateToken, async (req: AuthRequest, res)/" trailers.ts
sed -i "s/router\.put('\/:id', async (req, res)/router.put('\/:id', authenticateToken, async (req: AuthRequest, res)/" trailers.ts
sed -i "s/router\.patch('\/:id', async (req, res)/router.patch('\/:id', authenticateToken, async (req: AuthRequest, res)/" trailers.ts
sed -i "s/router\.patch('\/:id\/fuel', async (req, res)/router.patch('\/:id\/fuel', authenticateToken, async (req: AuthRequest, res)/" trailers.ts
sed -i "s/router\.delete('\/:id', async (req, res)/router.delete('\/:id', authenticateToken, async (req: AuthRequest, res)/" trailers.ts

echo "Fixing bookings.ts..."
sed -i "s/import { logActivity } from '..\/utils\/activityLogger';/import { logActivity } from '..\/utils\/activityLogger';\nimport { authenticateToken, getPlatoonId, type AuthRequest } from '..\/utils\/auth.js';/" bookings.ts
sed -i "s/router\.post('\/release-expired', async (req, res)/router.post('\/release-expired', authenticateToken, async (req: AuthRequest, res)/" bookings.ts
sed -i "s/router\.get('\/', async (req, res)/router.get('\/', authenticateToken, async (req: AuthRequest, res)/" bookings.ts
sed -i "s/router\.get('\/vehicle\/:vehicleId', async (req, res)/router.get('\/vehicle\/:vehicleId', authenticateToken, async (req: AuthRequest, res)/" bookings.ts
sed -i "s/router\.post('\/check-availability', async (req, res)/router.post('\/check-availability', authenticateToken, async (req: AuthRequest, res)/" bookings.ts
sed -i "s/router\.post('\/', async (req, res)/router.post('\/', authenticateToken, async (req: AuthRequest, res)/" bookings.ts
sed -i "s/router\.put('\/:id', async (req, res)/router.put('\/:id', authenticateToken, async (req: AuthRequest, res)/" bookings.ts
sed -i "s/router\.delete('\/:id', async (req, res)/router.delete('\/:id', authenticateToken, async (req: AuthRequest, res)/" bookings.ts
sed -i "s/router\.delete('\/event\/:eventId', async (req, res)/router.delete('\/event\/:eventId', authenticateToken, async (req: AuthRequest, res)/" bookings.ts

echo "Fixing trailerBookings.ts..."
sed -i "s/router\.post('\/release-expired', async (req, res)/router.post('\/release-expired', authenticateToken, async (req: AuthRequest, res)/" trailerBookings.ts
sed -i "s/router\.get('\/', async (req, res)/router.get('\/', authenticateToken, async (req: AuthRequest, res)/" trailerBookings.ts
sed -i "s/router\.post('\/', async (req, res)/router.post('\/', authenticateToken, async (req: AuthRequest, res)/" trailerBookings.ts
sed -i "s/router\.put('\/:id', async (req, res)/router.put('\/:id', authenticateToken, async (req: AuthRequest, res)/" trailerBookings.ts
sed -i "s/router\.delete('\/:id', async (req, res)/router.delete('\/:id', authenticateToken, async (req: AuthRequest, res)/" trailerBookings.ts
sed -i "s/router\.delete('\/event\/:eventId', async (req, res)/router.delete('\/event\/:eventId', authenticateToken, async (req: AuthRequest, res)/" trailerBookings.ts
sed -i "s/router\.post('\/check-availability', async (req, res)/router.post('\/check-availability', authenticateToken, async (req: AuthRequest, res)/" trailerBookings.ts

echo "✓ All routes have authentication middleware"
echo "Now you need to manually add platoonId extraction and usage in each route handler"
