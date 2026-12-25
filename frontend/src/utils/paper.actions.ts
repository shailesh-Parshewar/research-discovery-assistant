export type PaperSummary = {
  title: string;
  keyContributions: string[];
  methodology: string;
  strengths: string[];
  limitations: string[];
};

export type PaperComparisonDifference = {
  aspect: string;
  paperA: string;
  paperB: string;
};

export type PaperComparisonSource = {
  url: string;
  contentType: string;
  truncated: boolean;
};

export type PaperComparisonResult = {
  usedLlm: boolean;
  summary: string;
  paperA: PaperSummary;
  paperB: PaperSummary;
  similarities: string[];
  differences: PaperComparisonDifference[];
  verdict: string;
  sources: {
    paperA: PaperComparisonSource;
    paperB: PaperComparisonSource;
  };
};

export type ComparePapersRequest = {
  paperAUrl: string;
  paperBUrl: string;
  focus?: string;
};

/**
 * Calls `POST /api/papers/compare` to extract full text from two paper URLs
 * (PDF or HTML) and generate a structured side-by-side comparison.
 */
export async function comparePapersByUrl(
  payload: ComparePapersRequest
): Promise<PaperComparisonResult> {
  const res = await fetch("/api/papers/compare", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  const json = (await res.json().catch(() => null)) as {
    message?: string;
    data?: PaperComparisonResult;
    error?: string;
  } | null;

  if (!res.ok || !json?.data) {
    throw new Error(
      json?.error || "Failed to compare papers. Please check the URLs."
    );
  }

  return json.data;
}
