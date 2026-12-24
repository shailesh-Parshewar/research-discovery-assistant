import type { comparePapersSchema } from "../middleware/schema";
import type { AuthenticatedValidatedRequestHandler } from "../middleware/validateBodySchema";
import { comparePapersFromExtracted } from "../services/paperComparison";
import { extractPaperFromUrl } from "../services/paperExtractor";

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
