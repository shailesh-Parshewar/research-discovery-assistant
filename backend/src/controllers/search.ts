import type { searchPapersSchema } from "../middleware/schema";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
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

    const result = await searchAllDatabases(
      {
        query,
        limit: limit ?? DEFAULT_LIMIT_PER_DATABASE,
        openAccessOnly,
        fromYear,
        toYear,
      },
      databases
    );

    const filters: Record<string, unknown> = {};
    if (databases !== undefined) filters["databases"] = databases;
    if (limit !== undefined) filters["limit"] = limit;
    if (openAccessOnly !== undefined) filters["openAccessOnly"] = openAccessOnly;
    if (fromYear !== undefined) filters["fromYear"] = fromYear;
    if (toYear !== undefined) filters["toYear"] = toYear;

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
