// Formule le texte du pied de page des documents générés (rapports + fiches),
// avec le nom/statut libre saisi par le rapporteur et l'horodatage de la
// génération du PDF.
export function buildFooterText(authorName: string): string {
  const now = new Date();
  const date = now.toLocaleDateString("ar-MA", { day: "2-digit", month: "2-digit", year: "numeric" });
  const time = now.toLocaleTimeString("ar-MA", { hour: "2-digit", minute: "2-digit" });
  const by = authorName.trim();

  return by
    ? `تم إنشاء هذا المستند بواسطة ${by} عبر نظام إدارة التقارير بتاريخ ${date} الساعة ${time}`
    : `تم إنشاء هذا المستند بواسطة نظام إدارة التقارير بتاريخ ${date} الساعة ${time}`;
}
