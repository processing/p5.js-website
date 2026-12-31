import { expect, test, suite } from "vitest";
import { localizeHref, localizeJumpToState } from "@i18n/links";

suite("localizeHref", () => {
  test("adds the locale prefix to root-relative links", () => {
    expect(localizeHref("/reference/", "es")).toBe("/es/reference/");
    expect(localizeHref("/reference/p5/circle/", "zh-Hans")).toBe(
      "/zh-Hans/reference/p5/circle/",
    );
    expect(localizeHref("/libraries#drawing", "hi")).toBe(
      "/hi/libraries#drawing",
    );
    expect(localizeHref("/", "ko")).toBe("/ko/");
  });

  test("does not add the locale prefix twice", () => {
    expect(localizeHref("/es/reference/", "es")).toBe("/es/reference/");
    expect(localizeHref("/ko/reference/", "es")).toBe("/ko/reference/");
  });

  test("leaves links unchanged for English and unknown locales", () => {
    expect(localizeHref("/reference/", "en")).toBe("/reference/");
    expect(localizeHref("/reference/", "")).toBe("/reference/");
    expect(localizeHref("/reference/", "fr")).toBe("/reference/");
  });

  test.each([
    ["mailto:", "mailto:hello@p5js.org"],
    ["tel:", "tel:+15551234567"],
    ["../ relative", "../intro-to-glsl/"],
    ["./ relative", "./intro-to-glsl/"],
    ["#anchor", "#section"],
    ["http://", "http://example.com/page/"],
    ["https://", "https://example.com/page/"],
    ["// protocol-relative", "//example.com/page/"],
  ])("leaves %s links unchanged", (_, href) => {
    expect(localizeHref(href, "es")).toBe(href);
  });
});

suite("localizeJumpToState", () => {
  const jumpToState = {
    heading: "Referencia",
    links: [
      { label: "Forma", url: "/reference/#Shape" },
      {
        label: "arc()",
        url: "/reference/p5/arc",
        size: "small" as const,
        current: false,
      },
      { label: "circle()", url: "/reference/p5/circle", current: true },
      { label: "Inicio", url: "#top" },
    ],
  };

  test("adds the locale prefix to every link and keeps the other fields", () => {
    expect(localizeJumpToState(jumpToState, "es")).toEqual({
      heading: "Referencia",
      links: [
        { label: "Forma", url: "/es/reference/#Shape" },
        {
          label: "arc()",
          url: "/es/reference/p5/arc",
          size: "small",
          current: false,
        },
        { label: "circle()", url: "/es/reference/p5/circle", current: true },
        { label: "Inicio", url: "#top" },
      ],
    });
  });

  test("does not change the original menu", () => {
    localizeJumpToState(jumpToState, "es");
    expect(jumpToState.links[1].url).toBe("/reference/p5/arc");
  });

  test("leaves English links unchanged", () => {
    expect(localizeJumpToState(jumpToState, "en")).toEqual(jumpToState);
  });

  test("keeps pages without a Jump To menu as they are", () => {
    expect(localizeJumpToState(null, "es")).toBeNull();
    expect(localizeJumpToState(undefined, "es")).toBeUndefined();
    expect(localizeJumpToState({ heading: "Menú" }, "es")).toEqual({
      heading: "Menú",
    });
  });
});
