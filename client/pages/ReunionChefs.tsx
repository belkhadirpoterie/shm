import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { createReunionChefs } from "@/lib/reunionChefsApi";
import { buildChefMeetingDocument } from "@/lib/documentBuilders";
import { renderPdf } from "@/lib/documentRenderer";
import { resolveDocumentHeader } from "@/lib/documentCategories";

interface ReunionForm {
  dateReunion: string;
  lieu: string;
  ordreDuJour: string;
  decisions: string;
}

type FormErrors = Partial<Record<keyof ReunionForm, string>>;

const EMPTY_FORM: ReunionForm = { dateReunion: "", lieu: "", ordreDuJour: "", decisions: "" };
const REQUIRED_MESSAGE = "هذا الحقل مطلوب.";
const inputClass = "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 font-medium outline-none transition focus:border-primary focus:bg-white";
const labelClass = "block text-sm font-bold text-gray-600";

const validate = (form: ReunionForm): FormErrors => {
  const errors: FormErrors = {};
  if (!form.dateReunion) errors.dateReunion = REQUIRED_MESSAGE;
  if (!form.lieu.trim()) errors.lieu = REQUIRED_MESSAGE;
  if (!form.ordreDuJour.trim()) errors.ordreDuJour = REQUIRED_MESSAGE;
  return errors;
};

function FieldError({ message }: { message?: string }) {
  return message ? <span className="block text-xs font-bold text-red-600">{message}</span> : null;
}

export default function ReunionChefs() {
  const navigate = useNavigate();
  const [form, setForm] = useState<ReunionForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const setField = <K extends keyof ReunionForm>(key: K, value: ReunionForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setNotice(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const header = await resolveDocumentHeader(null);
      const documentData = buildChefMeetingDocument({
        header,
        dateReunion: form.dateReunion,
        lieu: form.lieu.trim(),
        ordreDuJour: form.ordreDuJour.trim(),
        decisions: form.decisions,
      });
      const pdf = await renderPdf(documentData);
      const saved = await createReunionChefs({
        date_reunion: form.dateReunion,
        lieu: form.lieu.trim(),
        ordre_du_jour: form.ordreDuJour.trim(),
        decisions: form.decisions.trim(),
        pdf,
      });
      navigate("/documents/saved", { state: { title: documentData.name, pdfUrl: saved.pdf_url } });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black shm-text-gradient md:text-4xl">تقرير اجتماع المسؤولين</h1>
            <p className="mt-3 text-sm font-medium text-gray-500">تسجيل جدول أعمال اجتماع المسؤولين وقراراته</p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-50"
          >
            لوحة القيادة
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <section className="shm-card grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className={labelClass}>تاريخ الاجتماع *</span>
              <input type="date" value={form.dateReunion} onChange={(event) => setField("dateReunion", event.target.value)} className={inputClass} />
              <FieldError message={errors.dateReunion} />
            </label>

            <label className="block space-y-2">
              <span className={labelClass}>المكان *</span>
              <input value={form.lieu} onChange={(event) => setField("lieu", event.target.value)} className={inputClass} />
              <FieldError message={errors.lieu} />
            </label>
          </section>

          <section className="shm-card space-y-4">
            <label className="block space-y-2">
              <span className={labelClass}>جدول الأعمال *</span>
              <textarea rows={5} value={form.ordreDuJour} onChange={(event) => setField("ordreDuJour", event.target.value)} className={`${inputClass} resize-y`} />
              <FieldError message={errors.ordreDuJour} />
            </label>

            <label className="block space-y-2">
              <span className={labelClass}>القرارات (اختياري)</span>
              <textarea rows={5} value={form.decisions} onChange={(event) => setField("decisions", event.target.value)} className={`${inputClass} resize-y`} />
            </label>
          </section>

          <button type="submit" disabled={submitting} className="w-full rounded-2xl shm-gradient px-6 py-4 font-black text-white shadow-lg shadow-primary/20 disabled:opacity-60 sm:w-auto">
            {submitting ? "جاري الحفظ..." : "حفظ التقرير"}
          </button>
          {notice && <p className="text-sm font-bold text-red-600">{notice}</p>}
        </form>
      </div>
    </Layout>
  );
}
