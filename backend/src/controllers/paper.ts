import type {
  comparePapersSchema,
  paperRelevanceSchema,
} from "../middleware/schema";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
import { comparePapersFromExtracted } from "../services/paperComparison";
import { extractPaperFromUrl } from "../services/paperExtractor";
import { getDatabaseQueriesForPaperIds } from "../services/paperIndex";
import { explainPaperRelevance } from "../services/paperRelevance";
import type { AuthenticatedRequestHandler } from "../utils/jwt";
import {
  getCachedPaperRelevance,
  getWorkspaceMembership,
  Paper,
  savePaperRelevance,
} from "./db.utils";

export const comparePapers: AuthenticatedValidatedRequestHandler<
  typeof comparePapersSchema
> = async (req, res) => {
  try {
    const { paperAUrl, paperBUrl, focus } = req.body;

    let paperA;
    let paperB;
    try {
      [paperA, paperB] = await Promise.all([
        extractPaperFromUrl(paperAUrl),
        extractPaperFromUrl(paperBUrl),
      ]);
    } catch (extractError) {
      const message =
        extractError instanceof Error
          ? extractError.message
          : "Failed to extract paper text from URL";
      return res.status(422).json({ error: message });
    }

    const comparison = await comparePapersFromExtracted(paperA, paperB, focus);
    return res.status(200).json({ message: "ok", data: comparison });
  } catch (error) {
    console.log("Error (comparePapers):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const lookupPaper: AuthenticatedRequestHandler = async (req, res) => {
  try {
    const rawId = Array.isArray(req.query["id"])
      ? req.query["id"][0]
      : req.query["id"];
    const rawDoi = Array.isArray(req.query["doi"])
      ? req.query["doi"][0]
      : req.query["doi"];

    const id = typeof rawId === "string" && rawId.trim() ? Number(rawId) : null;
    const doi =
      typeof rawDoi === "string" && rawDoi.trim() ? rawDoi.trim() : null;

    if ((id === null || !Number.isInteger(id) || id <= 0) && !doi) {
      return res
        .status(400)
        .json({ error: "A valid paper id or doi query parameter is required" });
    }

    const rawWorkspaceId = Array.isArray(req.query["workspaceId"])
      ? req.query["workspaceId"][0]
      : req.query["workspaceId"];
    const workspaceId =
      typeof rawWorkspaceId === "string" && rawWorkspaceId.trim()
        ? Number(rawWorkspaceId)
        : undefined;

    if (
      workspaceId !== undefined &&
      (!Number.isInteger(workspaceId) || workspaceId <= 0)
    ) {
      return res.status(400).json({ error: "Invalid workspaceId parameter." });
    }

    if (workspaceId !== undefined) {
      const membership = await getWorkspaceMembership(
        workspaceId,
        res.locals.user.userId
      );
      if (!membership) {
        return res
          .status(403)
          .json({ error: "You do not have access to this workspace." });
      }
    }

    const paper =
      id !== null && Number.isInteger(id) && id > 0
        ? await Paper.whereUnique({ id }).first()
        : await Paper.whereUnique({ doi: doi! }).first();

    if (!paper) {
      return res.status(404).json({ error: "Paper not found" });
    }

    const queriesMap = await getDatabaseQueriesForPaperIds(
      [paper.id],
      workspaceId
    );
    const databaseQueries = queriesMap.get(paper.id) ?? [];

    return res.status(200).json({
      message: "ok",
      data: {
        source: databaseQueries[0]?.database ?? "openalex",
        externalId: paper.doi ? `doi:${paper.doi}` : `db:${paper.id}`,
        id: paper.id,
        doi: paper.doi,
        title: paper.title,
        abstract: paper.abstract,
        authors: paper.authors ?? [],
        publicationYear: paper.publicationYear,
        venue: paper.venue,
        url: paper.doi ? `https://doi.org/${paper.doi}` : paper.pdfUrl,
        pdfUrl: paper.pdfUrl,
        citationCount: null,
        openAccess: Boolean(paper.pdfUrl),
        databaseQueries,
      },
    });
  } catch (error) {
    console.log("Error (lookupPaper):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};

export const explainPaperRelevanceHandler: AuthenticatedValidatedRequestHandler<
  typeof paperRelevanceSchema
> = async (req, res) => {
  try {
    const { query, doi, title, abstract, venue, url, pdfUrl } = req.body;

    const cached = await getCachedPaperRelevance({ doi, title, query });
    if (cached) {
      return res.status(200).json({ message: "ok", data: cached });
    }

    const explanation = await explainPaperRelevance({
      query,
      title,
      abstract,
      venue,
      url,
      pdfUrl,
    });

    await savePaperRelevance({
      doi,
      title,
      abstract,
      venue,
      url,
      pdfUrl,
      query,
      summary: explanation.summary,
      keyPoints: explanation.keyPoints,
      probedSource: explanation.probedSource,
      usedLlm: explanation.usedLlm,
    });

    return res.status(200).json({
      message: "ok",
      data: { ...explanation, cached: false },
    });
  } catch (error) {
    console.log("Error (explainPaperRelevance):", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};
