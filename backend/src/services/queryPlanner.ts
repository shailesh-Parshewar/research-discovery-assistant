import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import {
  getOpenRouterClient,
  getOpenRouterConfig,
  isOpenRouterConfigured,
} from "../config/openrouter";
import {
  DEFAULT_SEARCH_DATABASES,
  RESEARCH_DATABASES,
  type ResearchDatabaseId,
} from "./types";

const databaseDecisionSchema = z.object({
  database: z.enum(RESEARCH_DATABASES),
  relevant: z
    .boolean()
    .describe("True if this database covers the query's academic domain."),
  reason: z
    .string()
    .describe("Brief 1-sentence reason why this database was selected or skipped."),
  query: z
    .string()
    .nullable()
    .describe(
      "Reproducible, database-native query string if relevant=true, otherwise null."
    ),
});

export const queryPlanSchema = z.object({
  intentSummary: z
    .string()
    .describe("Normalized 1-sentence summary of the user's research intent."),
  discipline: z
    .string()
    .describe("Primary academic field(s), e.g. 'Computer Science / Bioinformatics'."),
  extractedFilters: z.object({
    fromYear: z.number().int().nullable(),
    toYear: z.number().int().nullable(),
    openAccessOnly: z.boolean().nullable(),
  }),
  decisions: z.array(databaseDecisionSchema).min(1),
});

export type QueryPlanModelOutput = z.infer<typeof queryPlanSchema>;

export interface PlannedDatabaseQuery {
  database: ResearchDatabaseId;
  query: string;
  reason: string;
}

export interface SkippedDatabaseDecision {
  database: ResearchDatabaseId;
  reason: string;
}

export interface ResearchQueryPlan {
  usedLlm: boolean;
  intentSummary: string;
  discipline: string;
  extractedFilters: {
    fromYear?: number | undefined;
    toYear?: number | undefined;
    openAccessOnly?: boolean | undefined;
  };
  selected: PlannedDatabaseQuery[];
  skipped: SkippedDatabaseDecision[];
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("```")) {
    return trimmed;
  }
  return trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

function buildSystemPrompt(candidateDatabases: ResearchDatabaseId[]): string {
  const currentDate = new Date().toISOString().slice(0, 10);
  return [
    `You are a scholarly search query planner (today's date: ${currentDate}).`,
    "Your job is to convert a user's natural-language research query into reproducible, database-specific search queries and filter out databases whose academic scope does not match the query.",
    "",
    `Candidate databases to evaluate: ${candidateDatabases.join(", ")}.`,
    "Return exactly one decision entry for every candidate database.",
    "",
    "Domain routing rules (skip irrelevant databases by setting relevant=false and query=null):",
    "- arxiv: Physics, Mathematics, Computer Science, Quantitative Biology, Quantitative Finance, Statistics, Electrical Engineering, Economics.",
    "- dblp: Computer Science conferences and journals only.",
    "- huggingface: AI/ML papers only.",
    "- pubmed / europe_pmc / plos: Biomedicine, clinical medicine, life sciences, bioinformatics.",
    "- eric: Education research only.",
    "- nasa_ads: Astronomy, astrophysics, planetary science, physics.",
    "- ieee_xplore: Electrical engineering, computer science, electronics, telecommunications.",
    "- openalex / semantic_scholar / crossref / core / doaj / openaire / hal / zenodo / elsevier / springer_nature / datacite: Multidisciplinary (keep the strongest matches; skip if clearly unnecessary or redundant for narrow niche queries, e.g. datacite if user wants peer-reviewed papers rather than datasets).",
    "",
    "Reproducible query formatting rules (when relevant=true):",
    "- arxiv: Use valid arXiv field prefixes on terms, e.g. (ti:\"graph neural network\" OR abs:\"graph neural network\") AND all:protein AND all:ligand. Never output bare unprefixed multi-word text.",
    "- pubmed: Use PubMed Boolean/MeSH syntax, e.g. (\"graph neural network\"[Title/Abstract]) AND (\"protein-ligand\"[Title/Abstract] OR \"Protein Binding\"[MeSH Terms]).",
    "- europe_pmc: Use clean Boolean syntax with quotes for phrases, e.g. (\"graph neural network\" OR GNN) AND \"protein-ligand\".",
    "- semantic_scholar / dblp: Concise keyword phrases without complex Boolean operators.",
    "- openalex / crossref / core / openaire / hal / zenodo / doaj / eric / plos / nasa_ads / springer_nature / ieee_xplore / elsevier / huggingface / datacite: Clean, reproducible keyword or Boolean query tailored to that API (note: elsevier is already wrapped in TITLE-ABS-KEY(...) by the client, so provide inner Boolean terms only).",
    "- Extract fromYear, toYear, and openAccessOnly only if explicitly stated or strongly implied by the prompt; otherwise null.",
  ].join("\n");
}

