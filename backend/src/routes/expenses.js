import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const { from, to, category } = req.query;

    let query = supabase
      .from("expenses")
      .select("*")
      .eq("user_id", req.user.id)
      .order("date", { ascending: false });

    if (from) query = query.gte("date", from);
    if (to) query = query.lte("date", to);
    if (category) query = query.eq("category", category);

    const { data, error } = await query;
    if (error) return next(error);

    res.json({ expenses: data });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { description, amount, category, date, notes } = req.body;

    if (!description || !amount || !category || !date) {
      return res.status(400).json({
        error: "Description, amount, category and date are required.",
      });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: "Amount must be greater than zero." });
    }

    const { data, error } = await supabase
      .from("expenses")
      .insert({
        user_id: req.user.id,
        description,
        amount,
        category,
        date,
        notes: notes || null,
      })
      .select()
      .single();

    if (error) return next(error);
    res.status(201).json({ expense: data });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", id)
      .eq("user_id", req.user.id);

    if (error) return next(error);
    res.json({ message: "Expense deleted." });
  } catch (err) {
    next(err);
  }
});

export default router;
