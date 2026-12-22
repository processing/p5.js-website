import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { load } from "cheerio";
import { expect, test } from "vitest";
import ReferenceParameterList from "../../src/components/ReferenceParameterList/index.astro";
import { referenceSchema } from "../../src/content/reference/config";

test("renders one row per property, including properties from later overloads", async () => {
  const extrude = { name: "extrude", type: "Number", description: "Depth of the text." };
  const entry = referenceSchema.parse({
    title: "textToModel",
    file: "src/type/p5.Font.js",
    line: 533,
    overloads: [
      { params: [{ name: "options", type: "Object", properties: [extrude] }] },
      {
        params: [{
          name: "options",
          type: "Object",
          properties: [
            extrude,
            { name: "sampleFactor", type: "Number", description: "Contour detail." },
          ],
        }],
      },
    ],
  });

  const container = await AstroContainer.create();
  const html = await container.renderToString(ReferenceParameterList, {
    props: { params: (entry.overloads ?? []).flatMap((overload) => overload.params) },
  });
  const $ = load(html);

  expect($("body > ul > li")).toHaveLength(1);
  expect($("body > ul > li > div > span").text().trim()).toBe("options");
  expect($("li > ul > li > div > span").map((_, name) => $(name).text().trim()).get()).toEqual([
    "extrude",
    "sampleFactor",
  ]);
  const descriptions = $("li > ul > li > div > div")
    .map((_, row) => $(row).text().replace(/\s+/g, " ").trim())
    .get();
  expect(descriptions).toEqual(["Number: Depth of the text.", "Number: Contour detail."]);
});

test("renders tag examples as text and keeps links in nested parameters", async () => {
  const description = 'Use <code><canvas></code> with <a href="#/p5.Element">p5.Element</a>.';
  const container = await AstroContainer.create();
  const html = await container.renderToString(ReferenceParameterList, {
    props: { params: [{ name: "options", properties: [{ name: "canvas", description }] }] },
  });
  const $ = load(html);
  const property = $("li > ul > li");
  expect(property.find("code").text()).toBe("<canvas>");
  expect(property.find("canvas")).toHaveLength(0);
  expect(property.find("a").attr("href")).toBe("/reference/p5/p5.Element/");
});

test("indents properties of objects in an array one level deeper than the array", async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(ReferenceParameterList, {
    props: {
      params: [{
        name: "options",
        type: "Object",
        properties: [
          {
            name: "points",
            type: "Object[]",
            properties: [{ name: "x", type: "Number" }],
          },
          { name: "closed", type: "Boolean" },
        ],
      }],
    },
  });
  const $ = load(html);
  const rows = $("li > div").toArray().map((row) => ({
    name: $(row).children("span").text().trim(),
    padding: $(row).css("padding-inline-start"),
  }));

  expect(rows).toEqual([
    { name: "options", padding: undefined },
    { name: "points", padding: "calc(1 * var(--spacing-md))" },
    { name: "x", padding: "calc(2 * var(--spacing-md))" },
    { name: "closed", padding: "calc(1 * var(--spacing-md))" },
  ]);
});
