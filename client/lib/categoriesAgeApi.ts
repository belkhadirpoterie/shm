import { request } from "@/lib/api";

export interface CategoryAge {
  code: number;
  slug: string;
  nom_ar: string;
}

export async function listCategoriesAge(): Promise<CategoryAge[]> {
  const body = await request<{ categories: CategoryAge[] }>("/api/categories-age");
  return body.categories;
}
