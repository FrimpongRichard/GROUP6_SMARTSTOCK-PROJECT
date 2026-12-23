import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { run, db, loadBusiness } from "../lib/inventory.js";

const router = Router();
const PAYMENTS = ["Mobile Money", "Cash", "Card"];
const STATUSES = ["Completed", "Pending"];

router.use(requireAuth, loadBusiness);

const toSale = (s) => ({
  id: s.id,
  invoice: s.invoice || "",
  date: s.created_at,
  customer: s.customer_name,
  total: s.total,
  payment: s.payment_method,
  status: s.status,
});

const DB_ERRORS = {
  PRODUCT_NOT_FOUND: [404, "Product not found."],
  NOT_ENOUGH_STOCK: [409, "Not enough stock."],
  SALE_NOT_FOUND: [404, "Sale not found."],
  ALREADY_REFUNDED: [409, "Sale is already refunded."],
};

function fail(error, res, next) {
  if (error.message && DB_ERRORS[error.message]) {
    const [status, message] = DB_ERRORS[error.message];
    return res.status(status).json({ error: message });
  }
  if (error.code === "P0001" && DB_ERRORS[error.message]) {
    const [status, message] = DB_ERRORS[error.message];
    return res.status(status).json({ error: message });
  }
  if (error.code === "22P02") {
    return res.status(400).json({ error: "Invalid id." });
  }
  return next(error);
}

router.get("/", async (req, res, next) => {
  try {
    const data = await run(
      db.from("sales").select("*")
        .eq("business_id", req.business.id)
        .order("created_at", { ascending: false })
    );
    res.json({ sales: data.map(toSale) });
  } catch (err) {
    fail(err, res, next);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const data = await run(
      db.from("sales").select("*")
        .eq("id", req.params.id)
        .eq("business_id", req.business.id)
        .maybeSingle()
    );
    if (!data) return res.status(404).json({ error: "Sale not found." });
    res.json({ sale: toSale(data) });
  } catch (err) {
    fail(err, res, next);
  }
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

  try {
    const data = await run(
      db.rpc("record_sale", {
        p_product: productId,
        p_quantity: quantity,
        p_customer: String(customer ?? "").trim() || "Walk-in customer",
        p_payment: payment,
        p_status: status,
        p_date: date,
      })
    );
    res.status(201).json({ sale: toSale(data) });
  } catch (err) {
    fail(err, res, next);
  }
});

router.patch("/:id/paid", async (req, res, next) => {
  try {
    const data = await run(
      db.from("sales").update({ status: "Completed" })
        .eq("id", req.params.id)
        .eq("business_id", req.business.id)
        .eq("status", "Pending")
        .select()
        .maybeSingle()
    );

    if (data) return res.json({ sale: toSale(data) });

    const found = await run(
      db.from("sales").select("*")
        .eq("id", req.params.id)
        .eq("business_id", req.business.id)
        .maybeSingle()
    );
    if (!found) return res.status(404).json({ error: "Sale not found." });
    res.status(409).json({ error: `Sale is already ${found.status.toLowerCase()}.` });
  } catch (err) {
    fail(err, res, next);
  }
});

router.post("/:id/refund", async (req, res, next) => {
  try {
    const data = await run(db.rpc("refund_sale", { p_sale: req.params.id }));
    res.json({ sale: toSale(data) });
  } catch (err) {
    fail(err, res, next);
  }
});

export default router;
