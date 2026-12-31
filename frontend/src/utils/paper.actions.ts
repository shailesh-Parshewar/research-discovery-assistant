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
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        "Your session has expired. Please sign in again to compare papers."
      );
    }

    const rawError = json?.error || "";
    if (res.status === 422) {
      if (/403|401|forbidden|unauthorized/i.test(rawError)) {
        throw new Error(
          "The publisher blocked access to one of these paper URLs (it may be paywalled or restrict automated downloads). Try an open-access PDF or arXiv link instead."
        );
      }
      if (/timeout|aborted/i.test(rawError)) {
        throw new Error(
          "Fetching one of the papers timed out. Try an HTML/arXiv link or a smaller PDF."
        );
      }
    }

    throw new Error(
      rawError || "Failed to compare papers. Please check the URLs."
    );
  }

  return json.data;
}
