import { API_BASE, getAuthHeaders } from "@/lib/auth";

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
  });
  if (response.status === 204) return undefined as T;

  const body = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok) throw new Error(body?.error || `Erreur serveur (${response.status}).`);
  return body as T;
}
