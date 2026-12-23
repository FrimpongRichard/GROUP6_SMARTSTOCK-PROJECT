import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { db } from "../lib/inventory.js";

const router = Router();

router.post("/register", async (req, res, next) => {
  try {
    const { email, password, businessName, fullName, phone } = req.body;

    if (!email || !password || !businessName) {
      return res.status(400).json({ error: "Email, password and business name are required." });
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { business_name: businessName, full_name: fullName, phone } },
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    if (data.user) {
      await db.from("businesses").insert({
        owner_id: data.user.id,
        name: businessName,
        phone: phone || null,
      });
    }

    res.status(201).json({
      message: "Account created.",
      user: { id: data.user.id, email: data.user.email },
      session: data.session,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      return res.status(401).json({ error: error.message });
    }

    res.json({
      user: { id: data.user.id, email: data.user.email },
      session: data.session,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (header && header.startsWith("Bearer ")) {
      await supabase.auth.signOut();
    }
    res.json({ message: "Logged out." });
  } catch (err) {
    next(err);
  }
});

export default router;
