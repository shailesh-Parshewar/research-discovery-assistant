import { afterEach, describe, expect, it } from "vitest";
import {
  extractXmlTag,
  extractXmlTags,
  normalizeDoi,
  parseYear,
  readEnv,
  reconstructAbstract,
} from "../../src/services/http";

describe("http & normalization helpers", () => {
  const originalEnv = process.env["TEST_API_KEY"];

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env["TEST_API_KEY"];
    } else {
      process.env["TEST_API_KEY"] = originalEnv;
    }
  });

  it("normalizes DOIs by stripping URL prefixes and lowercasing", () => {
    expect(normalizeDoi("https://doi.org/10.1093/Bioinformatics/BTAD340")).toBe(
      "10.1093/bioinformatics/btad340"
    );
    expect(normalizeDoi("http://dx.doi.org/10.1000/ABC")).toBe("10.1000/abc");
    expect(normalizeDoi("  ")).toBeNull();
  });

  it("parses valid years from numbers and date strings", () => {
    expect(parseYear(2024)).toBe(2024);
    expect(parseYear("2023-05-14T00:00:00Z")).toBe(2023);
    expect(parseYear("invalid")).toBeNull();
  });

  it("reconstructs OpenAlex inverted index abstracts in word-position order", () => {
    const text = reconstructAbstract({
      neural: [1],
      Graph: [0],
      networks: [2],
      work: [3],
    });
    expect(text).toBe("Graph neural networks work");
    expect(reconstructAbstract(null)).toBeNull();
  });

  it("extracts and decodes XML tags", () => {
    const xml =
      "<entry><title>A &amp; B</title><name>Alice</name><name>Bob</name></entry>";
    expect(extractXmlTag(xml, "title")).toBe("A & B");
    expect(extractXmlTags(xml, "name")).toEqual(["Alice", "Bob"]);
  });

  it("ignores .env.example placeholder strings in readEnv", () => {
    process.env["TEST_API_KEY"] = "your-test-key";
    expect(readEnv("TEST_API_KEY")).toBeUndefined();

    process.env["TEST_API_KEY"] = "you@example.com";
    expect(readEnv("TEST_API_KEY")).toBeUndefined();

    process.env["TEST_API_KEY"] = "real-secret-key";
    expect(readEnv("TEST_API_KEY")).toBe("real-secret-key");
  });
});
