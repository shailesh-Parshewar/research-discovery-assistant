import { fetchJson, normalizeDoi, readEnv } from "./http";

interface UnpaywallResponse {
  doi?: string;
  is_oa?: boolean;
  best_oa_location?: {
    url?: string | null;
    url_for_pdf?: string | null;
  } | null;
}

export interface UnpaywallResult {
  doi: string;
  isOpenAccess: boolean;
  oaUrl: string | null;
  pdfUrl: string | null;
}

/**
 * Resolves a DOI to a legal open-access copy via Unpaywall.
 */
export async function lookupUnpaywallByDoi(
  rawDoi: string
): Promise<UnpaywallResult | null> {
  const doi = normalizeDoi(rawDoi);
  const email = readEnv("UNPAYWALL_EMAIL");
  if (!doi || !email) {
    return null;
  }

  const url = new URL(
    `https://api.unpaywall.org/v2/${encodeURIComponent(doi)}`
  );
  url.searchParams.set("email", email);

  const data = await fetchJson<UnpaywallResponse>(url.toString());
  return {
    doi,
    isOpenAccess: Boolean(data.is_oa),
    oaUrl: data.best_oa_location?.url ?? null,
    pdfUrl: data.best_oa_location?.url_for_pdf ?? null,
  };
}
