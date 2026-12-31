import type { NormalizedPaper } from "./search.actions";

export type CitationStyle = "APA" | "MLA" | "IEEE" | "Chicago" | "BibTeX";

export const CITATION_STYLES: CitationStyle[] = [
  "APA",
  "MLA",
  "IEEE",
  "Chicago",
  "BibTeX",
];

function getAuthorsList(paper: NormalizedPaper): string[] {
  return paper.authors.length > 0 ? paper.authors : ["Unknown Author"];
}

function getDoiOrUrl(paper: NormalizedPaper): string | null {
  if (paper.doi) return `https://doi.org/${paper.doi}`;
  return paper.url ?? paper.pdfUrl ?? null;
}

function toBibtexKey(paper: NormalizedPaper): string {
  const firstAuthor = (paper.authors[0] ?? "paper")
    .split(/\s+/)
    .pop()
    ?.replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();
  const year = paper.publicationYear ?? "nd";
  const firstWord = (
    paper.title
      .split(/\s+/)
      .find((w) => w.replace(/[^a-zA-Z0-9]/g, "").length >= 3) ?? "work"
  )
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();
  return `${firstAuthor || "paper"}${year}${firstWord}`;
}

/**
 * Formats a normalized paper into standard academic citation styles
 * ready to paste directly into DOCX, Google Docs, or LaTeX.
 */
export function formatPaperCitation(
  paper: NormalizedPaper,
  style: CitationStyle
): string {
  const authors = getAuthorsList(paper);
  const year = paper.publicationYear ? String(paper.publicationYear) : "n.d.";
  const venue = paper.venue?.trim() || "";
  const link = getDoiOrUrl(paper);

  switch (style) {
    case "APA": {
      const authorStr =
        authors.length === 1
          ? authors[0]
          : `${authors.slice(0, -1).join(", ")}, & ${authors[authors.length - 1]}`;
      const venuePart = venue ? ` ${venue}.` : "";
      const linkPart = link ? ` ${link}` : "";
      return `${authorStr} (${year}). ${paper.title}.${venuePart}${linkPart}`.trim();
    }

    case "MLA": {
      const authorStr =
        authors.length === 1
          ? authors[0]
          : authors.length === 2
            ? `${authors[0]}, and ${authors[1]}`
            : `${authors[0]}, et al.`;
      const authorWithDot = authorStr.endsWith(".") ? authorStr : `${authorStr}.`;
      const details = [venue, paper.publicationYear ? String(paper.publicationYear) : "", link]
        .filter(Boolean)
        .join(", ");
      return `${authorWithDot} "${paper.title}."${details ? ` ${details}.` : ""}`.trim();
    }

    case "IEEE": {
      const authorStr =
        authors.length > 3 ? `${authors[0]} et al.` : authors.join(", ");
      const venuePart = venue ? ` ${venue},` : "";
      const yearPart = paper.publicationYear ? ` ${paper.publicationYear}` : "";
      const doiPart = paper.doi ? `, doi: ${paper.doi}` : link ? `. ${link}` : "";
      return `${authorStr}, "${paper.title},"${venuePart}${yearPart}${doiPart}.`
        .replace(/,\./g, ".")
        .trim();
    }

    case "Chicago": {
      const authorStr =
        authors.length === 1
          ? authors[0]
          : `${authors.slice(0, -1).join(", ")}, and ${authors[authors.length - 1]}`;
      const venuePart = venue ? ` ${venue}.` : "";
      const linkPart = link ? ` ${link}.` : "";
      return `${authorStr}. ${year}. "${paper.title}."${venuePart}${linkPart}`.trim();
    }

    case "BibTeX": {
      const lines = [
        `@article{${toBibtexKey(paper)},`,
        `  author  = {${authors.join(" and ")}},`,
        `  title   = {${paper.title}},`,
        venue ? `  journal = {${venue}},` : "",
        paper.publicationYear ? `  year    = {${paper.publicationYear}},` : "",
        paper.doi ? `  doi     = {${paper.doi}},` : "",
        link ? `  url     = {${link}},` : "",
        `}`,
      ].filter(Boolean);
      return lines.join("\n");
    }
  }
}
