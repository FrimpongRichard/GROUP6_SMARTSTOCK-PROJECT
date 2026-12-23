import { Router } from "express";
import { createClient } from "@supabase/supabase-js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const PAYMENTS = ["Mobile Money", "Cash", "Card"];
const STATUSES = ["Completed", "Pending"];

router.use(requireAuth);

// A client that acts as the logged-in user, so Row Level Security applies.
function db(req) {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${req.token}` } },
  });
}

// Database names -> frontend names
const toSale = (s) => ({
  id: s.id,
  invoice: s.invoice,
  date: s.date,
  customer: s.customer,
  productId: s.product_id,
  productName: s.product_name,
  category: s.category,
  quantity: s.quantity,
  unitPrice: s.unit_price,
  unitCost: s.unit_cost,
  total: s.total,
  payment: s.payment,
  status: s.status,
});

// Errors raised by the database functions -> HTTP responses
const DB_ERRORS = {
  PRODUCT_NOT_FOUND: [404, "Product not found."],
  NOT_ENOUGH_STOCK: [409, "Not enough stock."],
  SALE_NOT_FOUND: [404, "Sale not found."],
  ALREADY_REFUNDED: [409, "Sale is already refunded."],
};

function fail(error, res, next) {
  if (DB_ERRORS[error.message]) {
    const [status, message] = DB_ERRORS[error.message];
    return res.status(status).json({ error: message });
  }
  // 22P02 means an id was not in the right format
  if (error.code === "22P02") {
    return res.status(400).json({ error: "Invalid id." });
  }
  return next(error);
}

async function findSale(req) {
  return db(req)
    .from("sales")
    .select("*")
    .eq("id", req.params.id)
    .eq("user_id", req.user.id)
    .maybeSingle();
}

router.get("/", async (req, res, next) => {
  const { data, error } = await db(req)
    .from("sales")
    .select("*")
    .eq("user_id", req.user.id)
    .order("date", { ascending: false });

  if (error) return fail(error, res, next);
  res.json({ sales: data.map(toSale) });
});

router.get("/:id", async (req, res, next) => {
  const { data, error } = await findSale(req);

  if (error) return fail(error, res, next);
  if (!data) return res.status(404).json({ error: "Sale not found." });
  res.json({ sale: toSale(data) });
});

router.post("/", async (req, res, next) => {
  const {
    productId,
    quantity,
    customer,
    payment,
    status = "Completed",
    date = new Date().toISOString().slice(0, 10),
  } = req.body ?? {};

  if (!productId) {
    return res.status(400).json({ error: "Choose a product." });
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: "Quantity must be a whole number of at least 1." });
  }
  if (!PAYMENTS.includes(payment)) {
    return res.status(400).json({ error: `Payment must be one of: ${PAYMENTS.join(", ")}.` });
  }
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: "Status must be Completed or Pending." });
  }

  // The database function saves the sale and reduces stock together.
  const { data, error } = await db(req)
    .rpc("record_sale", {
      p_product: productId,
      p_quantity: quantity,
      p_customer: String(customer ?? "").trim() || "Walk-in customer",
      p_payment: payment,
      p_status: status,
      p_date: date,
    })
    .single();

  if (error) return fail(error, res, next);
  res.status(201).json({ sale: toSale(data) });
});

router.patch("/:id/paid", async (req, res, next) => {
  const { data, error } = await db(req)
    .from("sales")
    .update({ status: "Completed" })
    .eq("id", req.params.id)
    .eq("user_id", req.user.id)
    .eq("status", "Pending")
    .select()
    .maybeSingle();

  if (error) return fail(error, res, next);
  if (data) return res.json({ sale: toSale(data) });

  // Nothing changed: the sale is missing or is not pending.
  const found = await findSale(req);
  if (found.error) return fail(found.error, res, next);
  if (!found.data) return res.status(404).json({ error: "Sale not found." });
  res.status(409).json({ error: `Sale is already ${found.data.status.toLowerCase()}.` });
});

router.post("/:id/refund", async (req, res, next) => {
  // The database function marks the sale refunded and restores stock together.
  const { data, error } = await db(req).rpc("refund_sale", { p_sale: req.params.id }).single();

  if (error) return fail(error, res, next);
  res.json({ sale: toSale(data) });
});

export default router;
