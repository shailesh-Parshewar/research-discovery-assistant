import type { searchPapersSchema } from "../middleware/searchPapers";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
import { searchAllDatabases } from "../services/searchAggregator";

const DEFAULT_LIMIT_PER_DATABASE = 10;

export const search: AuthenticatedValidatedRequestHandler<
  typeof searchPapersSchema
> = async (req, res) => {
  try {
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

    return res.status(200).json({
      message: "ok",
      data: result,
    });
  } catch (error) {
    console.log("Error : ", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
};
