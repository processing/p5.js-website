import { describe, expect, test } from "vitest";
import { getP5VersionsData } from "../../src/scripts/p5-versions-data";

const packageData = {
  "dist-tags": { latest: "2.10.0", r1: "1.11.13", beta: "2.11.0-rc.1" },
  versions: {
    "1.11.12": {},
    "1.11.13": {},
    "2.1.0": { deprecated: "This version includes an unintended change" },
    "2.1.1": {},
    "2.9.0": {},
    "2.10.0": {},
    "2.11.0-rc.1": {},
  },
};

describe("getP5VersionsData", () => {
  test("lists versions newest first, comparing them as numbers", () => {
    const { versions } = getP5VersionsData(packageData);
    // Sorting as text would put "2.9.0" before "2.10.0"
    expect(versions.slice(0, 2)).toEqual([
      { version: "2.10.0", label: "(Latest)" },
      "2.9.0",
    ]);
  });

  test("leaves out pre-releases and deprecated versions", () => {
    const { versions } = getP5VersionsData(packageData);
    expect(versions).not.toContain("2.11.0-rc.1");
    expect(versions).not.toContain("2.1.0");
  });

  test("matches the format of the web editor's version list", () => {
    expect(getP5VersionsData(packageData)).toEqual({
      latest: "2.10.0",
      versions: [
        { version: "2.10.0", label: "(Latest)" },
        "2.9.0",
        "2.1.1",
        { version: "1.11.13", label: "(Not Maintained)" },
        "1.11.12",
      ],
    });
  });
});
