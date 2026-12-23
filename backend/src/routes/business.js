import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { run, db } from "../lib/inventory.js";

const router = Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const { data } = await db
      .from("businesses")
      .select("*")
      .eq("owner_id", req.user.id)
      .maybeSingle();

    res.json({ business: data || null });
  } catch (err) {
    next(err);
  }
});

router.put("/", async (req, res, next) => {
  try {
    const { name, type, address, phone, email } = req.body;

    const { data: existing } = await db
      .from("businesses")
      .select("id")
      .eq("owner_id", req.user.id)
      .maybeSingle();

    if (existing) {
      const data = await run(
        db.from("businesses").update({ name, type, address, phone, email, updated_at: new Date().toISOString() })
          .eq("id", existing.id).select().single()
      );
      return res.json({ business: data });
    }

    const data = await run(
      db.from("businesses").insert({ owner_id: req.user.id, name, type, address, phone, email })
        .select().single()
    );
    res.status(201).json({ business: data });
  } catch (err) {
    next(err);
  }
});

export default router;
