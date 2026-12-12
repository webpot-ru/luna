import assert from "node:assert/strict";
import test from "node:test";

import {
  canAutoRerunThumbnailPersist,
  canonicalSupportForChannel,
  computeChannelCooldowns,
  inspectGithubRuns,
  selectBestCampaignWave,
  selectNextMultiDeckWave,
} from "./youtube-autopilot.mjs";

test("canonicalSupportForChannel maps multi-locale channels to canonical support codes", () => {
  assert.equal(canonicalSupportForChannel({ supportLangs: ["EN", "EN-GB"] }), "EN");
  assert.equal(canonicalSupportForChannel({ supportLangs: ["ES", "ES-419"] }), "ES-419");
  assert.equal(canonicalSupportForChannel({ supportLangs: ["PT", "PT-BR"] }), "PT-BR");
  assert.equal(canonicalSupportForChannel({ supportLangs: ["IT"] }), "IT");
});

test("inspectGithubRuns detects busy, failed, and idle states", () => {
  assert.equal(
    inspectGithubRuns([
      { workflowName: "YouTube Publication Campaign", status: "in_progress", conclusion: "" },
    ]).state,
    "busy",
  );
  assert.equal(
    inspectGithubRuns([
      { workflowName: "YouTube Publication Campaign", status: "completed", conclusion: "failure" },
    ]).state,
    "failed",
  );
  assert.equal(
    inspectGithubRuns([
      { workflowName: "YouTube Thumbnail Batch Set", status: "completed", conclusion: "cancelled" },
    ]).state,
    "failed",
  );
  assert.equal(
    inspectGithubRuns([
      { workflowName: "YouTube Publication Campaign", status: "completed", conclusion: "timed_out" },
    ]).state,
    "failed",
  );
  assert.equal(
    inspectGithubRuns([
      { workflowName: "YouTube Publication Campaign", status: "completed", conclusion: "success" },
      { workflowName: "YouTube Publication Campaign", status: "completed", conclusion: "failure" },
    ]).state,
    "idle",
  );
});

test("canAutoRerunThumbnailPersist triggers only when apply succeeded and persist failed/cancelled", () => {
  const run = { workflowName: "YouTube Thumbnail Batch Set", conclusion: "cancelled" };
  assert.equal(
    canAutoRerunThumbnailPersist(run, [
      { name: "apply", conclusion: "success" },
      { name: "persist-thumbnail-state", conclusion: "cancelled" },
    ]),
    true,
  );
  assert.equal(
    canAutoRerunThumbnailPersist(run, [
      { name: "apply", conclusion: "failure" },
      { name: "persist-thumbnail-state", conclusion: "cancelled" },
    ]),
    false,
  );
});

test("computeChannelCooldowns respects 24.1h rolling window across video and thumbnail timestamps", () => {
  const nowMs = Date.parse("2026-12-10T12:00:00.000Z");
  const cd = computeChannelCooldowns({
    ordPubs: [
      { supportLang: "IT", uploadedAt: "2026-12-09T11:00:00.000Z" }, // 25h ago -> free
      { supportLang: "PL", uploadedAt: "2026-12-09T10:00:00.000Z", thumbnailUploadedAt: "2026-12-10T01:00:00.000Z" }, // 11h ago -> busy
    ],
    polyPubs: [],
    nowMs,
    cooldownHours: 24.1,
  });
  assert.equal(cd.IT.free, true);
  assert.equal(cd.PL.free, false);
  assert(cd.PL.waitMinutes > 700);
});

