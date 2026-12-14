import assert from "node:assert/strict";
import test from "node:test";

import {
  canAutoRerunThumbnailPersist,
  canAutoResumePartialReconciliation,
  canonicalSupportForChannel,
  computeChannelCooldowns,
  inspectGithubRuns,
  selectBestCampaignWave,
  selectNextMultiDeckWave,
  selectNextPlaylistImageBatch,
  selectNextRecoveryWave,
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

test("selectBestCampaignWave excludes assignments claimed by reconciliation_required campaigns", () => {
  const channels = [{ supportLangs: ["DE"], customThumbnailUploadAllowed: true }];
  const setId = "deck18";
  const ordPubs = Array.from({ length: 50 }, (_, i) => ({ setId, supportLang: "DE", targetLang: `L${i}` }));
  const polyPubs = [
    { setId, supportLang: "DE", bundleKey: "b1" },
    { setId, supportLang: "DE", bundleKey: "b2" },
  ];
  const campaigns = [
    {
      campaignId: "yt-deck18-2026-12-10-abc",
      setId,
      status: "reconciliation_required",
      manifestHash: "a".repeat(64),
      finalizedAt: "2026-12-10T10:00:00Z",
      finalizeSummary: { completedCount: 0 },
      assignmentKeys: ["poly|b3", "poly|b4"],
      assignments: [
        { assignmentKey: "poly|b3", setId, supportLang: "DE", videoType: "polyglot", bundleKey: "b3", status: "claimed" },
        { assignmentKey: "poly|b4", setId, supportLang: "DE", videoType: "polyglot", bundleKey: "b4", status: "claimed" },
      ],
    },
  ];
  const { wave } = selectBestCampaignWave({
    channels,
    ordPubs,
    polyPubs,
    campaigns,
    cooldowns: { DE: { free: true } },
    setId,
  });
  assert.equal(wave, null);
});

test("selectNextRecoveryWave builds valid source-only fast-lane inputs for reconciliation_required tails", () => {
  const channels = [
    { supportLangs: ["DE"], customThumbnailUploadAllowed: true },
    { supportLangs: ["HY"], customThumbnailUploadAllowed: true },
  ];
  const campaigns = [
    {
      campaignId: "yt-deck19-2026-12-11-18e578e17f5c",
      setId: "deck19",
      status: "reconciliation_required",
      manifestHash: "b".repeat(64),
      finalizedAt: "2026-12-11T10:00:00Z",
      finalizeSummary: { completedCount: 1 },
      assignmentKeys: ["poly|de1", "poly|de2", "poly|hy1"],
      assignments: [
        { assignmentKey: "poly|de1", setId: "deck19", supportLang: "DE", videoType: "polyglot", bundleKey: "b1", status: "claimed" },
        { assignmentKey: "poly|de2", setId: "deck19", supportLang: "DE", videoType: "polyglot", bundleKey: "b2", status: "claimed" },
        { assignmentKey: "poly|hy1", setId: "deck19", supportLang: "HY", videoType: "polyglot", bundleKey: "b1", status: "claimed" },
      ],
    },
  ];
  // Only DE is off cooldown -> partial recovery with explicit keys
  const partial = selectNextRecoveryWave({
    channels,
    campaigns,
    cooldowns: { DE: { free: true }, HY: { free: false, waitMinutes: 60 } },
    setIds: ["deck18", "deck19"],
  });
  assert.equal(partial.setId, "deck19");
  assert.deepEqual(partial.wave.supports, ["DE"]);
  assert.equal(partial.wave.totalVideos, 2);
  assert.equal(partial.wave.inputs.recovery_source_campaign_id, "yt-deck19-2026-12-11-18e578e17f5c");
  assert.deepEqual(JSON.parse(partial.wave.inputs.recovery_assignment_keys), ["poly|de1", "poly|de2"]);

  // Both off cooldown -> full recovery with empty recovery_assignment_keys
  const full = selectNextRecoveryWave({
    channels,
    campaigns,
    cooldowns: { DE: { free: true }, HY: { free: true } },
    setIds: ["deck18", "deck19"],
  });
  assert.equal(full.wave.totalVideos, 3);
  assert.equal(full.wave.inputs.recovery_assignment_keys, "");
});

test("selectNextMultiDeckWave advances unconfirmed channels to deckQueue once earlier deck is complete", () => {
  const channels = [
    { supportLangs: ["BG"], customThumbnailUploadAllowed: false },
    { supportLangs: ["ET"], customThumbnailUploadAllowed: false },
  ];
  const mk = (setId, lang, n) => Array.from({ length: n }, () => ({ setId, supportLang: lang }));
  // BG finished deck18 (50+4) -> advances to deck19 without needing custom covers; ET still has 40+4 -> stays on deck18.
  const ordPubs = [...mk("deck18", "BG", 50), ...mk("deck18", "ET", 40)];
  const polyPubs = [...mk("deck18", "BG", 4), ...mk("deck18", "ET", 4)];
  const cooldowns = { BG: { free: true }, ET: { free: false, waitMinutes: 120 } };
  const res = selectNextMultiDeckWave({
    channels,
    ordPubs,
    polyPubs,
    cooldowns,
    setIds: ["deck18", "deck19"],
    coverAssetsConfig: { manifests: [] },
  });
  assert.equal(res.setId, "deck19");
  assert.deepEqual(res.wave.supports, ["BG"]);
  assert.equal(res.wave.totalVideos, 10);
});

test("confirmed channels use remaining 24h video budget while standalone thumbnail batches enforce full cooldown", () => {
  const channels = [
    { supportLangs: ["EN"], customThumbnailUploadAllowed: true },
    { supportLangs: ["NL"], customThumbnailUploadAllowed: true },
  ];
  const setId = "deck19";
  const ordPubs = Array.from({ length: 50 }, (_, i) => ({ setId, supportLang: "EN", targetLang: `L${i}` }));
  const polyPubs = [{ setId, supportLang: "EN", bundleKey: "b1" }];
  // EN uploaded 1 video in last 24h (99 slots left) -> eligible for remaining 3 polyglots;
  // NL had a standalone thumbnail batch -> blocked until cooldown expires.
  const cooldowns = {
    EN: { free: false, waitMinutes: 600, uploadedInWindow: 1, standaloneThumbInWindow: false },
    NL: { free: false, waitMinutes: 600, uploadedInWindow: 0, standaloneThumbInWindow: true },
  };
  const { wave } = selectBestCampaignWave({ channels, ordPubs, polyPubs, cooldowns, setId });
  assert.deepEqual(wave.supports, ["EN"]);
  assert.equal(wave.polyglotPerChannel, 3);
  assert.equal(wave.totalVideos, 3);
});

test("inspectGithubRuns watches YouTube Playlist Image Batch Set workflow", () => {
  assert.equal(
    inspectGithubRuns([
      { workflowName: "YouTube Playlist Image Batch Set", status: "in_progress", conclusion: "" },
    ]).state,
    "busy",
  );
});

test("selectNextPlaylistImageBatch picks first route manifest with un-uploaded playlists", () => {
  const res = selectNextPlaylistImageBatch({
    repoDir: process.cwd(),
    config: {
      playlistImageQueue: [
        {
          manifest: "data/youtube-playlist-covers/nl-cs-square-closeout-20261206/manifest.json",
          route: "youtube-2",
          supports: "CS,NL",
        },
      ],
    },
    ordPlaylists: [],
    polyPlaylists: [],
    validate: false,
  });
  assert.equal(res.route, "youtube-2");
  assert.equal(res.playlistCount, 115);
});

test("canAutoResumePartialReconciliation allows 1 clean partial-success recovery and blocks loops or integrity errors", () => {
  const failedRun = {
    workflowName: "YouTube Publication Campaign",
    conclusion: "failure",
    updatedAt: "2026-12-11T14:35:00.000Z",
  };
  const cleanCampaign = {
    status: "reconciliation_required",
    finalizedAt: "2026-12-11T14:33:05.000Z",
    finalizeSummary: {
      completedCount: 510,
      duplicateAssignmentCount: 0,
      duplicateVideoIdCount: 0,
      unexpectedPublicationCount: 0,
      receiptErrorCount: 0,
    },
  };
  assert.equal(
    canAutoResumePartialReconciliation({
      failedRun,
      previousCompletedRun: { conclusion: "success" },
      campaigns: [cleanCampaign],
    }),
    true,
  );
  // Two failures in a row -> pause
  assert.equal(
    canAutoResumePartialReconciliation({
      failedRun,
      previousCompletedRun: { conclusion: "failure" },
      campaigns: [cleanCampaign],
    }),
    false,
  );
  // Zero completed uploads -> pause
  assert.equal(
    canAutoResumePartialReconciliation({
      failedRun,
      previousCompletedRun: { conclusion: "success" },
      campaigns: [{ ...cleanCampaign, finalizeSummary: { ...cleanCampaign.finalizeSummary, completedCount: 0 } }],
    }),
    false,
  );
  // Transient job receipt errors (e.g. Edge TTS 429 on a few channels) still auto-resume when integrity is clean
  assert.equal(
    canAutoResumePartialReconciliation({
      failedRun,
      previousCompletedRun: { conclusion: "success" },
      campaigns: [{ ...cleanCampaign, finalizeSummary: { ...cleanCampaign.finalizeSummary, receiptErrorCount: 3 } }],
    }),
    true,
  );
  // Integrity error -> pause
  assert.equal(
    canAutoResumePartialReconciliation({
      failedRun,
      previousCompletedRun: { conclusion: "success" },
      campaigns: [{ ...cleanCampaign, finalizeSummary: { ...cleanCampaign.finalizeSummary, duplicateVideoIdCount: 1 } }],
    }),
    false,
  );
});

test("selectBestCampaignWave never mixes wantOrd=0 channels into ordinary waves (no :0 override)", () => {
  const channels = [
    { key: "az", supportLangs: ["AZ"], customThumbnailUploadAllowed: true },
    { key: "de", supportLangs: ["DE"], customThumbnailUploadAllowed: true },
    { key: "fr", supportLangs: ["FR"], customThumbnailUploadAllowed: true },
  ];
  // AZ has 47 remaining (4 poly + 43 ord), FR has 54 remaining (4 poly + 50 ord),
  // DE has 4 remaining (4 poly + 0 ord) -> DE must NOT be bundled with AZ/FR as DE:0.
  const cooldowns = {
    AZ: { free: false, waitMinutes: 60, uploadedInWindow: 53 },
    DE: { free: false, waitMinutes: 60, uploadedInWindow: 96 },
    FR: { free: false, waitMinutes: 60, uploadedInWindow: 46 },
  };
  const res = selectBestCampaignWave({
    channels,
    ordPubs: [],
    polyPubs: [],
    cooldowns,
    setId: "core_time_days_a1_a2",
    confirmedDailyLimit: 100,
  });
  assert.ok(res.wave);
  assert.deepEqual(res.wave.supports, ["AZ", "FR"]);
  assert.equal(res.wave.ordinaryPerChannel, 50);
  assert.equal(res.wave.ordinaryOverrides, "AZ:43");
  assert.equal(res.wave.polyglotPerChannel, 4);

  // When only DE (wantOrd=0, wantPoly=4) is eligible, it forms a clean polyglot-only wave with empty overrides.
  const polyOnly = selectBestCampaignWave({
    channels: [channels[1]],
    ordPubs: [],
    polyPubs: [],
    cooldowns,
    setId: "core_time_days_a1_a2",
    confirmedDailyLimit: 100,
  });
  assert.ok(polyOnly.wave);
  assert.deepEqual(polyOnly.wave.supports, ["DE"]);
  assert.equal(polyOnly.wave.ordinaryPerChannel, 0);
  assert.equal(polyOnly.wave.ordinaryOverrides, "");
  assert.equal(polyOnly.wave.polyglotPerChannel, 4);
});
