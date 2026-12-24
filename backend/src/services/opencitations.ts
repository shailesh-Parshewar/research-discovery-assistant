import { fetchJson, normalizeDoi, readEnv } from "./http";

export interface OpenCitationRecord {
  citing?: string;
  cited?: string;
  creation?: string;
}

/**
 * Fetches citing papers for a given DOI from OpenCitations.
 */
export async function getOpenCitationsByDoi(
  rawDoi: string
): Promise<OpenCitationRecord[]> {
  const doi = normalizeDoi(rawDoi);
  if (!doi) return [];

  const token = readEnv("OPENCITATIONS_ACCESS_TOKEN");
  const headers: Record<string, string> = {};
  if (token) {
    headers["authorization"] = token;
  }

  return await fetchJson<OpenCitationRecord[]>(
    `https://api.opencitations.net/index/v2/citations/doi:${encodeURIComponent(doi)}`,
    { headers }
  );
}
