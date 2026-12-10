import { promises as fs } from "node:fs";
import { describe, expect, test, vi } from "vitest";
import {
  generateSearchIndex,
  getFallbackSearchEntries,
  saveSearchIndex,
} from "../../src/scripts/builders/search";
import { getContentFilePaths } from "../../src/scripts/utils";
import type {
  ContentType,
  SearchSupportedLocales,
} from "../../types/content.interface";

vi.mock("../../src/scripts/utils", () => ({
  getContentFilePaths: vi.fn(),
}));

const mockedGetContentFilePaths = vi.mocked(getContentFilePaths);

describe("Search Index Title Generation", () => {
  test("generates correct titles for reference items", async () => {
    mockedGetContentFilePaths.mockResolvedValue([
      "src/content/reference/en/p5/mouseX.mdx",
      "src/content/reference/en/p5.Vector/add.mdx",
      "src/content/reference/en/p5/loadImage.mdx",
    ]);

    const mockContentType: ContentType = "reference";
    const mockLocale: SearchSupportedLocales = "en";

    const result = await generateSearchIndex(mockContentType, mockLocale);

    // Check that the result is defined and contains the expected title keys
    expect(result).toBeDefined();
    expect(result?.["mouseX"]).toBeDefined();
    expect(result?.["p5.Vector.add()"]).toBeDefined();
    expect(result?.["loadImage()"]).toBeDefined();

    // Check for correct relative URLs
    expect(result?.["mouseX"].relativeUrl).toBe("/reference/p5/mouseX");
    expect(result?.["p5.Vector.add()"].relativeUrl).toBe(
      "/reference/p5.Vector/add",
    );
    expect(result?.["loadImage()"].relativeUrl).toBe("/reference/p5/loadImage");

    // Check for alias
    expect(result?.["p5.Vector.add()"].alias).toBe("add");
    expect(result?.["loadImage()"].alias).toBe("loadImage");
  });
});

describe("Search Index Example URL Generation", () => {
  test("generates correct case-sensitive URLs for example items", async () => {
    mockedGetContentFilePaths.mockResolvedValue([
      "src/content/examples/en/01_Shapes_And_Color/00_Shape_Primitives/description.mdx",
      "src/content/examples/en/05_Transformation/01_Rotate/description.mdx",
    ]);

    const result = await generateSearchIndex("examples", "en");

    expect(result).toBeDefined();

    // Verify URLs preserve original casing and match Astro routing
    expect(result?.["Shape Primitives"].relativeUrl).toBe(
      "/examples/Shapes-And-Color-Shape-Primitives",
    );
    expect(result?.["Rotate"].relativeUrl).toBe(
      "/examples/Transformation-Rotate",
    );
  });
});

describe("Search Index Event Description Generation", () => {
  test('does not append the literal "undefined" when an event has no description frontmatter', async () => {
    mockedGetContentFilePaths.mockResolvedValue([
      "src/content/events/en/contributors-conference-2015.mdx",
    ]);

    const result = await generateSearchIndex("events", "en");

    const eventEntry = result?.["p5.js Contributors Conference 2015"];

    expect(eventEntry).toBeDefined();
    expect(eventEntry?.description).toBeTruthy();
    expect(eventEntry?.description).not.toContain("undefined");
  });
});

describe("Search Index Reference Description Generation", () => {
  test("includes the expected description in reference search index entries", async () => {
    mockedGetContentFilePaths.mockResolvedValue([
      "src/content/reference/en/p5/mouseX.mdx",
    ]);

    const result = await generateSearchIndex("reference", "en");

    expect(result).toBeDefined();
    expect(result?.["mouseX"]).toBeDefined();
    expect(result?.["mouseX"].description).toContain(
      "A <code>Number</code> system variable that tracks the mouse's horizontal position.",
    );
  });
});

