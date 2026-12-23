import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { run, db, loadBusiness, check } from '../lib/inventory.js';

const router = Router();
router.use(requireAuth, loadBusiness);

const text = z.string().trim().min(1);
const money = z.number().nonnegative();
const count = z.number().int().nonnegative();
const Product = z.object({ name: text, sku: text, category: text, price: money, cost: money, reorderLevel: count });
const NewProduct = Product.extend({ stock: count });

// Database names -> frontend names
const toProduct = (p) => ({
  id: p.id, name: p.name, sku: p.sku, category: p.category, price: p.price,
  cost: p.cost, stock: p.stock, reorderLevel: p.reorder_level,
});

// Change one product, only if it belongs to this business
const change = (req, values) =>
  run(db.from('products').update(values).eq('id', req.params.id)
    .eq('business_id', req.business.id).eq('is_active', true).select().single());

router.get('/', async (req, res) => {
  const rows = await run(db.from('products').select().eq('business_id', req.business.id)
    .eq('is_active', true).order('name'));
  res.json(rows.map(toProduct));
});

router.post('/', async (req, res) => {
  const b = check(NewProduct, req.body);
  const row = await run(db.rpc('add_product', {
    p_business: req.business.id, p_name: b.name, p_sku: b.sku, p_category: b.category,
    p_price: b.price, p_cost: b.cost, p_stock: b.stock, p_reorder: b.reorderLevel,
  }));
  res.status(201).json(toProduct(row));
});

router.put('/:id', async (req, res) => {
  const { reorderLevel, ...rest } = check(Product, req.body);
  res.json(toProduct(await change(req, { ...rest, reorder_level: reorderLevel })));
});

// Hide instead of erase, so old sales keep their product
router.delete('/:id', async (req, res) => {
  await change(req, { is_active: false });
  res.status(204).end();
});

export default router;
