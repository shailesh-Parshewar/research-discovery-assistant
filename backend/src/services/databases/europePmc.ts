import {
  errorResult,
  fetchJson,
  normalizeDoi,
  okResult,
  parseYear,
} from "../http";
import type {
  DatabaseSearchResult,
  NormalizedPaper,
  PaperSearchParams,
} from "../types";

interface EuropePmcResult {
  id?: string;
  source?: string;
  doi?: string;
  title?: string;
  abstractText?: string;
  pubYear?: string;
  journalTitle?: string;
  citedByCount?: number;
  isOpenAccess?: string;
  authorList?: {
    author?: Array<{ fullName?: string }>;
  };
  fullTextUrlList?: {
    fullTextUrl?: Array<{
      url?: string;
      documentStyle?: string;
      availabilityCode?: string;
    }>;
  };
}

interface EuropePmcResponse {
  resultList?: {
    result?: EuropePmcResult[];
  };
}

export async function searchEuropePmc(
  params: PaperSearchParams
): Promise<DatabaseSearchResult> {
  try {
    const queryParts = [params.query];
    if (params.openAccessOnly) queryParts.push("OPEN_ACCESS:y");
    if (params.fromYear || params.toYear) {
      queryParts.push(
        `PUB_YEAR:[${params.fromYear ?? 1900} TO ${params.toYear ?? 2100}]`
      );
    }

    const url = new URL(
      "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
    );
    url.searchParams.set("query", queryParts.join(" AND "));
    url.searchParams.set("pageSize", String(Math.min(params.limit, 50)));
    url.searchParams.set("format", "json");
    url.searchParams.set("resultType", "core");

    const data = await fetchJson<EuropePmcResponse>(url.toString());
    const papers: NormalizedPaper[] = (data.resultList?.result ?? [])
      .filter((item): item is EuropePmcResult & { title: string } => Boolean(item.title))
      .map((item) => {
        const urls = item.fullTextUrlList?.fullTextUrl ?? [];
        const pdfUrl =
          urls.find((u) => u.documentStyle?.toLowerCase() === "pdf")?.url ??
          null;
        const pageUrl = urls[0]?.url ?? null;

        return {
          source: "europe_pmc",
          externalId: item.id ?? item.title,
          doi: normalizeDoi(item.doi),
          title: item.title,
          abstract: item.abstractText ?? null,
          authors: (item.authorList?.author ?? [])
            .map((a) => a.fullName?.trim())
            .filter((name): name is string => Boolean(name)),
          publicationYear: parseYear(item.pubYear),
          venue: item.journalTitle ?? null,
          url: pageUrl,
          pdfUrl,
          citationCount: item.citedByCount ?? null,
          openAccess: item.isOpenAccess === "Y",
        };
      });

    return okResult("europe_pmc", papers);
  } catch (error) {
    return errorResult("europe_pmc", error);
  }
}
