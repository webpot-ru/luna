#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { planYoutubeCalendarHistoryArchive, serializeYoutubeDurableJson } from "./lib/youtube-durable-json.mjs";

const apply = process.argv.includes("--apply");
const calendarPath = "config/youtube-publish-calendar.json";
const maxMbArg = process.argv.find((arg) => arg.startsWith("--max-archive-mb="));
const maxArchiveBytes = maxMbArg ? Math.floor(Number(maxMbArg.slice("--max-archive-mb=".length)) * 1024 * 1024) : 0;
if (maxMbArg) assert.ok(Number.isFinite(maxArchiveBytes) && maxArchiveBytes > 0, "Invalid --max-archive-mb value");
if (apply) assert.ok(process.argv.includes("--confirm=ARCHIVE_INACTIVE_YOUTUBE_CALENDAR_ROWS"), "Explicit archive confirmation required");
const plan = planYoutubeCalendarHistoryArchive(calendarPath, { maxArchiveBytes });
const indexText = `${JSON.stringify(plan.nextCalendar)}\n`;
for (const text of [indexText, plan.historyText]) assert.ok(Buffer.byteLength(text) <= 95 * 1024 * 1024, "Archive/index exceeds safe blob budget");
if (apply) {
  fs.mkdirSync(path.dirname(plan.historyPath), { recursive: true });
  if (fs.existsSync(plan.historyPath)) assert.equal(fs.readFileSync(plan.historyPath, "utf8"), plan.historyText);
  else fs.writeFileSync(plan.historyPath, plan.historyText, { flag: "wx" });
  const hydrated = { ...plan.calendar, calendarArchives: plan.nextCalendar.calendarArchives };
  assert.equal(serializeYoutubeDurableJson(calendarPath, hydrated), indexText);
  const temporary = `${calendarPath}.archive-${process.pid}`;
  fs.writeFileSync(temporary, indexText);
  fs.renameSync(temporary, calendarPath);
}
console.log(JSON.stringify({
  mode: apply ? "apply" : "dry_run",
  totalBefore: (plan.calendar.reservations || []).length,
  archivedCount: plan.reference.reservationCount,
  remainingCount: plan.nextCalendar.reservations.length,
  historyPath: plan.historyPath,
  indexBytes: Buffer.byteLength(indexText),
  historyBytes: Buffer.byteLength(plan.historyText),
  providerCalls: 0,
  youtubeWrites: 0,
}, null, 2));
