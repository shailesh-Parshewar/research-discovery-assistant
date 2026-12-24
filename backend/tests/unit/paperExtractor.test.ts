import { afterEach, describe, expect, it, vi } from "vitest";

const unpdfMocks = vi.hoisted(() => ({
  extractText: vi.fn(),
}));

vi.mock("unpdf", () => ({
  extractText: unpdfMocks.extractText,
}));

import {
  extractPaperFromUrl,
  extractTextFromHtml,
} from "../../src/services/paperExtractor";

describe("paperExtractor", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("extracts title and main body text from HTML while stripping scripts and nav", () => {
    const html = `
      <html>
        <head>
          <title>Fallback Title</title>
          <meta name="citation_title" content="Attention Is All You Need" />
          <style>.hidden { display: none; }</style>
        </head>
        <body>
          <nav>Home | Browse | Sign In</nav>
          <main>
            <h1>Attention Is All You Need</h1>
            <p>We propose a new simple network architecture, the Transformer.</p>
          </main>
          <script>console.log("tracking")</script>
          <footer>Copyright 2025</footer>
        </body>
      </html>
    `;

    const result = extractTextFromHtml(html);
    expect(result.title).toBe("Attention Is All You Need");
    expect(result.text).toContain("Transformer");
    expect(result.text).not.toContain("tracking");
    expect(result.text).not.toContain("Copyright 2025");
    expect(result.text).not.toContain("Home | Browse");
  });

  it("fetches and parses an HTML paper page from URL", async () => {
    const html =
      "<html><head><title>Graph Paper</title></head><body><article>Graph neural networks survey.</article></body></html>";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(html, {
          status: 200,
          headers: { "content-type": "text/html; charset=utf-8" },
        })
      )
    );

    const extracted = await extractPaperFromUrl("https://arxiv.org/html/2401.00001");
    expect(extracted.contentType).toBe("html");
    expect(extracted.title).toBe("Graph Paper");
    expect(extracted.text).toContain("Graph neural networks survey.");
    expect(extracted.truncated).toBe(false);
  });

  it("fetches and parses a PDF paper from URL using unpdf", async () => {
    unpdfMocks.extractText.mockResolvedValue({
      totalPages: 2,
      text: "Abstract\nThis paper introduces a sparse attention mechanism.",
    });

    const pdfBytes = new TextEncoder().encode("%PDF-1.7 mock content");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(pdfBytes, {
          status: 200,
          headers: { "content-type": "application/pdf" },
        })
      )
    );

    const extracted = await extractPaperFromUrl("https://arxiv.org/pdf/1706.03762");
    expect(extracted.contentType).toBe("pdf");
    expect(extracted.text).toContain("sparse attention mechanism");
    expect(unpdfMocks.extractText).toHaveBeenCalledTimes(1);
  });

  it("throws on non-OK HTTP responses or unsupported protocols", async () => {
    await expect(extractPaperFromUrl("ftp://example.com/paper.pdf")).rejects.toThrow(
      "Unsupported URL protocol"
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Not Found", { status: 404, statusText: "Not Found" }))
    );

    await expect(extractPaperFromUrl("https://example.com/missing.pdf")).rejects.toThrow(
      "404 Not Found"
    );
  });
});
