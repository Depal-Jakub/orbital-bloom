#!/usr/bin/env node

import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import {
  CATALOGUE_DISCLOSURE,
  FROZEN_CATALOGUE_EPOCH,
  constellations,
  syntheticCatalogue,
} from "../src/data/catalog.ts";
import { validateCatalogue } from "../src/lib/orbit/validation.ts";

const issues = validateCatalogue(
  syntheticCatalogue,
  constellations,
);
if (issues.length > 0) {
  for (const issue of issues) {
    process.stderr.write(`${issue.path}: ${issue.message}\n`);
  }
  process.exitCode = 1;
} else {
  const document = {
    schema: "orbital-bloom.synthetic-catalogue.v1",
    disclosure: CATALOGUE_DISCLOSURE,
    epoch: FROZEN_CATALOGUE_EPOCH,
    generatedDeterministically: true,
    constellationCount: constellations.length,
    objectCount: syntheticCatalogue.length,
    constellations,
    objects: syntheticCatalogue,
  };
  const json = `${JSON.stringify(document, null, 2)}\n`;
  const writeIndex = process.argv.indexOf("--write");

  if (process.argv.includes("--check")) {
    process.stdout.write(
      `Catalogue valid: ${syntheticCatalogue.length} frozen objects in ${constellations.length} constellations.\n`,
    );
  } else if (writeIndex >= 0) {
    const requestedPath = process.argv[writeIndex + 1];
    if (!requestedPath) {
      throw new Error(
        "Pass an explicit destination after --write.",
      );
    }
    const outputPath = resolve(process.cwd(), requestedPath);
    await writeFile(outputPath, json, "utf8");
    process.stdout.write(`Wrote ${outputPath}\n`);
  } else {
    process.stdout.write(json);
  }
}
