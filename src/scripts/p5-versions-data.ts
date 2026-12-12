/**
 * A p5.js version in the web editor's version list: either a plain version
 * string, or a version with a label shown next to it. This matches the format
 * of `p5Versions` in the editor's common/p5Versions.js.
 */
export type P5VersionEntry = string | { version: string; label: string };

/** The data served at p5js.org/reference/p5-versions.json */
export type P5VersionsData = {
  latest: string;
  versions: P5VersionEntry[];
};

/** The parts of the npm registry's data for a package that we use */
export type NpmPackageData = {
  "dist-tags": Record<string, string>;
  versions: Record<string, { deprecated?: string }>;
};

/** Sort comparator for "major.minor.patch" versions, newest first */
const newestFirst = (a: string, b: string) => {
  const aParts = a.split(".").map(Number);
  const bParts = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (aParts[i] !== bParts[i]) return bParts[i] - aParts[i];
  }
  return 0;
};

/**
 * Builds the list of released p5.js versions for the web editor from npm's
 * data for the p5 package. Pre-releases (like 2.4.0-rc.6) and deprecated
 * versions are left out.
 */
export const getP5VersionsData = (
  packageData: NpmPackageData,
): P5VersionsData => {
  // "r1" is the npm tag for the last release of p5.js 1.x
  const { latest, r1 } = packageData["dist-tags"];

  const versions = Object.keys(packageData.versions)
    .filter((version) => /^\d+\.\d+\.\d+$/.test(version))
    .filter((version) => !packageData.versions[version].deprecated)
    .sort(newestFirst)
    .map((version) => {
      if (version === latest) return { version, label: "(Latest)" };
      if (version === r1) return { version, label: "(Not Maintained)" };
      return version;
    });

  return { latest, versions };
};
