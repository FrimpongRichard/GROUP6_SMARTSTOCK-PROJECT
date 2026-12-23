import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("businesses")
      .select("*")
      .eq("owner_id", req.user.id)
      .single();

    if (error && error.code !== "PGRST116") {
      return next(error);
    }

    if (!data) {
      return res.json({ business: null });
    }

    res.json({ business: data });
  } catch (err) {
    next(err);
  }
});

router.put("/", async (req, res, next) => {
  try {
    const { name, description, currency, lowStockThreshold } = req.body;

    const { data: existing } = await supabase
      .from("businesses")
      .select("id")
      .eq("owner_id", req.user.id)
      .single();

    if (existing) {
      const { data, error } = await supabase
        .from("businesses")
        .update({
          name,
          description,
          currency,
          low_stock_threshold: lowStockThreshold,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) return next(error);
      return res.json({ business: data });
    }

    const { data, error } = await supabase
      .from("businesses")
      .insert({
        owner_id: req.user.id,
        name,
        description,
        currency,
        low_stock_threshold: lowStockThreshold,
      })
      .select()
      .single();

    if (error) return next(error);
    res.status(201).json({ business: data });
  } catch (err) {
    next(err);
  }
});

export default router;
