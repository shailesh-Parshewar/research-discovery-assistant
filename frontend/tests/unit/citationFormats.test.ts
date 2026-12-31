import { formatPaperCitation } from "@/utils/citation-formats";
import type { NormalizedPaper } from "@/utils/search.actions";
import { describe, expect, it } from "vitest";

const SAMPLE_PAPER: NormalizedPaper = {
  source: "arxiv",
  externalId: "1706.03762",
  doi: "10.5555/3295222.3295349",
  title: "Attention Is All You Need",
  abstract: "Transformer architecture.",
  authors: ["Ashish Vaswani", "Noam Shazeer", "Niki Parmar"],
  publicationYear: 2017,
  venue: "NeurIPS",
  url: "https://arxiv.org/abs/1706.03762",
  pdfUrl: "https://arxiv.org/pdf/1706.03762",
  citationCount: 90000,
  openAccess: true,
};

describe("formatPaperCitation", () => {
  it("formats APA, MLA, IEEE, Chicago, and BibTeX citations", () => {
    expect(formatPaperCitation(SAMPLE_PAPER, "APA")).toContain(
      "Ashish Vaswani, Noam Shazeer, & Niki Parmar (2017). Attention Is All You Need. NeurIPS. https://doi.org/10.5555/3295222.3295349"
    );
    expect(formatPaperCitation(SAMPLE_PAPER, "MLA")).toContain(
      'Ashish Vaswani, et al. "Attention Is All You Need."'
    );
    expect(formatPaperCitation(SAMPLE_PAPER, "IEEE")).toContain(
      'doi: 10.5555/3295222.3295349'
    );
    expect(formatPaperCitation(SAMPLE_PAPER, "Chicago")).toContain(
      '2017. "Attention Is All You Need." NeurIPS.'
    );
    const bibtex = formatPaperCitation(SAMPLE_PAPER, "BibTeX");
    expect(bibtex).toContain("@article{vaswani2017attention,");
    expect(bibtex).toContain("author  = {Ashish Vaswani and Noam Shazeer and Niki Parmar},");
    expect(bibtex).toContain("year    = {2017},");
  });
});
