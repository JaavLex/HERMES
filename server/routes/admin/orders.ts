import express from 'express';
import { prisma } from '../../utils/prisma.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const { platoonId } = req.query;
  const where = platoonId ? { platoonId: String(platoonId) } : {};
  const orders = await prisma.logisticalOrder.findMany({
    where,
    include: { platoon: { select: { id: true, name: true } } },
    orderBy: { orderDate: 'desc' },
  });
  res.json(orders);
});

router.get('/:id', async (req, res) => {
  const order = await prisma.logisticalOrder.findUnique({
    where: { id: req.params.id },
    include: { platoon: { select: { id: true, name: true } } },
  });
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  res.json(order);
});

export default router;
