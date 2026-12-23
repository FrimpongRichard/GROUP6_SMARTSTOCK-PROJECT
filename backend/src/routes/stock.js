import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { run, db, loadBusiness, check } from '../lib/inventory.js';

const router = Router();
router.use(requireAuth, loadBusiness);

const Stock = z.object({
  productId: z.string().uuid(),
  type: z.enum(['in', 'out']),
  quantity: z.number().int().positive(),
  reason: z.string().trim().min(1),
  note: z.string().optional(),
});

router.get('/', async (req, res) => {
  const rows = await run(db.from('stock_movements').select('*, products(name)')
    .eq('business_id', req.business.id).order('id', { ascending: false }));
  res.json(rows.map((m) => ({
    id: m.id, productId: m.product_id, productName: m.products.name, type: m.type,
    quantity: m.quantity, reason: m.reason, note: m.note, date: m.date,
  })));
});

router.post('/', async (req, res) => {
  const b = check(Stock, req.body);
  await run(db.rpc('adjust_stock', {
    p_business: req.business.id, p_product: b.productId, p_type: b.type,
    p_qty: b.quantity, p_reason: b.reason, p_note: b.note || '',
  }));
  res.status(201).json({ ok: true });
});

export default router;
