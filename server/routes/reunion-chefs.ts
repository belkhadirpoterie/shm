import { RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "../lib/supabase";
import { CHEF_MEETING_BUCKET, FOLDERS, isPdfBuffer, removeDocumentPdf, uploadDocumentPdf } from "../lib/documentStorage";
import { getAuthorName } from "./auth";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SHORT_TEXT = 200;
const MAX_LONG_TEXT = 4000;

const readText = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : null;
};

export const handleCreateReunionChefs: RequestHandler = async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const dateReunion = typeof body.date_reunion === "string" && DATE_PATTERN.test(body.date_reunion) ? body.date_reunion : null;
  const lieu = readText(body.lieu, MAX_SHORT_TEXT);
  const ordreDuJour = readText(body.ordre_du_jour, MAX_LONG_TEXT);
  const rawDecisions = body.decisions ?? "";
  const hasDecisions = rawDecisions !== "";
  const decisions = hasDecisions ? readText(rawDecisions, MAX_LONG_TEXT) : null;
  const pdf = typeof body.pdf === "string" ? Buffer.from(body.pdf, "base64") : null;

  if (!dateReunion || !lieu || !ordreDuJour || (hasDecisions && decisions === null) || !pdf || !isPdfBuffer(pdf)) {
    res.status(400).json({ error: "بيانات التقرير غير صالحة." });
    return;
  }

  const id = randomUUID();
  let pdfUrl: string;
  try {
    pdfUrl = await uploadDocumentPdf(CHEF_MEETING_BUCKET, FOLDERS.reunionChefs, id, pdf);
  } catch (error) {
    console.error("Chef meeting PDF upload error:", error);
    res.status(500).json({ error: "تعذر حفظ ملف PDF." });
    return;
  }

  const { error } = await supabaseAdmin.from("rapports_reunion_chefs").insert({
    id,
    date_reunion: dateReunion,
    lieu,
    ordre_du_jour: ordreDuJour,
    decisions,
    author_name: getAuthorName(),
    pdf_url: pdfUrl,
  });
  if (error) {
    console.error("Chef meeting insert error:", error);
    await removeDocumentPdf(CHEF_MEETING_BUCKET, FOLDERS.reunionChefs, id);
    res.status(500).json({ error: "تعذر حفظ التقرير." });
    return;
  }

  res.status(201).json({ report: { id, pdf_url: pdfUrl } });
};
