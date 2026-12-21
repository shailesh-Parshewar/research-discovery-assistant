import {
  errorResult,
  fetchJson,
  okResult,
  parseYear,
  readEnv,
} from "../http";
import type {
  DatabaseSearchResult,
  NormalizedPaper,
  PaperSearchParams,
} from "../types";

interface HuggingFacePaperItem {
  paper?: {
    id?: string;
    title?: string;
    summary?: string;
    publishedAt?: string;
    authors?: Array<{ name?: string }>;
  };
  id?: string;
  title?: string;
  summary?: string;
  publishedAt?: string;
  authors?: Array<{ name?: string }>;
}

export async function searchHuggingFacePapers(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const url = new URL("https://huggingface.co/api/papers/search");
    url.searchParams.set("q", params.query);
    url.searchParams.set("limit", String(Math.min(params.limit, 50)));

    const headers: Record<string, string> = {};
    const token = readEnv("HUGGINGFACE_API_TOKEN");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const data = await fetchJson<HuggingFacePaperItem[]>(url.toString(), {
      headers,
    });

    const papers: NormalizedPaper[] = [];
    for (const item of Array.isArray(data) ? data : []) {
      const p = item.paper ?? item;
      if (!p.title || !p.id) continue;

      const year = parseYear(p.publishedAt);
      if (params.fromYear && year && year < params.fromYear) continue;
      if (params.toYear && year && year > params.toYear) continue;

      papers.push({
        source: "huggingface",
        externalId: p.id,
        doi: null,
        title: p.title,
        abstract: p.summary ?? null,
        authors: (p.authors ?? [])
          .map((a) => a.name?.trim())
          .filter((name): name is string => Boolean(name)),
        publicationYear: year,
        venue: "Hugging Face Papers / arXiv",
        url: `https://huggingface.co/papers/${p.id}`,
        pdfUrl: `https://arxiv.org/pdf/${p.id}`,
        citationCount: null,
        openAccess: true,
      });
    }

    return okResult("huggingface", papers);
  } catch (error) {
    return errorResult("huggingface", error);
  }
}
