import { supabaseAdmin } from "./supabase";

export const CATEGORY_BUCKETS: Record<number, string> = {
  1: "baraim-ashbal-zahrat",
  2: "kachchaf-murchidat",
  3: "mutaqaddim-raidat",
  4: "jawwala-dalilat",
};

export const CHEF_MEETING_BUCKET = "generated-documents";

export const FOLDERS = {
  programme: "barnamaj",
  reunionChefs: "reunion-chefs",
} as const;

export const isPdfBuffer = (buffer: Buffer) => buffer.subarray(0, 5).toString("latin1") === "%PDF-";

export async function uploadDocumentPdf(bucket: string, folder: string, id: string, pdf: Buffer): Promise<string> {
  const path = `${folder}/${id}.pdf`;
  const storage = supabaseAdmin.storage.from(bucket);
  const { error } = await storage.upload(path, pdf, { contentType: "application/pdf", upsert: false });
  if (error) throw error;
  return storage.getPublicUrl(path).data.publicUrl;
}

export async function removeDocumentPdf(bucket: string, folder: string, id: string): Promise<void> {
  const { error } = await supabaseAdmin.storage.from(bucket).remove([`${folder}/${id}.pdf`]);
  if (error) console.error("Document PDF cleanup error:", error);
}
