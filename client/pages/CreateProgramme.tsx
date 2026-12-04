import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { listCategoriesAge, type CategoryAge } from "@/lib/categoriesAgeApi";
import { createProgramme } from "@/lib/programmesApi";
import { buildProgrammeDocument } from "@/lib/documentBuilders";
import { renderPdf } from "@/lib/documentRenderer";
import { getDocumentCategory, resolveDocumentHeader } from "@/lib/documentCategories";

interface ProgrammeForm {
  categoryCode: string;
  nomActivite: string;
  majal: string;
  but: string;
  dateActivite: string;
  heureActivite: string;
  nbSeances: string;
}

interface LabelField {
  id: string;
  value: string;
}

type FormErrors = Partial<Record<keyof ProgrammeForm, string>>;

const EMPTY_FORM: ProgrammeForm = {
  categoryCode: "",
  nomActivite: "",
  majal: "",
  but: "",
  dateActivite: "",
  heureActivite: "",
  nbSeances: "1",
};

const REQUIRED_MESSAGE = "هذا الحقل مطلوب.";
const inputClass = "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 font-medium outline-none transition focus:border-primary focus:bg-white";
const labelClass = "block text-sm font-bold text-gray-600";

const validate = (form: ProgrammeForm): FormErrors => {
  const errors: FormErrors = {};
  if (!form.categoryCode) errors.categoryCode = REQUIRED_MESSAGE;
  if (!form.nomActivite.trim()) errors.nomActivite = REQUIRED_MESSAGE;
  if (!form.majal.trim()) errors.majal = REQUIRED_MESSAGE;
  if (!form.but.trim()) errors.but = REQUIRED_MESSAGE;
  if (!form.dateActivite) errors.dateActivite = REQUIRED_MESSAGE;
  if (!form.heureActivite) errors.heureActivite = REQUIRED_MESSAGE;
  if (!/^[1-9]\d*$/.test(form.nbSeances)) errors.nbSeances = "عدد الحصص يجب أن يكون عددًا صحيحًا أكبر من 0.";
  return errors;
};

function FieldError({ message }: { message?: string }) {
  return message ? <span className="block text-xs font-bold text-red-600">{message}</span> : null;
}

