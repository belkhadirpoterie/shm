import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Check, CheckCircle2, Copy, FileDown, Home, Share2 } from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { downloadPdf, sharePdf } from "@/lib/pdfFile";

interface SavedDocumentState {
  title?: string;
  pdfUrl?: string;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export default function SavedDocument() {
  const location = useLocation();
  const navigate = useNavigate();
  const { title = "", pdfUrl = "" } = (location.state ?? {}) as SavedDocumentState;
  const [busy, setBusy] = useState<"" | "share" | "download">("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!pdfUrl) return <Navigate to="/documents" replace />;

  const fetchPdf = async (): Promise<Blob> => {
    const response = await fetch(pdfUrl);
    if (!response.ok) throw new Error(`تعذر تحميل ملف PDF (${response.status}).`);
    return response.blob();
  };

  const run = async (kind: "share" | "download", action: (blob: Blob) => Promise<string | void>) => {
    setBusy(kind);
    setNotice(null);
    setError(null);
    try {
      const message = await action(await fetchPdf());
      if (message) setNotice(message);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy("");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pdfUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Presse-papiers indisponible : le lien reste sélectionnable dans le champ.
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="rounded-3xl border border-emerald-100 bg-emerald-50 p-6 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-200">
                <CheckCircle2 size={30} />
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-700">تم حفظ الوثيقة بنجاح</p>
                <h1 className="text-2xl font-black text-slate-900">{title}</h1>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() => run("share", (blob) => sharePdf(blob, title).then(() => undefined))}
                disabled={busy !== ""}
                className="gap-2 rounded-xl px-5 py-6 font-black"
              >
                <Share2 size={18} />
                {busy === "share" ? "جاري التحضير..." : "مشاركة"}
              </Button>
              <Button
                onClick={() => run("download", downloadPdf)}
                disabled={busy !== ""}
                variant="outline"
                className="gap-2 rounded-xl px-5 py-6 font-black"
              >
                <FileDown size={18} />
                {busy === "download" ? "جاري التحضير..." : "تحميل PDF"}
              </Button>
            </div>
          </div>

          {notice && <p className="mt-4 text-sm font-bold text-emerald-700">{notice}</p>}
          {error && <p className="mt-4 text-sm font-bold text-red-600">{error}</p>}

          <div className="mt-5 rounded-2xl border border-emerald-100 bg-white p-4">
            <p className="mb-2 text-sm font-black text-emerald-700">رابط الملف:</p>
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 p-3">
              <input
                type="text"
                readOnly
                value={pdfUrl}
                onFocus={(event) => event.currentTarget.select()}
                dir="ltr"
                className="flex-1 bg-transparent text-xs font-mono text-slate-700 outline-none"
              />
              <button
                onClick={copyLink}
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-black text-white hover:bg-emerald-700"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "تم النسخ" : "نسخ"}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row">
          <button onClick={() => navigate("/dashboard")} className="flex items-center justify-center gap-2 font-black text-slate-400 transition hover:text-[#5b2a86]"><Home size={17} /> العودة إلى لوحة القيادة</button>
          <button onClick={() => navigate("/documents/new")} className="flex items-center justify-center gap-2 font-black text-[#5b2a86] transition hover:text-[#8b1e3f]"><ArrowRight size={17} /> إنشاء وثيقة أخرى</button>
        </div>
      </div>
    </Layout>
  );
}
