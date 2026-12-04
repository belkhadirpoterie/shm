import { RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "../lib/supabase";
import { CATEGORY_BUCKETS, FOLDERS, isPdfBuffer, removeDocumentPdf, uploadDocumentPdf } from "../lib/documentStorage";
import { getAuthorName } from "./auth";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;
const MAX_SHORT_TEXT = 200;
const MAX_LONG_TEXT = 2000;
const MAX_LABELS = 50;

const readText = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : null;
};

export const handleCreateProgramme: RequestHandler = async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const categoryCode = body.categorie_age_code;
  const bucket = typeof categoryCode === "number" ? CATEGORY_BUCKETS[categoryCode] : undefined;
  const nomActivite = readText(body.nom_activite, MAX_SHORT_TEXT);
  const majal = readText(body.majal, MAX_SHORT_TEXT);
  const but = readText(body.but, MAX_LONG_TEXT);
  const dateActivite = typeof body.date_activite === "string" && DATE_PATTERN.test(body.date_activite) ? body.date_activite : null;
  const heureActivite = typeof body.heure_activite === "string" && TIME_PATTERN.test(body.heure_activite) ? body.heure_activite : null;
  const nbSeances = typeof body.nb_seances === "number" && Number.isInteger(body.nb_seances) && body.nb_seances > 0 ? body.nb_seances : null;
  const labels = Array.isArray(body.labels) ? body.labels.map((label) => readText(label, MAX_SHORT_TEXT)) : null;
  const pdf = typeof body.pdf === "string" ? Buffer.from(body.pdf, "base64") : null;

  if (
    !bucket ||
    !nomActivite ||
    !majal ||
    !but ||
    !dateActivite ||
    !heureActivite ||
    !nbSeances ||
    !labels ||
    labels.length > MAX_LABELS ||
    labels.some((label) => label === null) ||
    !pdf ||
    !isPdfBuffer(pdf)
  ) {
    res.status(400).json({ error: "بيانات البرنامج غير صالحة." });
    return;
  }

  const validLabels = labels as string[];
  const id = randomUUID();
  let pdfUrl: string;
  try {
    pdfUrl = await uploadDocumentPdf(bucket, FOLDERS.programme, id, pdf);
  } catch (error) {
    console.error("Programme PDF upload error:", error);
    res.status(500).json({ error: "تعذر حفظ ملف PDF." });
    return;
  }

  const { error: insertError } = await supabaseAdmin.from("programmes").insert({
    id,
    categorie_age_code: categoryCode,
    nom_activite: nomActivite,
    majal,
    but,
    date_activite: dateActivite,
    heure_activite: heureActivite,
    nb_seances: nbSeances,
    pdf_url: pdfUrl,
    author_name: getAuthorName(),
  });
  if (insertError) {
    console.error("Programme insert error:", insertError);
    await removeDocumentPdf(bucket, FOLDERS.programme, id);
    res.status(500).json({ error: "تعذر حفظ البرنامج." });
    return;
  }

  if (validLabels.length > 0) {
    const { error: labelsError } = await supabaseAdmin.from("programme_labels").insert(
      validLabels.map((label, index) => ({ programme_id: id, label, ordre: index + 1 })),
    );
    if (labelsError) {
      console.error("Programme labels insert error:", labelsError);
      await supabaseAdmin.from("programme_labels").delete().eq("programme_id", id);
      await supabaseAdmin.from("programmes").delete().eq("id", id);
      await removeDocumentPdf(bucket, FOLDERS.programme, id);
      res.status(500).json({ error: "تعذر حفظ وسوم البرنامج." });
      return;
    }
  }

  res.status(201).json({ programme: { id, pdf_url: pdfUrl } });
};
