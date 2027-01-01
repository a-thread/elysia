import { Recipe } from "@recipes/models/Recipe";
import { supabase } from "@shared/services/SupabaseWithAbort";
import axios from "axios";

const API = import.meta.env.VITE_RECIPE_SCRAPER_API || "";

/** The scraper verifies the signed-in user's Supabase token. */
async function authConfig() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return { headers: token ? { Authorization: `Bearer ${token}` } : {} };
}

export function scraperErrorMessage(error: unknown, fallback: string): string {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  if (status === 401) {
    return "Your sign-in couldn't be verified. Reload the page or sign in again, then retry.";
  }
  if (status === 429) {
    return "Too many imports in a short time. Wait a minute and try again.";
  }
  return fallback;
}

export async function getRecipeFromScraper(url: string): Promise<Recipe> {
  const res = await axios.get(
    `${API}?url=${encodeURIComponent(url)}`,
    await authConfig(),
  );
  return res.data;
}

export async function importRecipeFromImages(images: File[]): Promise<Recipe> {
  const formData = new FormData();
  images.forEach((image) => formData.append("images", image));
  const res = await axios.post(
    `${API}/import/images`,
    formData,
    await authConfig(),
  );
  return res.data;
}

export async function importRecipesFromPdf(file: File): Promise<Recipe[]> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await axios.post(
    `${API}/import/pdf/bulk`,
    formData,
    await authConfig(),
  );
  return res.data;
}
