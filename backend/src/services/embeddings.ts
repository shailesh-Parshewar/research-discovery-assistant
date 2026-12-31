import {
  getOpenRouterClient,
  isOpenRouterConfigured,
} from "../config/openrouter";

export const EMBEDDING_DIMENSIONS = 1024;
const DEFAULT_EMBEDDING_MODEL = "openai/text-embedding-3-small";

function readEmbeddingModel(): string {
  const configured = process.env["OPENROUTER_EMBEDDING_MODEL"]?.trim();
  return configured && configured.length > 0
    ? configured
    : DEFAULT_EMBEDDING_MODEL;
}

export function normalizeVectorDimensions(
  values: number[],
  targetDim: number = EMBEDDING_DIMENSIONS
): number[] {
  if (values.length === targetDim) return values;
  if (values.length > targetDim) return values.slice(0, targetDim);
  return [...values, ...new Array<number>(targetDim - values.length).fill(0)];
}

export function toPgVectorLiteral(values: number[]): string {
  const normalized = normalizeVectorDimensions(values);
  return `[${normalized.join(",")}]`;
}

export function isEmbeddingConfigured(): boolean {
  return isOpenRouterConfigured();
}

export async function embedBatch(
  texts: string[]
): Promise<Array<number[] | null>> {
  if (texts.length === 0 || !isOpenRouterConfigured()) {
    return texts.map(() => null);
  }

  const sanitized = texts.map((t) => t.trim().slice(0, 8000));
  const nonEmptyIndices: number[] = [];
  const inputs: string[] = [];

  sanitized.forEach((text, idx) => {
    if (text.length > 0) {
      nonEmptyIndices.push(idx);
      inputs.push(text);
    }
  });

  if (inputs.length === 0) {
    return texts.map(() => null);
  }

  try {
    const client = getOpenRouterClient();
    const response = await client.embeddings.create({
      model: readEmbeddingModel(),
      input: inputs,
      dimensions: EMBEDDING_DIMENSIONS,
    });

    const results: Array<number[] | null> = texts.map(() => null);
    for (let i = 0; i < response.data.length; i += 1) {
      const targetIndex = nonEmptyIndices[i];
      const vec = response.data[i]?.embedding;
      if (targetIndex !== undefined && Array.isArray(vec) && vec.length > 0) {
        results[targetIndex] = normalizeVectorDimensions(vec);
      }
    }
    return results;
  } catch (error) {
    console.log("Embedding batch failed:", error);
    return texts.map(() => null);
  }
}

export async function embedText(text: string): Promise<number[] | null> {
  const [embedding] = await embedBatch([text]);
  return embedding ?? null;
}