test("selectBestCampaignWave combines confirmed and unconfirmed channels with matching polyglot count", () => {
  const channels = [
    { supportLangs: ["IT"], customThumbnailUploadAllowed: true },
    { supportLangs: ["PL"], customThumbnailUploadAllowed: true },
    { supportLangs: ["BG"], customThumbnailUploadAllowed: false },
    { supportLangs: ["BN"], customThumbnailUploadAllowed: false },
  ];
  const setId = "core_pronouns_people_basics_a1";
  const mkOrd = (lang, n) => Array.from({ length: n }, () => ({ setId, supportLang: lang }));
  const mkPoly = (lang, n) => Array.from({ length: n }, () => ({ setId, supportLang: lang }));

  const ordPubs = [...mkOrd("IT", 36), ...mkOrd("PL", 36), ...mkOrd("BG", 36), ...mkOrd("BN", 27)];
  const polyPubs = [...mkPoly("IT", 4), ...mkPoly("PL", 4), ...mkPoly("BG", 4), ...mkPoly("BN", 3)];
  const cooldowns = { IT: { free: true }, PL: { free: true }, BG: { free: true }, BN: { free: true } };

  const { wave } = selectBestCampaignWave({ channels, ordPubs, polyPubs, cooldowns, setId });
  assert.deepEqual(wave.supports, ["BG", "IT", "PL"]);
  assert.equal(wave.polyglotPerChannel, 0);
  assert.equal(wave.ordinaryPerChannel, 14);
  assert.equal(wave.ordinaryOverrides, "BG:10");
  assert.equal(wave.totalVideos, 38);
});

test("selectNextMultiDeckWave advances confirmed channels to deckQueue while unconfirmed wait on activeSetId", () => {
  const channels = [
    { supportLangs: ["EN"], customThumbnailUploadAllowed: true },
    { supportLangs: ["BG"], customThumbnailUploadAllowed: false },
  ];
  const mkOrd = (setId, lang, n) => Array.from({ length: n }, () => ({ setId, supportLang: lang }));
  const mkPoly = (setId, lang, n) => Array.from({ length: n }, () => ({ setId, supportLang: lang }));

  // EN finished deck18 and is free; BG still needs deck18 but is on cooldown.
  const ordPubs = [...mkOrd("deck18", "EN", 50), ...mkOrd("deck18", "BG", 40)];
  const polyPubs = [...mkPoly("deck18", "EN", 4), ...mkPoly("deck18", "BG", 4)];
  const cooldowns = { EN: { free: true }, BG: { free: false, waitMinutes: 120 } };
  const coverAssetsConfig = {
    manifests: [{ setId: "deck19", status: "approved", supports: ["EN"] }],
  };

  const res = selectNextMultiDeckWave({
    channels,
    ordPubs,
    polyPubs,
    cooldowns,
    setIds: ["deck18", "deck19"],
    coverAssetsConfig,
  });
  assert.equal(res.setId, "deck19");
  assert.deepEqual(res.wave.supports, ["EN"]);
  // Confirmed channels take all remaining Polyglot in one run (sibling state is merged by the polyglot workflow).
  assert.equal(res.wave.totalVideos, 54);
  assert.equal(res.wave.polyglotPerChannel, 4);
});

test("selectNextMultiDeckWave prefers the largest wave over a tiny tail of the earlier deck", () => {
  const channels = [
    { supportLangs: ["EN"], customThumbnailUploadAllowed: true },
    { supportLangs: ["RU"], customThumbnailUploadAllowed: true },
  ];
  const mk = (setId, lang, n) => Array.from({ length: n }, () => ({ setId, supportLang: lang }));
  // deck18: EN has only 1 Polyglot left (tiny tail); RU finished deck18. Both are free for deck19.
  const ordPubs = [...mk("deck18", "EN", 50), ...mk("deck18", "RU", 50)];
  const polyPubs = [...mk("deck18", "EN", 3), ...mk("deck18", "RU", 4)];
  const cooldowns = { EN: { free: true }, RU: { free: true } };
  const coverAssetsConfig = { manifests: [{ setId: "deck19", status: "approved", supports: ["EN", "RU"] }] };
  const res = selectNextMultiDeckWave({
    channels, ordPubs, polyPubs, cooldowns, setIds: ["deck18", "deck19"], coverAssetsConfig,
  });
  assert.equal(res.setId, "deck19");
  assert.equal(res.wave.totalVideos, 108);
});
