import { RequestHandler } from "express";
import { supabaseAdmin } from "../lib/supabase";

export const handleListCategoriesAge: RequestHandler = async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from("categories_age")
    .select("code, slug, nom_ar")
    .order("code", { ascending: true });

  if (error) {
    console.error("Categories age listing error:", error);
    res.status(500).json({ error: "تعذر تحميل الفئات العمرية." });
    return;
  }

  res.json({ categories: data ?? [] });
};
