import type { PrintBlock, PrintDocument } from "@/lib/documentRenderer";
import type { DocumentHeaderData } from "@/lib/documentCategories";

const orDash = (value: string) => value.trim() || "—";

interface ProgrammeContent {
  header: DocumentHeaderData;
  nomActivite: string;
  majal: string;
  but: string;
  dateActivite: string;
  heureActivite: string;
  nbSeances: number;
  labels: string[];
}

export function buildProgrammeDocument(content: ProgrammeContent): PrintDocument {
  const blocks: PrintBlock[] = [
    { kind: "header", ...content.header },
    { kind: "heading", text: "برنامج نشاط", level: 1 },
    {
      kind: "keyvalue",
      rows: [
        ["اسم النشاط", orDash(content.nomActivite)],
        ["المجال", orDash(content.majal)],
        ["الهدف", orDash(content.but)],
        ["التاريخ", orDash(content.dateActivite)],
        ["الوقت", orDash(content.heureActivite)],
        ["عدد الحصص", String(content.nbSeances)],
      ],
    },
  ];

  if (content.labels.length > 0) {
    blocks.push({ kind: "heading", text: "الوسوم", level: 2 });
    blocks.push({
      kind: "table",
      columns: ["الترتيب", "الوسم"],
      rows: content.labels.map((label, index) => [String(index + 1), label]),
    });
  }

  return { name: `برنامج — ${orDash(content.nomActivite)}`, pages: [blocks] };
}

interface ChefMeetingContent {
  header: DocumentHeaderData;
  dateReunion: string;
  lieu: string;
  ordreDuJour: string;
  decisions: string;
}

export function buildChefMeetingDocument(content: ChefMeetingContent): PrintDocument {
  const blocks: PrintBlock[] = [
    { kind: "header", ...content.header },
    { kind: "heading", text: "تقرير اجتماع المسؤولين", level: 1 },
    {
      kind: "keyvalue",
      rows: [
        ["تاريخ الاجتماع", orDash(content.dateReunion)],
        ["المكان", orDash(content.lieu)],
      ],
    },
    { kind: "heading", text: "جدول الأعمال", level: 2 },
    { kind: "text", text: orDash(content.ordreDuJour) },
  ];

  if (content.decisions.trim()) {
    blocks.push({ kind: "heading", text: "القرارات", level: 2 });
    blocks.push({ kind: "text", text: content.decisions.trim() });
  }

  return { name: `تقرير اجتماع المسؤولين — ${orDash(content.dateReunion)}`, pages: [blocks] };
}
