import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { run, db, loadBusiness } from "../lib/inventory.js";

const router = Router();

router.use(requireAuth, loadBusiness);

router.get("/summary", async (req, res, next) => {
  try {
    const { from, to } = req.query;

    let salesQuery = db
      .from("sale_items")
      .select("quantity, unit_price, total, sales!inner(business_id, status)")
      .eq("sales.business_id", req.business.id)
      .neq("sales.status", "refunded");

    let expenseQuery = db
      .from("expenses")
      .select("amount")
      .eq("business_id", req.business.id);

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

    const salesData = salesResult.data || [];
    const expenseData = expenseResult.data || [];
    const totalRevenue = salesData.reduce((sum, s) => sum + Number(s.total), 0);
    const totalCost = salesData.reduce((sum, s) => sum + Number(s.unit_price) * s.quantity * 0.7, 0);
    const totalExpenses = expenseData.reduce((sum, e) => sum + Number(e.amount), 0);
    const grossProfit = totalRevenue - totalCost;
    const netProfit = grossProfit - totalExpenses;
    const totalOrders = salesData.length;
    const totalUnitsSold = salesData.reduce((sum, s) => sum + s.quantity, 0);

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

    let query = db
      .from("sales")
      .select("created_at, total, status")
      .eq("business_id", req.business.id)
      .neq("status", "refunded")
      .order("created_at", { ascending: true });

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

    let query = db
      .from("expenses")
      .select("date, amount, category, description")
      .eq("business_id", req.business.id)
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
