#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {
  planYoutubePublicationHistoryArchive,
  readYoutubeDurableJson,
  serializeYoutubeDurableJson,
} from "./lib/youtube-durable-json.mjs";

const apply = process.argv.includes("--apply");
const registryPath = "config/youtube-published-videos.json";
const setIds = process.argv
  .filter((arg) => arg.startsWith("--set="))
  .flatMap((arg) => arg.slice("--set=".length).split(","))
  .map((s) => s.trim())
  .filter(Boolean);
const excludeSetIds = process.argv
  .filter((arg) => arg.startsWith("--exclude-set="))
  .flatMap((arg) => arg.slice("--exclude-set=".length).split(","))
  .map((s) => s.trim())
  .filter(Boolean);
const maxMbArg = process.argv.find((arg) => arg.startsWith("--max-archive-mb="));
const maxArchiveBytes = maxMbArg ? Math.floor(Number(maxMbArg.slice("--max-archive-mb=".length)) * 1024 * 1024) : 0;
if (maxMbArg) assert.ok(Number.isFinite(maxArchiveBytes) && maxArchiveBytes > 0, "Invalid --max-archive-mb value");
if (apply) assert.ok(process.argv.includes("--confirm=ARCHIVE_CLOSED_YOUTUBE_PUBLICATIONS"), "Explicit archive confirmation required");

const plan = planYoutubePublicationHistoryArchive(registryPath, { setIds, excludeSetIds, maxArchiveBytes });
const indexText = `${JSON.stringify(plan.nextRegistry)}\n`;
for (const text of [indexText, plan.historyText]) {
  assert.ok(Buffer.byteLength(text) <= 95 * 1024 * 1024, "Archive/index exceeds safe blob budget");
}
if (apply) {
  fs.mkdirSync(path.dirname(plan.historyPath), { recursive: true });
  if (fs.existsSync(plan.historyPath)) assert.equal(fs.readFileSync(plan.historyPath, "utf8"), plan.historyText);
  else fs.writeFileSync(plan.historyPath, plan.historyText, { flag: "wx" });
  const hydrated = { ...plan.registry, publicationArchives: plan.nextRegistry.publicationArchives };
  assert.equal(serializeYoutubeDurableJson(registryPath, hydrated), indexText);
  const temporary = `${registryPath}.archive-${process.pid}`;
  fs.writeFileSync(temporary, indexText, "utf8");
  fs.renameSync(temporary, registryPath);
  const readback = readYoutubeDurableJson(registryPath);
  assert.equal(readback.publications.length, plan.registry.publications.length);
}
console.log(JSON.stringify({
  mode: apply ? "apply" : "dry_run",
  totalPublications: plan.registry.publications.length,
  archivedCount: plan.reference.publicationCount,
  inlineRemainingCount: plan.nextRegistry.publications.length,
  historyPath: plan.historyPath,
  indexBytes: Buffer.byteLength(indexText),
  historyBytes: Buffer.byteLength(plan.historyText),
  providerCalls: 0,
  youtubeWrites: 0,
}, null, 2));
