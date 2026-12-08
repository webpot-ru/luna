import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  planYoutubeCalendarHistoryArchive,
  planYoutubePublicationHistoryArchive,
  readYoutubeDurableJson,
  serializeYoutubeDurableJson,
} from "./youtube-durable-json.mjs";
const value = { campaigns: [{ assignmentKey: "keep", youtubeVideoId: "keep", title: "Հայերեն 日本語", status: "upload_accepted" }] };
const text = serializeYoutubeDurableJson("config/youtube-publication-campaigns.json", value);
assert.deepEqual(JSON.parse(text), value);
assert.equal(text, `${JSON.stringify(value)}\n`);
assert.equal(serializeYoutubeDurableJson("plan.json", value), `${JSON.stringify(value, null, 2)}\n`);
const bytes = Buffer.byteLength(text);
assert.equal(serializeYoutubeDurableJson("youtube-publication-campaigns.json", value, bytes), text);
assert.throws(() => serializeYoutubeDurableJson("youtube-publication-campaigns.json", value, bytes - 1), /safe GitHub blob budget/);
assert.throws(() => serializeYoutubeDurableJson("calendar.json", value, 1), /safe GitHub blob budget/);
const calendarPath = "config/youtube-publish-calendar.json";
const calendar = { reservations: [{ assignmentKey: "keep", youtubeVideoId: "keep", status: "scheduled" }] };
const calendarText = `${JSON.stringify(calendar)}\n`;
assert.equal(serializeYoutubeDurableJson(calendarPath, calendar), calendarText);
assert.deepEqual(JSON.parse(calendarText), calendar);
assert.throws(() => serializeYoutubeDurableJson(calendarPath, calendar, Buffer.byteLength(calendarText) - 1), /safe GitHub blob budget/);
const pubPath = "config/youtube-published-videos.json";
const pub = { publications: [{ youtubeVideoId: "vid-1", setId: "deck1" }] };
assert.equal(serializeYoutubeDurableJson(pubPath, pub), `${JSON.stringify(pub)}\n`);
fs.mkdirSync("scratch", { recursive: true });
const calRoot = fs.mkdtempSync("scratch/calendar-archive-test-");
const tmpCal = path.join(calRoot, "youtube-publish-calendar.json");
const activeRow = { channelKey: "en", publishAt: "2026-12-10T10:00:00Z", status: "campaign_claimed" };
const supRow = { channelKey: "en", publishAt: "2026-07-10T10:00:00Z", status: "superseded_partial_recovery" };
const cancelRow = { channelKey: "ru", publishAt: "2026-07-11T10:00:00Z", status: "cancelled_no_upload" };
fs.writeFileSync(tmpCal, `${JSON.stringify({ schemaVersion: 1, reservations: [activeRow, supRow, cancelRow] })}\n`);
const calPlan = planYoutubeCalendarHistoryArchive(tmpCal);
assert.deepEqual(JSON.parse(calPlan.historyText).reservations, [supRow, cancelRow]);
assert.deepEqual(calPlan.nextCalendar.reservations, [activeRow]);
assert.equal(calPlan.reference.reservationCount, 2);
const boundedCalPlan = planYoutubeCalendarHistoryArchive(tmpCal, { maxArchiveBytes: 120 });
assert.equal(boundedCalPlan.reference.reservationCount, 1);
assert.equal(boundedCalPlan.nextCalendar.reservations.length, 2);
fs.mkdirSync(path.dirname(calPlan.historyPath), { recursive: true });
fs.writeFileSync(calPlan.historyPath, calPlan.historyText);
fs.writeFileSync(tmpCal, `${JSON.stringify(calPlan.nextCalendar)}\n`);
const hydratedCal = readYoutubeDurableJson(tmpCal);
assert.equal(hydratedCal.reservations.length, 3);
const newActiveRow = { channelKey: "de", publishAt: "2026-12-11T10:00:00Z", status: "campaign_claimed" };
const dehydratedText = serializeYoutubeDurableJson(tmpCal, { ...hydratedCal, reservations: [...hydratedCal.reservations, newActiveRow] });
const dehydratedCal = JSON.parse(dehydratedText);
assert.deepEqual(dehydratedCal.reservations, [activeRow, newActiveRow]);
fs.writeFileSync(tmpCal, dehydratedText);
assert.equal(readYoutubeDurableJson(tmpCal).reservations.length, 4);
const canonicalCal = readYoutubeDurableJson("config/youtube-publish-calendar.json");
const detachedCalDir = fs.mkdtempSync(path.join(os.tmpdir(), "calendar-artifact-fallback-"));
const detachedCal = path.join(detachedCalDir, "youtube-publish-calendar.json");
fs.writeFileSync(detachedCal, JSON.stringify({
  schemaVersion: 1,
  calendarArchives: canonicalCal.calendarArchives,
  reservations: [activeRow],
}));
assert.equal(readYoutubeDurableJson(detachedCal).reservations.length, canonicalCal.calendarArchives.reduce((s, r) => s + r.reservationCount, 0) + 1);

const pubRoot = fs.mkdtempSync("scratch/published-archive-test-");
const tmpPub = path.join(pubRoot, "youtube-published-videos.json");
const oldPub1 = { setId: "deck1", supportLang: "HY", targetLang: "EN", youtubeVideoId: "vid-old-1", thumbnailSet: false };
const oldPub2 = { setId: "deck2", supportLang: "DE", targetLang: "FR", youtubeVideoId: "vid-old-2", thumbnailSet: true };
const activePub = { setId: "deck18", supportLang: "EN", targetLang: "ES", youtubeVideoId: "vid-active-1", thumbnailSet: true };
fs.writeFileSync(tmpPub, `${JSON.stringify({ schemaVersion: 1, publications: [oldPub1, oldPub2, activePub] })}\n`);
const pubPlan = planYoutubePublicationHistoryArchive(tmpPub, { excludeSetIds: ["deck18"] });
assert.equal(pubPlan.reference.publicationCount, 2);
assert.deepEqual(pubPlan.nextRegistry.publications, [activePub]);
fs.mkdirSync(path.dirname(pubPlan.historyPath), { recursive: true });
fs.writeFileSync(pubPlan.historyPath, pubPlan.historyText);
fs.writeFileSync(tmpPub, `${JSON.stringify(pubPlan.nextRegistry)}\n`);
const hydratedPub = readYoutubeDurableJson(tmpPub);
assert.equal(hydratedPub.publications.length, 3);
const updatedOldPub1 = { ...oldPub1, thumbnailSet: true };
const newActivePub = { setId: "deck18", supportLang: "RU", targetLang: "JA", youtubeVideoId: "vid-active-2", thumbnailSet: true };
const dehydratedPubText = serializeYoutubeDurableJson(tmpPub, {
  ...hydratedPub,
  publications: [updatedOldPub1, oldPub2, activePub, newActivePub],
});
const dehydratedPub = JSON.parse(dehydratedPubText);
assert.deepEqual(dehydratedPub.publications, [updatedOldPub1, activePub, newActivePub]);
fs.writeFileSync(tmpPub, dehydratedPubText);
const readbackPub = readYoutubeDurableJson(tmpPub);
assert.equal(readbackPub.publications.length, 4);
assert.equal(readbackPub.publications.find((r) => r.youtubeVideoId === "vid-old-1")?.thumbnailSet, true);
console.log("youtube durable JSON tests passed");
