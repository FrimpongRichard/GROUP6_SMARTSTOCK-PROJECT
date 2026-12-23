// Shared helpers for the B2 routes
import { supabaseAdmin as db } from '../config/supabase.js';

export { db };

const fail = (status, message) => Object.assign(new Error(message), { status });

export const run = async (query) => {
  const { data, error } = await query;
  if (!error) return data;
  if (error.code === 'P0001') throw fail(400, error.message);
  if (error.code === '23505') throw fail(409, 'That SKU is already in use');
  if (error.code === 'PGRST116') throw fail(404, 'Not found');
  if (error.code === '22P02') throw fail(400, 'Invalid id');
  throw error;
};

export const check = (schema, body) => {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  throw fail(400, result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', '));
};

export const loadBusiness = async (req, res, next) => {
  req.business = await run(db.from('businesses').select('id').eq('owner_id', req.user.id).maybeSingle());
  if (!req.business) throw fail(403, 'Create your business first');
  next();
};