describe("Search Index Fallback Deduplication", () => {
  test("excludes translated entries matched by relativeUrl or title", () => {
    const localizedExamples = {
      Rotar: { relativeUrl: "/examples/Transformation-Rotate" },
    };
    const englishExamples = {
      Rotate: { relativeUrl: "/examples/Transformation-Rotate" },
      Scale: { relativeUrl: "/examples/Transformation-Scale" },
    };

    expect(
      getFallbackSearchEntries("examples", localizedExamples, englishExamples),
    ).toEqual({
      Scale: { relativeUrl: "/examples/Transformation-Scale" },
    });

    const localizedReference = {
      "abs()": { relativeUrl: "/reference/p5/abs", alias: "abs" },
      Number: { relativeUrl: "/reference/p5/number" },
      "boolean()": { relativeUrl: "/reference/p5/boolean", alias: "boolean" },
    };
    const englishReference = {
      "abs()": { relativeUrl: "/reference/p5/abs", alias: "abs" },
      Number: { relativeUrl: "/reference/p5/Number" },
      Boolean: { relativeUrl: "/reference/p5/Boolean" },
      "circle()": { relativeUrl: "/reference/p5/circle", alias: "circle" },
    };

    expect(
      getFallbackSearchEntries("reference", localizedReference, englishReference),
    ).toEqual({
      Boolean: { relativeUrl: "/reference/p5/Boolean" },
      "circle()": { relativeUrl: "/reference/p5/circle", alias: "circle" },
    });
  });

  test("deduplicates libraries by title despite shared /libraries/ URL", () => {
    const localizedLibraries = {
      "p5.xr": { relativeUrl: "/libraries/", description: "Libreria" },
    };
    const englishLibraries = {
      "p5.xr": { relativeUrl: "/libraries/", description: "VR/AR library" },
      "p5.ble.js": { relativeUrl: "/libraries/", description: "BLE library" },
    };

    expect(
      getFallbackSearchEntries("libraries", localizedLibraries, englishLibraries),
    ).toEqual({
      "p5.ble.js": { relativeUrl: "/libraries/", description: "BLE library" },
    });
  });

  test("keeps all English entries when localized index is missing", () => {
    const englishEvents = {
      "p5.js Day": { relativeUrl: "/events/p5js-day" },
    };

    expect(
      getFallbackSearchEntries("events", undefined, englishEvents),
    ).toEqual(englishEvents);
  });

  test("saveSearchIndex writes deduplicated fallback indices for non-English locales", async () => {
    const writeFileSpy = vi
      .spyOn(fs, "writeFile")
      .mockResolvedValue(undefined);

    try {
      await saveSearchIndex({
        en: {
          reference: {
            "abs()": { relativeUrl: "/reference/p5/abs", alias: "abs" },
            "circle()": { relativeUrl: "/reference/p5/circle", alias: "circle" },
          },
          libraries: {
            "p5.xr": { relativeUrl: "/libraries/", description: "VR/AR library" },
            "p5.ble.js": { relativeUrl: "/libraries/", description: "BLE library" },
          },
        },
        es: {
          reference: {
            "abs()": { relativeUrl: "/reference/p5/abs", alias: "abs" },
          },
          libraries: {
            "p5.xr": { relativeUrl: "/libraries/", description: "Libreria" },
          },
        },
      });

      const esWrite = writeFileSpy.mock.calls.find(([filePath]) =>
        String(filePath).endsWith("es.json"),
      );
      expect(esWrite).toBeDefined();

      const esIndex = JSON.parse(String(esWrite?.[1]));
      expect(esIndex["reference-fallback"]).toEqual({
        "circle()": { relativeUrl: "/reference/p5/circle", alias: "circle" },
      });
      expect(esIndex["libraries-fallback"]).toEqual({
        "p5.ble.js": { relativeUrl: "/libraries/", description: "BLE library" },
      });
    } finally {
      writeFileSpy.mockRestore();
    }
  });
});
