// Impression -> PDF via le moteur natif du navigateur (window.print() dans un
// iframe caché -> boîte de dialogue "Enregistrer en PDF").
//
// Choix délibéré : contrairement à html2canvas + jsPDF (texte rasterisé en
// image, non sélectionnable), c'est le moteur de rendu du navigateur qui
// s'occupe du texte — y compris le shaping arabe, nativement. Le texte du
// PDF produit reste réellement sélectionnable et copiable.
//
// Contrepartie assumée : window.print() ouvre une boîte de dialogue système
// que l'utilisateur doit valider lui-même ("Enregistrer en PDF"). Aucun Blob
// n'est récupérable programmatiquement — l'upload vers Supabase redevient un
// import manuel du fichier PDF une fois enregistré par l'utilisateur.

export type Align = "right" | "center" | "left";

export interface KeyValueRow {
  label: string;
  value: string;
}

export type PrintBlock =
  | { kind: "title"; text: string; level: 1 | 2; align: Align }
  | { kind: "text"; text: string; align: Align }
  | { kind: "keyvalue"; rows: KeyValueRow[] }
  | { kind: "table"; title?: string; columns: string[]; rows: string[][] };

export type PageContent = PrintBlock[];

export interface PrintDocument {
  name: string;
  pages: PageContent[];
  footerText: string;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

const SHM_LOGO_PATH = "/assets/logos/shm-safi.png";

function headerHtml(baseUrl: string, categoryLogoSrc: string | null, categoryLabel: string | null): string {
  const categoryLogo = categoryLogoSrc
    ? `<img src="${categoryLogoSrc.startsWith("data:") || /^https?:/.test(categoryLogoSrc) ? categoryLogoSrc : baseUrl + categoryLogoSrc}" alt="${escapeHtml(categoryLabel || "")}">`
    : "";
  return `
    <div class="bar"></div>
    <header class="head">
      ${categoryLogo ? `<div class="logo-cell">${categoryLogo}</div>` : "<div class=\"logo-cell\"></div>"}
      <div class="txt">
        <p class="t0">بسم الله الرحمن الرحيم</p>
        <p class="t1">الكشفية الحسنية المغربية</p>
        <p class="t2">فرع آسفي &nbsp;•&nbsp; مجموعة الأمل &nbsp;•&nbsp; فوج عمر الفاروق</p>
      </div>
      <div class="logo-cell"><img src="${baseUrl}${SHM_LOGO_PATH}" alt="SHM Safi"></div>
    </header>
    <div class="bar"></div>`;
}

function footerHtml(footerText: string, pageNo: number, pageCount: number): string {
  return `<footer class="foot">
    <span>${escapeHtml(footerText)}</span>
    <span>${pageNo} / ${pageCount}</span>
  </footer>`;
}

function renderBlock(b: PrintBlock): string {
  switch (b.kind) {
    case "title": {
      const tag = b.level === 1 ? "h2" : "h3";
      return `<${tag} class="doc-title" style="text-align:${b.align}">${escapeHtml(b.text)}</${tag}>`;
    }
    case "text":
      return `<p class="doc-text" style="text-align:${b.align}">${escapeHtml(b.text)}</p>`;
    case "keyvalue":
      return `<div class="tbl"><table class="kv"><tbody>${b.rows
        .map((r) => `<tr><th>${escapeHtml(r.label)}</th><td>${escapeHtml(r.value)}</td></tr>`)
        .join("")}</tbody></table></div>`;
    case "table":
      return `${b.title ? `<h3 class="tbl-title">${escapeHtml(b.title)}</h3>` : ""}<div class="tbl"><table class="grid"><thead><tr>${b.columns
        .map((c) => `<th>${escapeHtml(c)}</th>`)
        .join("")}</tr></thead><tbody>${b.rows
        .map((row) => `<tr>${row.map((v) => `<td>${escapeHtml(v)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>`;
  }
}

const SHEET_CSS = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #fff; }
body { font-family: Tahoma, "Segoe UI", sans-serif; color: #0f172a; }

.sheet {
  width: 210mm;
  min-height: 297mm;
  padding: 16mm 20mm 14mm;
  page-break-after: always;
  display: flex;
  flex-direction: column;
}
.sheet:last-child { page-break-after: auto; }

.bar { height: 1.1mm; background: #8B0000; }
.head { display: flex; align-items: center; justify-content: center; gap: 6mm; margin: 5mm 0; }
.logo-cell { width: 20mm; height: 20mm; display: flex; align-items: center; justify-content: center; }
.logo-cell img { width: 20mm; height: 20mm; object-fit: contain; }
.head .txt { flex: 1; text-align: center; line-height: 7.5mm; min-width: 0; }
.head .t0 { font-size: 4.2mm; font-weight: 700; }
.head .t1 { font-size: 5mm; font-weight: 900; }
.head .t2 { font-size: 3.8mm; color: #334155; }

.body { flex: 1; }

.doc-title { text-align: center; font-weight: 900; line-height: 8mm; margin-top: 5mm; }
h2.doc-title { font-size: 6mm; }
h3.doc-title { font-size: 4.3mm; color: #5f4a2b; margin-top: 4.5mm; text-align: right; }
.tbl-title { font-size: 4.3mm; font-weight: 900; color: #5f4a2b; margin-top: 4.5mm; }
.doc-text { font-size: 3.6mm; line-height: 6.5mm; color: #334155; white-space: pre-wrap; margin-top: 2mm; }

.tbl { margin-top: 2mm; border: 0.25mm solid #d8c9a9; overflow: hidden; }
table { width: 100%; border-collapse: collapse; text-align: right; }
tr { border-bottom: 0.2mm solid #d8c9a9; }
tr:last-child { border-bottom: 0; }
th, td { padding: 2.6mm 3.5mm; vertical-align: middle; font-size: 3.6mm; }
.kv th { width: 42mm; white-space: nowrap; background: #f5e6c8; font-weight: 900; color: #5f4a2b; text-align: right; }
.kv td { text-align: center; color: #334155; white-space: pre-wrap; overflow-wrap: anywhere; }
table.grid thead th { background: #f5e6c8; font-weight: 900; color: #5f4a2b; text-align: center; }
table.grid td { text-align: center; color: #334155; }

.foot {
  margin-top: 6mm;
  border-top: 0.25mm solid #e2e8f0;
  padding-top: 3mm;
  display: flex;
  justify-content: space-between;
  gap: 4mm;
  font-size: 2.8mm;
  font-weight: 700;
  color: #94a3b8;
}

@media print {
  body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}
`;

export interface RenderOptions {
  categoryLogoSrc?: string | null;
  categoryLabel?: string | null;
}

export function buildPrintHtml(doc: PrintDocument, options: RenderOptions = {}): string {
  const baseUrl = window.location.origin;
  const n = doc.pages.length;
  const sheets = doc.pages
    .map(
      (page, i) => `<section class="sheet">
        ${headerHtml(baseUrl, options.categoryLogoSrc ?? null, options.categoryLabel ?? null)}
        <div class="body">${page.map(renderBlock).join("")}</div>
        ${footerHtml(doc.footerText, i + 1, n)}
      </section>`,
    )
    .join("");

  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
    <title>${escapeHtml(doc.name.replace(/[<>&]/g, ""))}</title>
    <style>${SHEET_CSS}</style>
  </head><body>${sheets}</body></html>`;
}

let printFrame: HTMLIFrameElement | null = null;

export function printDocument(doc: PrintDocument, options: RenderOptions = {}): void {
  if (printFrame) printFrame.remove();
  const frame = document.createElement("iframe");
  frame.style.position = "fixed";
  frame.style.right = "-10000px";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  document.body.appendChild(frame);
  printFrame = frame;

  const win = frame.contentWindow;
  if (!win) return;
  const docu = win.document;
  docu.open();
  docu.write(buildPrintHtml(doc, options));
  docu.close();

  frame.onload = () => {
    win.focus();
    win.print();
    setTimeout(() => {
      frame.remove();
      if (printFrame === frame) printFrame = null;
    }, 1000);
  };
}
