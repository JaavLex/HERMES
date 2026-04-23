import express from 'express';
import { prisma } from '../../utils/prisma.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  const [
    userCount,
    adminCount,
    platoonCount,
    personnelCount,
    vehicleCount,
    trailerCount,
    supplyCount,
    orderCount,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'ADMIN' } }),
    prisma.platoon.count(),
    prisma.personnel.count(),
    prisma.vehicle.count(),
    prisma.trailer.count(),
    prisma.supply.count(),
    prisma.logisticalOrder.count(),
    prisma.activityLog.findMany({
      orderBy: { timestamp: 'desc' },
      take: 20,
      include: {
        platoon: { select: { name: true } },
        user: { select: { email: true } },
      },
    }),
  ]);
  res.json({
    counts: {
      users: userCount,
      admins: adminCount,
      platoons: platoonCount,
      personnel: personnelCount,
      vehicles: vehicleCount,
      trailers: trailerCount,
      supplies: supplyCount,
      orders: orderCount,
    },
    recentActivity,
  });
});

export default router;
