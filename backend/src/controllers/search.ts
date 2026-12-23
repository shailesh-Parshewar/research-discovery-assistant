import type { searchPapersSchema } from "../middleware/schema";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
import { planResearchQueries } from "../services/queryPlanner";
import { searchAllDatabases } from "../services/searchAggregator";
import { createSearchHistory } from "./db.utils";

const DEFAULT_LIMIT_PER_DATABASE = 10;

export const search: AuthenticatedValidatedRequestHandler<
  typeof searchPapersSchema
> = async (req, res) => {
  try {
    const user = res.locals.user;
    const { query, databases, limit, openAccessOnly, fromYear, toYear } =
      req.body;

    const queryPlan = await planResearchQueries(query, databases);

    const effectiveOpenAccessOnly =
      openAccessOnly ?? queryPlan.extractedFilters.openAccessOnly;
    let effectiveFromYear = fromYear ?? queryPlan.extractedFilters.fromYear;
    let effectiveToYear = toYear ?? queryPlan.extractedFilters.toYear;

    if (
      effectiveFromYear !== undefined &&
      effectiveToYear !== undefined &&
      effectiveFromYear > effectiveToYear
    ) {
      effectiveFromYear = fromYear;
      effectiveToYear = toYear;
    }

    const result = await searchAllDatabases(
      {
        query,
        limit: limit ?? DEFAULT_LIMIT_PER_DATABASE,
        openAccessOnly: effectiveOpenAccessOnly,
        fromYear: effectiveFromYear,
        toYear: effectiveToYear,
      },
      databases,
      queryPlan
    );

    const filters: Record<string, unknown> = {};
    if (databases !== undefined) filters["databases"] = databases;
    if (limit !== undefined) filters["limit"] = limit;
    if (effectiveOpenAccessOnly !== undefined) {
      filters["openAccessOnly"] = effectiveOpenAccessOnly;
    }
    if (effectiveFromYear !== undefined) filters["fromYear"] = effectiveFromYear;
    if (effectiveToYear !== undefined) filters["toYear"] = effectiveToYear;

    await createSearchHistory({
      userId: user.userId,
      queryText: query,
      filtersJson: Object.keys(filters).length > 0 ? filters : null,
      resultCount: result.totalUnique,
    });

    return res.status(200).json({
      message: "ok",
      data: result,
    });
  } catch (error) {
    console.log("Error : ", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};