function buildFallbackPlan(
  userQuery: string,
  candidateDatabases: ResearchDatabaseId[],
  reason: string
): ResearchQueryPlan {
  return {
    usedLlm: false,
    intentSummary: userQuery,
    discipline: "Unspecified (fallback)",
    extractedFilters: {},
    selected: candidateDatabases.map((database) => ({
      database,
      query: userQuery,
      reason,
    })),
    skipped: [],
  };
}

/**
 * Converts a natural-language user query into per-database reproducible queries
 * and filters out databases irrelevant to the query's academic domain.
 */
export async function planResearchQueries(
  userQuery: string,
  requestedDatabases?: ResearchDatabaseId[]
): Promise<ResearchQueryPlan> {
  const candidateDatabases =
    requestedDatabases && requestedDatabases.length > 0
      ? Array.from(new Set(requestedDatabases))
      : DEFAULT_SEARCH_DATABASES;

  if (!isOpenRouterConfigured()) {
    return buildFallbackPlan(
      userQuery,
      candidateDatabases,
      "OpenRouter API key not configured; using raw query"
    );
  }

  try {
    const config = getOpenRouterConfig();
    const client = getOpenRouterClient();

    const completion = await client.chat.completions.create({
      model: config.defaultModel,
      temperature: 0.1,
      messages: [
        { role: "system", content: buildSystemPrompt(candidateDatabases) },
        { role: "user", content: userQuery },
      ],
      response_format: zodResponseFormat(queryPlanSchema, "research_query_plan"),
    });

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      throw new Error("OpenRouter returned an empty response.");
    }

    const parsedJson: unknown = JSON.parse(stripCodeFences(rawContent));
    const validated = queryPlanSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new Error(
        `Invalid query plan response: ${validated.error.message}`
      );
    }

    const decisionByDb = new Map(
      validated.data.decisions.map((d) => [d.database, d])
    );

    const selected: PlannedDatabaseQuery[] = [];
    const skipped: SkippedDatabaseDecision[] = [];

    for (const dbId of candidateDatabases) {
      const decision = decisionByDb.get(dbId);
      if (!decision) {
        selected.push({
          database: dbId,
          query: userQuery,
          reason: "Included as candidate fallback",
        });
        continue;
      }

      if (decision.relevant && decision.query && decision.query.trim().length > 0) {
        selected.push({
          database: dbId,
          query: decision.query.trim(),
          reason: decision.reason,
        });
      } else {
        skipped.push({
          database: dbId,
          reason: decision.reason,
        });
      }
    }

    // Safety net: if the model skipped every candidate, fall back to multidisciplinary/all candidates
    if (selected.length === 0) {
      return buildFallbackPlan(
        userQuery,
        candidateDatabases,
        "Planner skipped all candidates; falling back to raw query"
      );
    }

    return {
      usedLlm: true,
      intentSummary: validated.data.intentSummary,
      discipline: validated.data.discipline,
      extractedFilters: {
        fromYear: validated.data.extractedFilters.fromYear ?? undefined,
        toYear: validated.data.extractedFilters.toYear ?? undefined,
        openAccessOnly:
          validated.data.extractedFilters.openAccessOnly ?? undefined,
      },
      selected,
      skipped,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown LLM error";
    console.warn("Query planner fallback triggered:", message);
    return buildFallbackPlan(
      userQuery,
      candidateDatabases,
      `Fallback to raw query (${message})`
    );
  }
}
