import path from "path";
import { cloneLibraryRepo, p5RepoUrl, repoRootPath, writeFile } from "./utils";
import { readFile } from "fs/promises";
import { getP5VersionsData, type NpmPackageData } from "./p5-versions-data";
import { p5SoundVersion } from "../globals/p5-version";

/* Where to clone the repo to */
const clonedRepoPath = path.join(repoRootPath, "in", "p5.js");

const outputFile = path.join(repoRootPath, "src", "globals", "p5-version.ts");

/* Served at p5js.org/reference/p5-versions.json for the web editor */
const versionsOutputFile = path.join(
  repoRootPath,
  "public",
  "reference",
  "p5-versions.json",
);

const outputString = (version: string) =>
  `export const p5Version = "${version}" as const;
export const p5SoundVersion = "${p5SoundVersion}" as const;\n`;

const run = async () => {
  console.log("Reading latest p5 version to update config...");

  await cloneLibraryRepo(clonedRepoPath, p5RepoUrl, "stable");

  // read version from package.json
  const packageConfigContents = await readFile(
    path.join(clonedRepoPath, "package.json"),
    "utf8",
  );
  const newP5Version = JSON.parse(packageConfigContents)["version"] as string;

  // read all released versions from npm
  const response = await fetch("https://registry.npmjs.org/p5");
  if (!response.ok) {
    throw new Error(`Could not read p5 versions from npm: ${response.status}`);
  }
  const versionsData = getP5VersionsData(
    (await response.json()) as NpmPackageData,
  );

  // write to ts file
  await writeFile(outputFile, outputString(newP5Version));

  // write to json file
  await writeFile(
    versionsOutputFile,
    `${JSON.stringify(versionsData, null, 2)}\n`,
  );

  console.log("Done!");
};

run();
