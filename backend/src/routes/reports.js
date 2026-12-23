import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/summary", async (req, res, next) => {
  try {
    const { from, to } = req.query;

    let salesQuery = supabase
      .from("sales")
      .select("total, quantity, unit_cost")
      .eq("user_id", req.user.id)
      .neq("status", "Refunded");

    let expenseQuery = supabase
      .from("expenses")
      .select("amount")
      .eq("user_id", req.user.id);

    if (from) {
      salesQuery = salesQuery.gte("date", from);
      expenseQuery = expenseQuery.gte("date", from);
    }
    if (to) {
      salesQuery = salesQuery.lte("date", to);
      expenseQuery = expenseQuery.lte("date", to);
    }

    const [salesResult, expenseResult] = await Promise.all([
      salesQuery,
      expenseQuery,
    ]);

    if (salesResult.error) return next(salesResult.error);
    if (expenseResult.error) return next(expenseResult.error);

    const totalRevenue = salesResult.data.reduce((sum, s) => sum + s.total, 0);
    const totalCost = salesResult.data.reduce(
      (sum, s) => sum + s.unit_cost * s.quantity,
      0,
    );
    const totalExpenses = expenseResult.data.reduce((sum, e) => sum + e.amount, 0);
    const grossProfit = totalRevenue - totalCost;
    const netProfit = grossProfit - totalExpenses;
    const totalOrders = salesResult.data.length;
    const totalUnitsSold = salesResult.data.reduce((sum, s) => sum + s.quantity, 0);

    res.json({
      summary: {
        totalRevenue,
        totalCost,
        grossProfit,
        totalExpenses,
        netProfit,
        totalOrders,
        totalUnitsSold,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/sales", async (req, res, next) => {
  try {
    const { from, to, groupBy } = req.query;

    let query = supabase
      .from("sales")
      .select("date, total, category, product_name")
      .eq("user_id", req.user.id)
      .neq("status", "Refunded")
      .order("date", { ascending: true });

    if (from) query = query.gte("date", from);
    if (to) query = query.lte("date", to);

    const { data, error } = await query;
    if (error) return next(error);

    if (groupBy === "category") {
      const grouped = {};
      for (const sale of data) {
        const key = sale.category || "Uncategorized";
        if (!grouped[key]) grouped[key] = { category: key, total: 0, count: 0 };
        grouped[key].total += sale.total;
        grouped[key].count += 1;
      }
      return res.json({ salesReport: Object.values(grouped) });
    }

    if (groupBy === "date") {
      const grouped = {};
      for (const sale of data) {
        if (!grouped[sale.date]) grouped[sale.date] = { date: sale.date, total: 0, count: 0 };
        grouped[sale.date].total += sale.total;
        grouped[sale.date].count += 1;
      }
      return res.json({ salesReport: Object.values(grouped) });
    }

    res.json({ salesReport: data });
  } catch (err) {
    next(err);
  }
});

router.get("/expenses", async (req, res, next) => {
  try {
    const { from, to, groupBy } = req.query;

    let query = supabase
      .from("expenses")
      .select("date, amount, category, description")
      .eq("user_id", req.user.id)
      .order("date", { ascending: true });

    if (from) query = query.gte("date", from);
    if (to) query = query.lte("date", to);

    const { data, error } = await query;
    if (error) return next(error);

    if (groupBy === "category") {
      const grouped = {};
      for (const exp of data) {
        const key = exp.category || "Uncategorized";
        if (!grouped[key]) grouped[key] = { category: key, total: 0, count: 0 };
        grouped[key].total += exp.amount;
        grouped[key].count += 1;
      }
      return res.json({ expenseReport: Object.values(grouped) });
    }

    res.json({ expenseReport: data });
  } catch (err) {
    next(err);
  }
});

export default router;
