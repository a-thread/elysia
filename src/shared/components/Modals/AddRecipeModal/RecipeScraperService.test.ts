import axios, { AxiosError, AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getRecipeFromScraper,
  importRecipeFromImages,
  importRecipesFromPdf,
  scraperErrorMessage,
} from "./RecipeScraperService";

const getSession = vi.hoisted(() => vi.fn());

vi.mock("@shared/services/SupabaseWithAbort", () => ({
  supabase: { auth: { getSession } },
}));

const file = new File(["x"], "recipe.pdf");
const bearer = { headers: { Authorization: "Bearer token-1" } };

const httpError = (status: number) =>
  new AxiosError("failed", undefined, undefined, undefined, {
    status,
  } as AxiosResponse);

describe("RecipeScraperService", () => {
  beforeEach(() => {
    getSession.mockResolvedValue({
      data: { session: { access_token: "token-1" } },
    });
    vi.spyOn(axios, "get").mockResolvedValue({ data: {} });
    vi.spyOn(axios, "post").mockResolvedValue({ data: [] });
  });

  afterEach(() => vi.restoreAllMocks());

  it("sends the access token when importing a URL", async () => {
    await getRecipeFromScraper("https://example.com/a?b=1");

    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining("?url=https%3A%2F%2Fexample.com%2Fa%3Fb%3D1"),
      bearer,
    );
  });

  it("sends the access token when importing photos", async () => {
    await importRecipeFromImages([file]);

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/import/images"),
      expect.any(FormData),
      bearer,
    );
  });

  it("sends the access token when importing a PDF", async () => {
    await importRecipesFromPdf(file);

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/import/pdf/bulk"),
      expect.any(FormData),
      bearer,
    );
  });

  it("sends no Authorization header without a session", async () => {
    getSession.mockResolvedValue({ data: { session: null } });

    await getRecipeFromScraper("https://example.com");

    expect(axios.get).toHaveBeenCalledWith(expect.any(String), {
      headers: {},
    });
  });

  it("explains 401 and 429, and otherwise uses the fallback", () => {
    expect(scraperErrorMessage(httpError(401), "fallback")).toMatch(/sign in/i);
    expect(scraperErrorMessage(httpError(429), "fallback")).toMatch(/wait/i);
    expect(scraperErrorMessage(httpError(502), "fallback")).toBe("fallback");
    expect(scraperErrorMessage(new Error("offline"), "fallback")).toBe(
      "fallback",
    );
  });
});
