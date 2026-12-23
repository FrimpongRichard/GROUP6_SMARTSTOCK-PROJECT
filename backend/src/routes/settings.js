import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("settings")
      .select("*")
      .eq("user_id", req.user.id)
      .single();

    if (error && error.code !== "PGRST116") {
      return next(error);
    }

    res.json({ settings: data || {} });
  } catch (err) {
    next(err);
  }
});

router.put("/", async (req, res, next) => {
  try {
    const { currency, lowStockThreshold, dateFormat, theme } = req.body;

    const { data: existing } = await supabase
      .from("settings")
      .select("id")
      .eq("user_id", req.user.id)
      .single();

    const payload = {
      currency,
      low_stock_threshold: lowStockThreshold,
      date_format: dateFormat,
      theme,
      updated_at: new Date().toISOString(),
    };

    if (existing) {
      const { data, error } = await supabase
        .from("settings")
        .update(payload)
        .eq("id", existing.id)
        .select()
        .single();

      if (error) return next(error);
      return res.json({ settings: data });
    }

    const { data, error } = await supabase
      .from("settings")
      .insert({ ...payload, user_id: req.user.id })
      .select()
      .single();

    if (error) return next(error);
    res.status(201).json({ settings: data });
  } catch (err) {
    next(err);
  }
});

export default router;
