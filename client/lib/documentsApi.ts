import { request } from "@/lib/api";
import type { DocumentContent, TemplateId } from "@/lib/documentRenderer";
import { supabase } from "@/lib/supabase";

export interface SavedDocument {
  id: string;
  template_type: TemplateId;
  name: string;
  content: DocumentContent;
  category_code: string | null;
  url: string | null;
  created_at: string;
}

export async function listDocuments(): Promise<SavedDocument[]> {
  const body = await request<{ documents: SavedDocument[] }>("/api/documents");
  return body.documents;
}

export async function createDocument(
  document: Pick<SavedDocument, "template_type" | "name" | "content" | "category_code"> & { pdf: Blob },
): Promise<void> {
  const fileName = `${crypto.randomUUID()}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from("generated-documents")
    .upload(fileName, document.pdf, { contentType: "application/pdf", upsert: false });
  if (uploadError) throw uploadError;

  const { data: urlData } = supabase.storage.from("generated-documents").getPublicUrl(fileName);

  await request("/api/documents", {
    method: "POST",
    body: JSON.stringify({
      template_type: document.template_type,
      name: document.name,
      content: document.content,
      category_code: document.category_code,
      url: urlData.publicUrl,
    }),
  });
}

export async function updateDocumentCategory(id: string, categoryCode: string): Promise<SavedDocument> {
  const body = await request<{ document: SavedDocument }>(`/api/documents/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ category_code: categoryCode }),
  });
  return body.document;
}

export async function deleteDocument(id: string): Promise<void> {
  await request(`/api/documents/${encodeURIComponent(id)}`, { method: "DELETE" });
}
