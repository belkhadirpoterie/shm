import { request } from "@/lib/api";
import { blobToBase64 } from "@/lib/pdfFile";

export interface ProgrammeInput {
  categorie_age_code: number;
  nom_activite: string;
  majal: string;
  but: string;
  date_activite: string;
  heure_activite: string;
  nb_seances: number;
  labels: string[];
  pdf: Blob;
}

export interface SavedProgramme {
  id: string;
  pdf_url: string;
}

export async function createProgramme(input: ProgrammeInput): Promise<SavedProgramme> {
  const { pdf, ...fields } = input;
  const body = await request<{ programme: SavedProgramme }>("/api/programmes", {
    method: "POST",
    body: JSON.stringify({ ...fields, pdf: await blobToBase64(pdf) }),
  });
  return body.programme;
}
