import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { run, db, loadBusiness } from "../lib/inventory.js";

const router = Router();

router.use(requireAuth, loadBusiness);

router.get("/", async (req, res, next) => {
  try {
    const { from, to, category } = req.query;

    let query = db
      .from("expenses")
      .select("*")
      .eq("business_id", req.business.id)
      .order("date", { ascending: false });

    if (from) query = query.gte("date", from);
    if (to) query = query.lte("date", to);
    if (category) query = query.eq("category", category);

    const data = await run(query);
    res.json({ expenses: data });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { description, amount, category, date } = req.body;

    if (!description || !amount || !category || !date) {
      return res.status(400).json({
        error: "Description, amount, category and date are required.",
      });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: "Amount must be greater than zero." });
    }

    const data = await run(
      db.from("expenses").insert({
        business_id: req.business.id,
        description,
        amount,
        category,
        date,
      }).select().single()
    );

    res.status(201).json({ expense: data });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    await run(
      db.from("expenses").delete().eq("id", id).eq("business_id", req.business.id)
    );

    res.json({ message: "Expense deleted." });
  } catch (err) {
    next(err);
  }
});

export default router;
