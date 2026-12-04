import { request } from "@/lib/api";
import { blobToBase64 } from "@/lib/pdfFile";

export interface ReunionChefsInput {
  date_reunion: string;
  lieu: string;
  ordre_du_jour: string;
  decisions: string;
  pdf: Blob;
}

export interface SavedReunionChefs {
  id: string;
  pdf_url: string;
}

export async function createReunionChefs(input: ReunionChefsInput): Promise<SavedReunionChefs> {
  const { pdf, ...fields } = input;
  const body = await request<{ report: SavedReunionChefs }>("/api/reunions-chefs", {
    method: "POST",
    body: JSON.stringify({ ...fields, pdf: await blobToBase64(pdf) }),
  });
  return body.report;
}