export default function CreateProgramme() {
  const navigate = useNavigate();
  const [form, setForm] = useState<ProgrammeForm>(EMPTY_FORM);
  const [labels, setLabels] = useState<LabelField[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [categories, setCategories] = useState<CategoryAge[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    listCategoriesAge()
      .then(setCategories)
      .catch((error) => setCategoriesError(error instanceof Error ? error.message : String(error)))
      .finally(() => setLoadingCategories(false));
  }, []);

  const setField = <K extends keyof ProgrammeForm>(key: K, value: ProgrammeForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const addLabel = () => setLabels((current) => [...current, { id: crypto.randomUUID(), value: "" }]);
  const updateLabel = (id: string, value: string) =>
    setLabels((current) => current.map((label) => (label.id === id ? { ...label, value } : label)));
  const removeLabel = (id: string) => setLabels((current) => current.filter((label) => label.id !== id));

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setNotice(null);
    if (Object.keys(nextErrors).length > 0) return;

    const category = categories.find((item) => String(item.code) === form.categoryCode);
    if (!category) {
      setNotice("الفئة العمرية غير متوفرة. أعد تحميل الصفحة.");
      return;
    }

    const nomActivite = form.nomActivite.trim();
    const labelValues = labels.map((label) => label.value.trim()).filter(Boolean);
    setSubmitting(true);
    try {
      const header = await resolveDocumentHeader(getDocumentCategory(category.slug));
      const pdf = await renderPdf(
        buildProgrammeDocument({
          header,
          nomActivite,
          majal: form.majal.trim(),
          but: form.but.trim(),
          dateActivite: form.dateActivite,
          heureActivite: form.heureActivite,
          nbSeances: Number(form.nbSeances),
          labels: labelValues,
        }),
      );
      const saved = await createProgramme({
        categorie_age_code: category.code,
        nom_activite: nomActivite,
        majal: form.majal.trim(),
        but: form.but.trim(),
        date_activite: form.dateActivite,
        heure_activite: form.heureActivite,
        nb_seances: Number(form.nbSeances),
        labels: labelValues,
        pdf,
      });
      navigate("/documents/saved", { state: { title: nomActivite, pdfUrl: saved.pdf_url } });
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
            <h1 className="text-3xl font-black shm-text-gradient md:text-4xl">إنشاء برنامج</h1>
            <p className="mt-3 text-sm font-medium text-gray-500">إنشاء برنامج نشاط لإحدى الفئات العمرية</p>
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
          <section className="shm-card space-y-4">
            <label className="block space-y-2">
              <span className={labelClass}>الفئة العمرية *</span>
              <select
                value={form.categoryCode}
                disabled={loadingCategories || categories.length === 0}
                onChange={(event) => setField("categoryCode", event.target.value)}
                className={inputClass}
              >
                <option value="">{loadingCategories ? "جاري التحميل..." : "اختر الفئة"}</option>
                {categories.map((category) => (
                  <option key={category.code} value={String(category.code)}>{category.nom_ar}</option>
                ))}
              </select>
              <FieldError message={categoriesError ?? errors.categoryCode} />
            </label>

            <label className="block space-y-2">
              <span className={labelClass}>اسم النشاط *</span>
              <input value={form.nomActivite} onChange={(event) => setField("nomActivite", event.target.value)} className={inputClass} />
              <FieldError message={errors.nomActivite} />
            </label>

            <label className="block space-y-2">
              <span className={labelClass}>المجال *</span>
              <input value={form.majal} onChange={(event) => setField("majal", event.target.value)} className={inputClass} />
              <FieldError message={errors.majal} />
            </label>

            <label className="block space-y-2">
              <span className={labelClass}>الهدف *</span>
              <textarea rows={3} value={form.but} onChange={(event) => setField("but", event.target.value)} className={`${inputClass} resize-y`} />
              <FieldError message={errors.but} />
            </label>
          </section>

          <section className="shm-card grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className={labelClass}>تاريخ النشاط *</span>
              <input type="date" value={form.dateActivite} onChange={(event) => setField("dateActivite", event.target.value)} className={inputClass} />
              <FieldError message={errors.dateActivite} />
            </label>

            <label className="block space-y-2">
              <span className={labelClass}>وقت النشاط *</span>
              <input type="time" value={form.heureActivite} onChange={(event) => setField("heureActivite", event.target.value)} className={inputClass} />
              <FieldError message={errors.heureActivite} />
            </label>

            <label className="block space-y-2">
              <span className={labelClass}>عدد الحصص *</span>
              <input inputMode="numeric" value={form.nbSeances} onChange={(event) => setField("nbSeances", event.target.value)} className={inputClass} />
              <FieldError message={errors.nbSeances} />
            </label>
          </section>

          <section className="shm-card space-y-4">
            <h2 className="text-lg font-black text-gray-800">الوسوم</h2>
            {labels.map((label, index) => (
              <div key={label.id} className="grid gap-3 sm:grid-cols-[auto_1fr_auto]">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-gray-100 font-black text-gray-600">{index + 1}</span>
                <input
                  value={label.value}
                  placeholder="نص الوسم"
                  onChange={(event) => updateLabel(label.id, event.target.value)}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => removeLabel(label.id)}
                  className="rounded-xl border border-gray-200 px-3 font-bold text-gray-500"
                >
                  حذف
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addLabel}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold text-gray-600"
            >
              + إضافة وسم
            </button>
          </section>

          <button type="submit" disabled={submitting} className="w-full rounded-2xl shm-gradient px-6 py-4 font-black text-white shadow-lg shadow-primary/20 disabled:opacity-60 sm:w-auto">
            {submitting ? "جاري الحفظ..." : "حفظ البرنامج"}
          </button>
          {notice && <p className="text-sm font-bold text-red-600">{notice}</p>}
        </form>
      </div>
    </Layout>
  );
}
