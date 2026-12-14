#!/usr/bin/env node
/**
 * Local macOS autopilot dispatcher for LunaCards YouTube campaigns & thumbnail batches.
 * Runs via launchd/cron with 0 AI token cost, respects 24h per-channel rolling windows,
 * prevents concurrent main writers, validates guardrails locally before dispatching,
 * and pauses with a macOS notification if any GitHub Actions run fails.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

import { readYoutubeDurableJson } from "./lib/youtube-durable-json.mjs";
import { authorizeFastLane } from "./youtube-fast-lane.mjs";

const WATCHED_WORKFLOWS = new Set([
  "YouTube Publication Fast Lane (experimental)",
  "YouTube Publication Campaign",
  "YouTube Thumbnail Batch Set",
  "YouTube Playlist Image Batch Set",
]);

const LAUNCHD_LABEL = "com.lunacards.youtube-autopilot";

const ACTIVE_CAMPAIGN_STATUSES = new Set([
  "claimed",
  "dispatching",
  "dispatched",
  "running",
  "upload_accepted",
  "reconciliation_required",
]);

const RELEASED_ASSIGNMENT_STATUSES = new Set([
  "superseded_partial_recovery",
  "superseded_integrated_plan",
]);

function parseArgs(argv) {
  const opts = {
    mode: "dry-run",
    configPath: "config/youtube-autopilot.json",
    noFetch: false,
    json: false,
    intervalSec: 1200,
  };
  for (const arg of argv) {
    if (arg === "--apply") opts.mode = "apply";
    else if (arg === "--dry-run") opts.mode = "dry-run";
    else if (arg === "--install-launchd") opts.mode = "install-launchd";
    else if (arg === "--uninstall-launchd") opts.mode = "uninstall-launchd";
    else if (arg === "--no-fetch") opts.noFetch = true;
    else if (arg === "--ack-failure") opts.ackFailure = true;
    else if (arg === "--json") opts.json = true;
    else if (arg.startsWith("--config=")) opts.configPath = arg.slice("--config=".length);
    else if (arg.startsWith("--interval=")) opts.intervalSec = Number(arg.slice("--interval=".length));
    else if (arg === "--help" || arg === "-h") opts.mode = "help";
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

function notifyMac(title, message, enabled = true) {
  if (!enabled || process.platform !== "darwin") return;
  try {
    const safeTitle = String(title).replace(/["\\]/g, " ");
    const safeMsg = String(message).replace(/["\\]/g, " ");
    execFileSync("osascript", ["-e", `display notification "${safeMsg}" with title "${safeTitle}"`], {
      stdio: "ignore",
      timeout: 5000,
    });
  } catch {
    // Notification failure must never abort autopilot
  }
}

function appendLog(repoDir, entry) {
  const logDir = path.join(repoDir, ".local");
  fs.mkdirSync(logDir, { recursive: true });
  const line = `[${new Date().toISOString()}] ${typeof entry === "string" ? entry : JSON.stringify(entry)}\n`;
  fs.appendFileSync(path.join(logDir, "youtube-autopilot.log"), line);
}

function execText(cmd, args, cwd) {
  return execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

export function computeChannelCooldowns({ ordPubs, polyPubs, nowMs, cooldownHours = 24.1 }) {
  const cooldownMs = cooldownHours * 3600 * 1000;
  const windowStartMs = nowMs - cooldownMs;
  const lastActivityBySupport = new Map();
  const uploadedCountBySupport = new Map();
  const standaloneThumbBySupport = new Map();

  const recordRow = (row) => {
    const support = row?.supportLang;
    if (!support) return;
    const upMs = row.uploadedAt ? Date.parse(row.uploadedAt) : NaN;
    const thMs = row.thumbnailUploadedAt ? Date.parse(row.thumbnailUploadedAt) : NaN;
    if (Number.isFinite(upMs)) {
      if (upMs > (lastActivityBySupport.get(support) || 0)) lastActivityBySupport.set(support, upMs);
      if (upMs >= windowStartMs) {
        uploadedCountBySupport.set(support, (uploadedCountBySupport.get(support) || 0) + 1);
      }
    }
    if (Number.isFinite(thMs)) {
      if (thMs > (lastActivityBySupport.get(support) || 0)) lastActivityBySupport.set(support, thMs);
      if (thMs >= windowStartMs && (!Number.isFinite(upMs) || Math.abs(thMs - upMs) > 3600_000)) {
        standaloneThumbBySupport.set(support, true);
      }
    }
  };

  for (const row of ordPubs || []) recordRow(row);
  for (const row of polyPubs || []) recordRow(row);

  const result = {};
  for (const [support, lastMs] of lastActivityBySupport.entries()) {
    const opensAtMs = lastMs + cooldownMs;
    result[support] = {
      lastActivityAt: new Date(lastMs).toISOString(),
      opensAt: new Date(opensAtMs).toISOString(),
      free: nowMs >= opensAtMs,
      waitMinutes: nowMs >= opensAtMs ? 0 : Math.ceil((opensAtMs - nowMs) / 60000),
      uploadedInWindow: uploadedCountBySupport.get(support) || 0,
      standaloneThumbInWindow: Boolean(standaloneThumbBySupport.get(support)),
    };
  }
  return result;
}

export function canonicalSupportForChannel(ch) {
  const langs = ch?.supportLangs || [];
  if (langs.includes("ES-419")) return "ES-419";
  if (langs.includes("PT-BR")) return "PT-BR";
  if (langs.includes("EN")) return "EN";
  return langs[0] || "";
}

export function countActiveClaimedAssignments({ campaigns = [], ordPubs = [], polyPubs = [], setId }) {
  const ordPubKeys = new Set();
  const polyPubKeys = new Set();
  for (const row of ordPubs || []) {
    if (row.setId !== setId || (row.publicationStatus || "").includes("deleted")) continue;
    if (row.supportLang && row.targetLang) ordPubKeys.add(`${row.supportLang}|${row.targetLang}`);
  }
  for (const row of polyPubs || []) {
    if (row.setId !== setId || (row.publicationStatus || "").includes("deleted")) continue;
    if (row.supportLang && row.bundleKey) polyPubKeys.add(`${row.supportLang}|${row.bundleKey}`);
  }

  const seenKeys = new Set();
  const ordClaimed = new Map();
  const polyClaimed = new Map();
  for (const campaign of campaigns || []) {
    if (campaign.setId !== setId) continue;
    if (!ACTIVE_CAMPAIGN_STATUSES.has(String(campaign.status || "").toLowerCase())) continue;
    for (const row of campaign.assignments || []) {
      const status = String(row.status || "").toLowerCase();
      if (RELEASED_ASSIGNMENT_STATUSES.has(status)) continue;
      if (row.youtubeVideoId || row.videoId || row.youtubeVideoUrl) continue;
      const key = row.assignmentKey || `${row.videoType}|${row.supportLang}|${row.bundleKey || row.targetLang}`;
      if (seenKeys.has(key)) continue;
      if (row.videoType === "polyglot") {
        if (row.bundleKey && polyPubKeys.has(`${row.supportLang}|${row.bundleKey}`)) continue;
        seenKeys.add(key);
        polyClaimed.set(row.supportLang, (polyClaimed.get(row.supportLang) || 0) + 1);
      } else {
        if (row.targetLang && ordPubKeys.has(`${row.supportLang}|${row.targetLang}`)) continue;
        seenKeys.add(key);
        ordClaimed.set(row.supportLang, (ordClaimed.get(row.supportLang) || 0) + 1);
      }
    }
  }
  return { ordClaimed, polyClaimed };
}

export function selectBestCampaignWave({
  channels,
  ordPubs,
  polyPubs,
  campaigns = [],
  cooldowns,
  setId,
  expectedOrdinaryPerDeck = 50,
  expectedPolyglotPerDeck = 4,
  unconfirmedDailyLimit = 10,
  confirmedDailyLimit = 100,
}) {
  const ordDone = new Map();
  const polyDone = new Map();
  for (const row of ordPubs || []) {
    if (row.setId !== setId) continue;
    if ((row.publicationStatus || "").includes("deleted")) continue;
    ordDone.set(row.supportLang, (ordDone.get(row.supportLang) || 0) + 1);
  }
  for (const row of polyPubs || []) {
    if (row.setId !== setId) continue;
    if ((row.publicationStatus || "").includes("deleted")) continue;
    polyDone.set(row.supportLang, (polyDone.get(row.supportLang) || 0) + 1);
  }
  const { ordClaimed, polyClaimed } = countActiveClaimedAssignments({ campaigns, ordPubs, polyPubs, setId });

  const candidates = [];
  const waiting = [];

  for (const ch of channels || []) {
    const support = canonicalSupportForChannel(ch);
    if (!support) continue;
    const allLangs = ch.supportLangs || [support];
    const doneOrd = allLangs.reduce((sum, l) => sum + (ordDone.get(l) || 0), 0);
    const donePoly = allLangs.reduce((sum, l) => sum + (polyDone.get(l) || 0), 0);
    const claimedOrd = allLangs.reduce((sum, l) => sum + (ordClaimed.get(l) || 0), 0);
    const claimedPoly = allLangs.reduce((sum, l) => sum + (polyClaimed.get(l) || 0), 0);
    const ordLeft = Math.max(0, expectedOrdinaryPerDeck - doneOrd - claimedOrd);
    const polyLeft = Math.max(0, expectedPolyglotPerDeck - donePoly - claimedPoly);
    if (ordLeft === 0 && polyLeft === 0) continue;

    let cd = { free: true, waitMinutes: 0, opensAt: null, uploadedInWindow: 0, standaloneThumbInWindow: false };
    let usedInWindow = 0;
    let hasStandaloneThumb = false;
    for (const l of allLangs) {
      const c = cooldowns[l];
      if (!c) continue;
      if (!c.free && c.waitMinutes > cd.waitMinutes) cd = c;
      usedInWindow += c.uploadedInWindow ?? (c.free ? 0 : confirmedDailyLimit);
      if (c.standaloneThumbInWindow) hasStandaloneThumb = true;
    }
    const confirmed = ch.customThumbnailUploadAllowed === true;

    let wantPoly = 0;
    let wantOrd = 0;
    let eligibleNow = cd.free;
    if (confirmed) {
      // Confirmed channels have a rolling 24h budget (default 100 videos/day with inline thumbnails),
      // except after a standalone thumbnail-only batch where we wait for the full cooldown window.
      const remainingBudget = hasStandaloneThumb
        ? 0
        : (cd.free ? confirmedDailyLimit : Math.max(0, confirmedDailyLimit - usedInWindow));
      eligibleNow = remainingBudget > 0;
      wantPoly = Math.min(polyLeft, remainingBudget);
      wantOrd = Math.min(ordLeft, Math.max(0, remainingBudget - wantPoly));
    } else {
      wantPoly = Math.min(1, polyLeft);
      wantOrd = Math.min(ordLeft, Math.max(0, unconfirmedDailyLimit - wantPoly));
    }

    if (wantOrd === 0 && wantPoly === 0) continue;

    if (!eligibleNow) {
      waiting.push({ support, confirmed, ordLeft, polyLeft, wantOrd, wantPoly, opensAt: cd.opensAt, waitMinutes: cd.waitMinutes });
      continue;
    }

    candidates.push({ support, confirmed, ordLeft, polyLeft, wantOrd, wantPoly });
  }

  if (candidates.length === 0) {
    return { wave: null, waiting };
  }

  // Group by (wantPoly, hasOrd) because fast-lane requires a uniform campaign_polyglot_per_channel
  // AND rejects :0 in campaign_ordinary_count_overrides (ordinary overrides must be within 1..50).
  const groups = new Map();
  for (const c of candidates) {
    const key = `${c.wantPoly}|${c.wantOrd > 0 ? 1 : 0}`;
    const entry = groups.get(key) || { polyCount: c.wantPoly, list: [] };
    entry.list.push(c);
    groups.set(key, entry);
  }

  let bestGroup = null;
  let bestScore = -1;
  for (const { polyCount, list } of groups.values()) {
    const totalVideos = list.reduce((sum, x) => sum + x.wantOrd + x.wantPoly, 0);
    // Slight preference for closing polyglots/larger waves first.
    const score = totalVideos * 10 + polyCount;
    if (score > bestScore) {
      bestScore = score;
      bestGroup = { polyCount, list, totalVideos };
    }
  }

  const sorted = [...bestGroup.list].sort((a, b) => a.support.localeCompare(b.support));
  const maxOrd = Math.max(...sorted.map((x) => x.wantOrd));
  const overrides = sorted
    .filter((x) => x.wantOrd !== maxOrd)
    .map((x) => `${x.support}:${x.wantOrd}`)
    .join(",");

  const inputs = {
    set_id: setId,
    targets: "",
    max_pages: "100",
    persist_snapshot: "false",
    audit_routes: "ALL",
    audit_supports: "",
    campaign_ordinary_per_channel: String(maxOrd),
    campaign_ordinary_count_overrides: overrides,
    campaign_polyglot_per_channel: String(bestGroup.polyCount),
    campaign_supports: sorted.map((x) => x.support).join(","),
    campaign_schedule_start_date: "",
    claim_campaign: "true",
    claim_target_branch: "main",
    claim_confirm: "CLAIM_YOUTUBE_PUBLICATION_CAMPAIGN",
    fast_apply: "true",
    fast_stop_on_403_or_429: "channel",
    recovery_metadata_run_id: "",
    edge_tts_retry_429: "true",
    expected_assignment_count: String(bestGroup.totalVideos),
    fast_confirm_apply: "APPLY_YOUTUBE_PUBLICATION_CAMPAIGN",
    fast_confirm_metadata: "USE_OPENAI_METADATA",
    recovery_source_campaign_id: "",
    recovery_source_manifest_hash: "",
    recovery_assignment_keys: "",
    reuse_control_run_id: "",
  };

  authorizeFastLane({ inputs }, "refs/heads/main");

  return {
    wave: {
      supports: sorted.map((x) => x.support),
      totalVideos: bestGroup.totalVideos,
      ordinaryPerChannel: maxOrd,
      ordinaryOverrides: overrides,
      polyglotPerChannel: bestGroup.polyCount,
      inputs,
    },
    waiting,
  };
}

export function approvedSupportsForSet(coverAssetsConfig, setId) {
  const covered = new Set();
  for (const m of coverAssetsConfig?.manifests || []) {
    if (m.setId !== setId || m.status !== "approved") continue;
    for (const s of m.supports || []) covered.add(s);
  }
  return covered;
}

export function selectNextRecoveryWave({
  channels,
  campaigns = [],
  ordPubs = [],
  polyPubs = [],
  cooldowns = {},
  setIds = [],
  unconfirmedDailyLimit = 10,
  confirmedDailyLimit = 100,
}) {
  const allowedSets = new Set((setIds || []).filter(Boolean));
  const channelBySupport = new Map();
  for (const ch of channels || []) {
    const canonical = canonicalSupportForChannel(ch);
    if (!canonical) continue;
    const info = {
      support: canonical,
      confirmed: ch.customThumbnailUploadAllowed === true,
      allLangs: ch.supportLangs || [canonical],
    };
    for (const l of info.allLangs) channelBySupport.set(l, info);
  }

  const ordPubKeys = new Set();
  for (const row of ordPubs || []) {
    if ((row.publicationStatus || "").includes("deleted")) continue;
    if (row.setId && row.supportLang && row.targetLang) ordPubKeys.add(`${row.setId}|${row.supportLang}|${row.targetLang}`);
  }
  const polyPubKeys = new Set();
  for (const row of polyPubs || []) {
    if ((row.publicationStatus || "").includes("deleted")) continue;
    if (row.setId && row.supportLang && row.bundleKey) polyPubKeys.add(`${row.setId}|${row.supportLang}|${row.bundleKey}`);
  }

  let best = null;
  for (const campaign of campaigns || []) {
    if (String(campaign.status || "").toLowerCase() !== "reconciliation_required") continue;
    if (allowedSets.size > 0 && !allowedSets.has(campaign.setId)) continue;
    if (!campaign.finalizedAt || !campaign.finalizeSummary || !campaign.manifestHash) continue;

    const activeKeys = new Set(campaign.assignmentKeys || []);
    const allMissing = (campaign.assignments || []).filter((r) => {
      if (r.youtubeVideoId || r.videoId || r.youtubeVideoUrl) return false;
      if (!activeKeys.has(r.assignmentKey)) return false;
      if (String(r.status || "").includes("superseded")) return false;
      if (r.videoType === "polyglot") {
        if (r.bundleKey && polyPubKeys.has(`${r.setId}|${r.supportLang}|${r.bundleKey}`)) return false;
      } else {
        if (r.targetLang && ordPubKeys.has(`${r.setId}|${r.supportLang}|${r.targetLang}`)) return false;
      }
      return true;
    });
    if (allMissing.length === 0) continue;

    const selected = [];
    const perSupportCount = new Map();
    for (const row of allMissing) {
      const chInfo = channelBySupport.get(row.supportLang);
      if (!chInfo) continue;
      let free = true;
      let usedInWindow = 0;
      let hasStandaloneThumb = false;
      for (const l of chInfo.allLangs) {
        const c = cooldowns[l];
        if (!c) continue;
        if (!c.free) free = false;
        usedInWindow += c.uploadedInWindow ?? (c.free ? 0 : confirmedDailyLimit);
        if (c.standaloneThumbInWindow) hasStandaloneThumb = true;
      }
      const limit = chInfo.confirmed
        ? (hasStandaloneThumb ? 0 : (free ? confirmedDailyLimit : Math.max(0, confirmedDailyLimit - usedInWindow)))
        : (free ? unconfirmedDailyLimit : 0);
      if (limit <= 0) continue;
      const used = perSupportCount.get(row.supportLang) || 0;
      if (used >= limit) continue;
      perSupportCount.set(row.supportLang, used + 1);
      selected.push(row);
    }
    if (selected.length === 0) continue;

    const supports = [...new Set(selected.map((r) => r.supportLang))].sort();
    const ordCount = selected.filter((r) => r.videoType !== "polyglot").length;
    const polyCount = selected.filter((r) => r.videoType === "polyglot").length;
    const recoveryKeysJson = selected.length === allMissing.length
      ? ""
      : JSON.stringify(selected.map((r) => r.assignmentKey));

    const inputs = {
      set_id: campaign.setId,
      targets: "",
      max_pages: "100",
      persist_snapshot: "false",
      audit_routes: "ALL",
      audit_supports: "",
      campaign_ordinary_per_channel: ordCount > 0 ? "1" : "0",
      campaign_ordinary_count_overrides: "",
      campaign_polyglot_per_channel: polyCount > 0 ? "1" : "0",
      campaign_supports: supports.join(","),
      campaign_schedule_start_date: "",
      claim_campaign: "true",
      claim_target_branch: "main",
      claim_confirm: "CLAIM_YOUTUBE_PUBLICATION_CAMPAIGN",
      fast_apply: "true",
      fast_stop_on_403_or_429: "channel",
      recovery_metadata_run_id: "",
      edge_tts_retry_429: "true",
      expected_assignment_count: String(selected.length),
      fast_confirm_apply: "APPLY_YOUTUBE_PUBLICATION_CAMPAIGN",
      fast_confirm_metadata: "USE_OPENAI_METADATA",
      recovery_source_campaign_id: campaign.campaignId,
      recovery_source_manifest_hash: campaign.manifestHash,
      recovery_assignment_keys: recoveryKeysJson,
      reuse_control_run_id: "",
    };

    authorizeFastLane({ inputs }, "refs/heads/main");

    const wave = {
      recoverySourceCampaignId: campaign.campaignId,
      supports,
      totalVideos: selected.length,
      ordinaryPerChannel: ordCount > 0 ? 1 : 0,
      ordinaryOverrides: "",
      polyglotPerChannel: polyCount > 0 ? 1 : 0,
      inputs,
    };
    if (!best || wave.totalVideos > best.wave.totalVideos) {
      best = { setId: campaign.setId, wave };
    }
  }
  return best;
}

export function selectNextMultiDeckWave({
  repoDir = "",
  channels,
  ordPubs,
  polyPubs,
  campaigns = [],
  cooldowns,
  setIds,
  coverAssetsConfig,
  expectedOrdinaryPerDeck = 50,
  expectedPolyglotPerDeck = 4,
  unconfirmedDailyLimit = 10,
  confirmedDailyLimit = 100,
}) {
  // Track per-channel deck completion so unconfirmed channels advance to deckQueue
  // as soon as they finish every earlier deck (50+4), without needing custom covers.
  const isChannelDeckComplete = (ch, targetSetId) => {
    const allLangs = ch.supportLangs || [canonicalSupportForChannel(ch)];
    let doneOrd = 0;
    let donePoly = 0;
    for (const r of ordPubs || []) {
      if (r.setId === targetSetId && !(r.publicationStatus || "").includes("deleted") && allLangs.includes(r.supportLang)) {
        doneOrd++;
      }
    }
    for (const r of polyPubs || []) {
      if (r.setId === targetSetId && !(r.publicationStatus || "").includes("deleted") && allLangs.includes(r.supportLang)) {
        donePoly++;
      }
    }
    return doneOrd >= expectedOrdinaryPerDeck && donePoly >= expectedPolyglotPerDeck;
  };

  let primaryWaiting = [];
  let best = null;
  for (let idx = 0; idx < (setIds || []).length; idx++) {
    const setId = setIds[idx];
    if (!setId) continue;
    // Secondary decks require local deck JSON.
    if (idx > 0 && repoDir && !fs.existsSync(path.join(repoDir, `data/decks/${setId}.json`))) continue;
    const covered = approvedSupportsForSet(coverAssetsConfig, setId);

    // For lookahead decks (idx > 0):
    // - Confirmed channels require approved custom covers for that deck.
    // - Unconfirmed channels use first_frame_auto and advance once they have completed all earlier decks.
    const eligibleChannels = (channels || []).filter((ch) => {
      const support = canonicalSupportForChannel(ch);
      const confirmed = ch.customThumbnailUploadAllowed === true;
      if (idx > 0) {
        if (confirmed) {
          if (!covered.has(support)) return false;
        } else {
          for (let prevIdx = 0; prevIdx < idx; prevIdx++) {
            if (!isChannelDeckComplete(ch, setIds[prevIdx])) return false;
          }
        }
      } else if (confirmed && covered.size > 0 && !covered.has(support)) {
        return false;
      }
      return true;
    });
    if (eligibleChannels.length === 0) continue;

    const { wave, waiting } = selectBestCampaignWave({
      channels: eligibleChannels,
      ordPubs,
      polyPubs,
      campaigns,
      cooldowns,
      setId,
      expectedOrdinaryPerDeck,
      expectedPolyglotPerDeck,
      unconfirmedDailyLimit,
      confirmedDailyLimit,
    });
    if (idx === 0) primaryWaiting = waiting;
    // Pick the LARGEST wave across decks (ties -> earlier deck): every run costs ~1h of fixed overhead,
    // so tiny tail waves must not block big waves of the next deck.
    if (wave && (!best || wave.totalVideos > best.wave.totalVideos)) best = { setId, wave };
  }
  const recoveryBest = selectNextRecoveryWave({
    channels,
    campaigns,
    ordPubs,
    polyPubs,
    cooldowns,
    setIds,
    unconfirmedDailyLimit,
    confirmedDailyLimit,
  });
  if (recoveryBest && (!best || recoveryBest.wave.totalVideos > best.wave.totalVideos)) {
    best = recoveryBest;
  }
  if (best) return { setId: best.setId, wave: best.wave, waiting: primaryWaiting };
  return { setId: setIds?.[0] || "", wave: null, waiting: primaryWaiting };
}

export function inspectGithubRuns(runs) {
  const watched = (runs || []).filter((r) => WATCHED_WORKFLOWS.has(r.workflowName));
  const active = watched.find((r) => ["in_progress", "queued", "waiting", "pending"].includes(r.status));
  if (active) return { state: "busy", run: active };

  const completed = watched
    .filter((r) => r.status === "completed")
    .sort((a, b) => Date.parse(b.updatedAt || b.createdAt || 0) - Date.parse(a.updatedAt || a.createdAt || 0));
  const latestCompleted = completed[0] || null;
  if (latestCompleted && ["failure", "cancelled", "timed_out"].includes(latestCompleted.conclusion)) {
    return { state: "failed", run: latestCompleted, previousCompleted: completed[1] || null };
  }
  return { state: "idle", latestCompleted };
}

export function canAutoResumePartialReconciliation({ failedRun, previousCompletedRun, campaigns = [] }) {
  if (!failedRun || failedRun.workflowName !== "YouTube Publication Campaign") return false;
  if (failedRun.conclusion !== "failure") return false;
  // Never auto-resume two failures in a row — prevents retry loops on systemic outages.
  if (previousCompletedRun && previousCompletedRun.conclusion !== "success") return false;

  const runUpdatedMs = Date.parse(failedRun.updatedAt || failedRun.createdAt || "");
  if (!Number.isFinite(runUpdatedMs)) return false;

  return (campaigns || []).some((c) => {
    if (String(c.status || "").toLowerCase() !== "reconciliation_required") return false;
    const finMs = Date.parse(c.finalizedAt || "");
    if (!Number.isFinite(finMs) || Math.abs(finMs - runUpdatedMs) > 20 * 60 * 1000) return false;
    const s = c.finalizeSummary || {};
    // Allow partial-success auto-resume even when failed jobs recorded receipt errors
    // (e.g. transient Edge TTS 429 on a few channels), while still blocking zero-progress
    // runs, duplicates, unexpected publications, and consecutive failures.
    return Number(s.completedCount || 0) > 0
      && Number(s.duplicateAssignmentCount || 0) === 0
      && Number(s.duplicateVideoIdCount || 0) === 0
      && Number(s.unexpectedPublicationCount || 0) === 0;
  });
}

export function canAutoRerunThumbnailPersist(run, jobs) {
  if (!run || run.workflowName !== "YouTube Thumbnail Batch Set") return false;
  if (!["failure", "cancelled", "timed_out"].includes(run.conclusion)) return false;
  const applyJob = (jobs || []).find((j) => j.name === "apply");
  const persistJob = (jobs || []).find((j) => j.name === "persist-thumbnail-state");
  return applyJob?.conclusion === "success" && Boolean(persistJob) && persistJob.conclusion !== "success";
}

export function selectNextPlaylistImageBatch({ repoDir, config, ordPlaylists = [], polyPlaylists = [], validate = true }) {
  const uploadedIds = new Set();
  for (const p of [...ordPlaylists, ...polyPlaylists]) {
    if (p.playlistImage?.status === "uploaded" || p.playlistImage?.imageId) {
      const id = p.youtube_playlist_id || p.youtubePlaylistId;
      if (id) uploadedIds.add(id);
    }
  }

  for (const item of config.playlistImageQueue || []) {
    const manifestFull = path.join(repoDir, item.manifest);
    if (!fs.existsSync(manifestFull)) continue;

    const manifest = JSON.parse(fs.readFileSync(manifestFull, "utf8"));
    const records = (manifest.records || []).filter((r) => !item.route || r.route === item.route);
    const remainingMissing = records.filter((r) => r.playlistId && !uploadedIds.has(r.playlistId));
    if (remainingMissing.length === 0) continue;

    if (validate) {
      try {
        execFileSync(
          process.execPath,
          [
            "scripts/youtube-upload-playlist-images.mjs",
            `--manifest=${item.manifest}`,
            `--supports=${item.supports}`,
            `--output-dir=outputs/youtube-autopilot-playlist-plan/${item.route}`,
          ],
          { cwd: repoDir, stdio: ["ignore", "pipe", "pipe"] },
        );
      } catch {
        continue;
      }
    }
    return { ...item, playlistCount: remainingMissing.length };
  }
  return null;
}

function selectNextThumbnailBatch({ repoDir, config, cooldowns, ordPubs, polyPubs }) {
  const videoThumbSet = new Map();
  for (const r of [...ordPubs, ...polyPubs]) {
    if (r.youtubeVideoId) videoThumbSet.set(r.youtubeVideoId, r.thumbnailSet);
  }

  for (const item of config.thumbnailQueue || []) {
    const manifestFull = path.join(repoDir, item.manifest);
    if (!fs.existsSync(manifestFull)) continue;

    const manifest = JSON.parse(fs.readFileSync(manifestFull, "utf8"));
    const covers = manifest.covers || [];
    const remainingMissing = covers.filter((c) => videoThumbSet.get(c.youtubeVideoId) === false);
    if (remainingMissing.length === 0) continue; // Already fully applied

    const cd = cooldowns[item.support] || { free: true, waitMinutes: 0 };
    if (!cd.free) continue;

    // In sparse cloud checkout (GitHub Actions dispatcher), cover JPGs are not checked out;
    // the target youtube-thumbnail-batch-set.yml workflow runs full strict validation before upload.
    if (process.env.GITHUB_ACTIONS === "true") {
      return { ...item, coverCount: covers.length };
    }

    // Strict local validation before recommending/dispatching
    try {
      execFileSync(
        process.execPath,
        [
          "scripts/plan-youtube-thumbnail-batch-from-manifest.mjs",
          "--manifest",
          item.manifest,
          "--require-missing-state",
          "--require-exact-video-id",
          "--require-git-tracked",
          "--fail-on-blockers",
        ],
        { cwd: repoDir, stdio: ["ignore", "pipe", "pipe"] },
      );
      return { ...item, coverCount: covers.length };
    } catch {
      continue;
    }
  }
  return null;
}

function installLaunchd(repoDir, intervalSec) {
  const plistDir = path.join(os.homedir(), "Library", "LaunchAgents");
  fs.mkdirSync(plistDir, { recursive: true });
  const plistPath = path.join(plistDir, `${LAUNCHD_LABEL}.plist`);
  const logPath = path.join(repoDir, ".local", "youtube-autopilot-launchd.log");
  fs.mkdirSync(path.dirname(logPath), { recursive: true });

  const nodeBin = process.execPath;
  const scriptPath = path.join(repoDir, "scripts", "youtube-autopilot.mjs");
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LAUNCHD_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${nodeBin}</string>
    <string>${scriptPath}</string>
    <string>--apply</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${repoDir}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:${path.dirname(nodeBin)}</string>
  </dict>
  <key>StartInterval</key>
  <integer>${intervalSec}</integer>
  <key>RunAtLoad</key>
  <true/>
  <key>StandardOutPath</key>
  <string>${logPath}</string>
  <key>StandardErrorPath</key>
  <string>${logPath}</string>
</dict>
</plist>
`;
  fs.writeFileSync(plistPath, plist);
  const uid = process.getuid();
  try {
    execFileSync("launchctl", ["bootout", `gui/${uid}`, plistPath], { stdio: "ignore" });
  } catch {
    // ignore if not loaded
  }
  execFileSync("launchctl", ["bootstrap", `gui/${uid}`, plistPath], { stdio: "inherit" });
  console.log(`Installed & started launchd agent: ${plistPath} (every ${intervalSec}s)`);
}

function uninstallLaunchd() {
  const plistPath = path.join(os.homedir(), "Library", "LaunchAgents", `${LAUNCHD_LABEL}.plist`);
  const uid = process.getuid();
  try {
    execFileSync("launchctl", ["bootout", `gui/${uid}`, plistPath], { stdio: "ignore" });
  } catch {
    // ignore
  }
  console.log(`Stopped launchd agent: ${LAUNCHD_LABEL} (plist left at ${plistPath})`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.mode === "help") {
    console.log("Usage: node scripts/youtube-autopilot.mjs [--dry-run|--apply|--install-launchd|--uninstall-launchd] [--no-fetch] [--ack-failure] [--json] [--interval=1200]");
    return;
  }

  const repoDir = process.cwd();
  if (opts.mode === "install-launchd") {
    installLaunchd(repoDir, opts.intervalSec);
    return;
  }
  if (opts.mode === "uninstall-launchd") {
    uninstallLaunchd();
    return;
  }

  const config = JSON.parse(fs.readFileSync(path.join(repoDir, opts.configPath), "utf8"));
  if (!config.enabled && opts.mode === "apply") {
    const out = { action: "disabled", reason: "config.enabled is false" };
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  // 1. Inspect GitHub Actions runs
  let ghState = { state: "idle" };
  try {
    const rawRuns = execText(
      "gh",
      ["run", "list", "--repo", config.repo, "--limit", "15", "--json", "databaseId,workflowName,status,conclusion,url,createdAt,updatedAt"],
      repoDir,
    );
    ghState = inspectGithubRuns(JSON.parse(rawRuns));
  } catch (err) {
    const out = { action: "error", step: "gh_run_list", error: err.message };
    appendLog(repoDir, out);
    console.log(JSON.stringify(out, null, 2));
    process.exitCode = 1;
    return;
  }

  // Owner-acknowledged failures (via --ack-failure) no longer pause the autopilot; a NEW failure still does.
  const ackPath = path.join(repoDir, ".local", "youtube-autopilot-ack.json");
  let acked = {};
  try {
    if (fs.existsSync(ackPath)) acked = JSON.parse(fs.readFileSync(ackPath, "utf8"));
  } catch {
    acked = {};
  }
  if (ghState.state === "failed" && opts.ackFailure) {
    acked[String(ghState.run.databaseId)] = new Date().toISOString();
    if (opts.mode === "apply") {
      fs.mkdirSync(path.dirname(ackPath), { recursive: true });
      fs.writeFileSync(ackPath, JSON.stringify(acked, null, 2) + "\n");
      appendLog(repoDir, { action: "ack_failure", runId: ghState.run.databaseId });
    }
  }
  if (ghState.state === "failed" && acked[String(ghState.run.databaseId)]) {
    ghState = { state: "idle", latestCompleted: ghState.run };
  }

  if (ghState.state === "busy") {
    const out = { action: "wait_busy", activeRun: ghState.run };
    appendLog(repoDir, out);
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (ghState.state === "failed" && config.pauseOnFailure) {
    // Auto-recover thumbnail batch runs where `apply` already succeeded and only `persist-thumbnail-state` timed out/cancelled (0 YouTube API calls).
    const retriedPath = path.join(repoDir, ".local", "youtube-autopilot-retried.json");
    let retried = {};
    try {
      if (fs.existsSync(retriedPath)) retried = JSON.parse(fs.readFileSync(retriedPath, "utf8"));
    } catch {
      retried = {};
    }
    const runId = String(ghState.run.databaseId);
    if (ghState.run.workflowName === "YouTube Thumbnail Batch Set" && !retried[runId]) {
      try {
        const rawJobs = execText("gh", ["run", "view", runId, "--repo", config.repo, "--json", "jobs"], repoDir);
        const jobs = JSON.parse(rawJobs).jobs || [];
        if (canAutoRerunThumbnailPersist(ghState.run, jobs)) {
          const out = { action: opts.mode === "apply" ? "auto_rerun_persist" : "plan_auto_rerun_persist", runId: ghState.run.databaseId, url: ghState.run.url };
          if (opts.mode === "apply") {
            execText("gh", ["run", "rerun", runId, "--repo", config.repo, "--failed"], repoDir);
            retried[runId] = new Date().toISOString();
            fs.mkdirSync(path.dirname(retriedPath), { recursive: true });
            fs.writeFileSync(retriedPath, JSON.stringify(retried, null, 2) + "\n");
            notifyMac("LunaCards Autopilot", `Auto-retried persist-thumbnail-state for run ${runId} (0 YouTube calls)`, config.notifyMacOS);
          }
          appendLog(repoDir, out);
          console.log(JSON.stringify(out, null, 2));
          return;
        }
      } catch {
        // Fall through to safe pause
      }
    }

    // Smart auto-resume for clean partial-success campaigns: if `finalize` succeeded with >0 uploads
    // and zero integrity errors (`reconciliation_required`), and the prior run succeeded, resume once
    // so `selectNextRecoveryWave` can close the remaining tail without human intervention.
    if (config.autoResumePartialReconciliation !== false && ghState.run.workflowName === "YouTube Publication Campaign") {
      if (!opts.noFetch) {
        try {
          const dirtyTracked = execText("git", ["diff", "--name-only"], repoDir);
          const branch = execText("git", ["branch", "--show-current"], repoDir);
          if (!dirtyTracked && branch === "main") {
            execText("git", ["fetch", "origin", "main"], repoDir);
            execText("git", ["merge", "--ff-only", "origin/main"], repoDir);
          }
        } catch {
          // Best-effort sync before inspecting campaigns
        }
      }
      const campaignsPath = path.join(repoDir, "config/youtube-publication-campaigns.json");
      const currentCampaigns = fs.existsSync(campaignsPath)
        ? (JSON.parse(fs.readFileSync(campaignsPath, "utf8")).campaigns || [])
        : [];
      if (canAutoResumePartialReconciliation({
        failedRun: ghState.run,
        previousCompletedRun: ghState.previousCompleted,
        campaigns: currentCampaigns,
      })) {
        appendLog(repoDir, { action: "auto_resume_partial_reconciliation", runId: ghState.run.databaseId });
        ghState = { state: "idle", latestCompleted: ghState.run };
      }
    }

    if (ghState.state === "failed") {
      const out = { action: "paused_on_failure", failedRun: ghState.run };
      appendLog(repoDir, out);
      if (opts.mode === "apply") {
        notifyMac("LunaCards Autopilot PAUSED", `Run ${ghState.run.conclusion}: ${ghState.run.workflowName} (${ghState.run.databaseId})`, config.notifyMacOS);
      }
      console.log(JSON.stringify(out, null, 2));
      return;
    }
  }

  // 2. Sync origin/main if clean and on main (only when allowed)
  if (!opts.noFetch) {
    try {
      const dirtyTracked = execText("git", ["diff", "--name-only"], repoDir);
      const branch = execText("git", ["branch", "--show-current"], repoDir);
      if (!dirtyTracked && branch === "main") {
        execText("git", ["fetch", "origin", "main"], repoDir);
        execText("git", ["merge", "--ff-only", "origin/main"], repoDir);
      }
    } catch (err) {
      appendLog(repoDir, { warning: "git_sync_skipped", error: err.message });
    }
  }

  // 3. Load durable registries & compute 24h windows
  const channels = JSON.parse(fs.readFileSync(path.join(repoDir, "config/youtube-channels.json"), "utf8")).channels || [];
  const ordPubs = readYoutubeDurableJson(path.join(repoDir, "config/youtube-published-videos.json")).publications || [];
  const polyPubs = JSON.parse(fs.readFileSync(path.join(repoDir, "config/youtube-polyglot-published-videos.json"), "utf8")).publications || [];
  const campaignsPath = path.join(repoDir, "config/youtube-publication-campaigns.json");
  const campaigns = fs.existsSync(campaignsPath)
    ? (JSON.parse(fs.readFileSync(campaignsPath, "utf8")).campaigns || [])
    : [];
  const nowMs = Date.now();
  const cooldowns = computeChannelCooldowns({ ordPubs, polyPubs, nowMs, cooldownHours: config.cooldownHours });

  const ordPlaylistsPath = path.join(repoDir, "config/youtube-playlists.json");
  const polyPlaylistsPath = path.join(repoDir, "config/youtube-polyglot-playlists.json");
  const ordPlaylists = fs.existsSync(ordPlaylistsPath) ? (JSON.parse(fs.readFileSync(ordPlaylistsPath, "utf8")).playlists || []) : [];
  const polyPlaylists = fs.existsSync(polyPlaylistsPath) ? (JSON.parse(fs.readFileSync(polyPlaylistsPath, "utf8")).playlists || []) : [];

  const dispatchPlaylistImages = () => {
    const plBatch = selectNextPlaylistImageBatch({
      repoDir,
      config,
      ordPlaylists,
      polyPlaylists,
      validate: process.env.GITHUB_ACTIONS !== "true",
    });
    if (!plBatch) return false;
    const summary = {
      action: opts.mode === "apply" ? "dispatch_playlist_images" : "plan_playlist_images",
      manifest: plBatch.manifest,
      route: plBatch.route,
      supports: plBatch.supports,
      playlistCount: plBatch.playlistCount,
    };
    if (opts.mode === "apply") {
      execText(
        "gh",
        [
          "workflow", "run", "youtube-playlist-image-batch-set.yml",
          "--repo", config.repo, "--ref", "main",
          "-f", "mode=apply",
          "-f", `route=${plBatch.route}`,
          "-f", `manifest=${plBatch.manifest}`,
          "-f", "confirm_youtube_write=APPLY_YOUTUBE_PLAYLIST_IMAGES",
        ],
        repoDir,
      );
      notifyMac("LunaCards Autopilot", `Dispatched ${plBatch.playlistCount} playlist covers (${plBatch.supports})`, config.notifyMacOS);
    }
    appendLog(repoDir, summary);
    console.log(JSON.stringify(summary, null, 2));
    return true;
  };

  const dispatchThumbnails = (waitingCount = 0) => {
    const thumbBatch = selectNextThumbnailBatch({ repoDir, config, cooldowns, ordPubs, polyPubs });
    if (!thumbBatch) return false;
    const summary = {
      action: opts.mode === "apply" ? "dispatch_thumbnails" : "plan_thumbnails",
      manifest: thumbBatch.manifest,
      support: thumbBatch.support,
      coverCount: thumbBatch.coverCount,
      youtubeEnvironment: thumbBatch.youtubeEnvironment,
      waitingVideoChannels: waitingCount,
    };
    if (opts.mode === "apply") {
      execText(
        "gh",
        [
          "workflow", "run", "youtube-thumbnail-batch-set.yml",
          "--repo", config.repo, "--ref", "main",
          "-f", "mode=apply",
          "-f", `manifest_path=${thumbBatch.manifest}`,
          "-f", `support=${thumbBatch.support}`,
          "-f", `youtube_environment=${thumbBatch.youtubeEnvironment}`,
          "-f", "force_reupload=false",
          "-f", "exact_missing_only=true",
          "-f", "confirm_youtube_write=APPLY_YOUTUBE_THUMBNAIL_BATCH",
        ],
        repoDir,
      );
      notifyMac("LunaCards Autopilot", `Dispatched ${thumbBatch.coverCount} thumbnails for ${thumbBatch.support}`, config.notifyMacOS);
    }
    appendLog(repoDir, summary);
    console.log(JSON.stringify(summary, null, 2));
    return true;
  };

  // Backfill priority: drain ready playlist-image batches and off-cooldown legacy thumbnail batches
  // before starting new video waves so legacy covers & playlist covers never starve.
  if (config.backfillPriority) {
    if (dispatchPlaylistImages()) return;
    if (dispatchThumbnails(0)) return;
  }

  // 4. Priority 1: Active deck + lookahead confirmed decks from deckQueue (including reconciliation_required recovery)
  const coverAssetsConfig = JSON.parse(fs.readFileSync(path.join(repoDir, "config/youtube-cover-assets.json"), "utf8"));
  const setIds = [config.activeSetId, ...(config.deckQueue || [])].filter(Boolean);
  const { setId: selectedSetId, wave, waiting } = selectNextMultiDeckWave({
    repoDir,
    channels,
    ordPubs,
    polyPubs,
    campaigns,
    cooldowns,
    setIds,
    coverAssetsConfig,
    expectedOrdinaryPerDeck: config.expectedOrdinaryPerDeck,
    expectedPolyglotPerDeck: config.expectedPolyglotPerDeck,
    unconfirmedDailyLimit: config.unconfirmedDailyLimit,
    confirmedDailyLimit: config.confirmedDailyLimit,
  });

  if (wave) {
    const summary = {
      action: opts.mode === "apply" ? "dispatch_campaign" : "plan_campaign",
      setId: selectedSetId,
      recoverySourceCampaignId: wave.recoverySourceCampaignId || null,
      supports: wave.supports,
      totalVideos: wave.totalVideos,
      ordinaryPerChannel: wave.ordinaryPerChannel,
      ordinaryOverrides: wave.ordinaryOverrides,
      polyglotPerChannel: wave.polyglotPerChannel,
      waitingCount: waiting.length,
    };

    if (opts.mode === "apply") {
      const args = [
        "workflow", "run", "youtube-publication-fast-lane.yml",
        "--repo", config.repo, "--ref", "main",
        "-f", `set_id=${wave.inputs.set_id}`,
        "-f", `max_pages=${wave.inputs.max_pages}`,
        "-f", `persist_snapshot=${wave.inputs.persist_snapshot}`,
        "-f", `audit_routes=${wave.inputs.audit_routes}`,
        "-f", `campaign_ordinary_per_channel=${wave.inputs.campaign_ordinary_per_channel}`,
        "-f", `campaign_polyglot_per_channel=${wave.inputs.campaign_polyglot_per_channel}`,
        "-f", `campaign_supports=${wave.inputs.campaign_supports}`,
        "-f", `claim_campaign=${wave.inputs.claim_campaign}`,
        "-f", `claim_target_branch=${wave.inputs.claim_target_branch}`,
        "-f", `claim_confirm=${wave.inputs.claim_confirm}`,
        "-f", `fast_apply=${wave.inputs.fast_apply}`,
        "-f", `fast_stop_on_403_or_429=${wave.inputs.fast_stop_on_403_or_429}`,
        "-f", `edge_tts_retry_429=${wave.inputs.edge_tts_retry_429}`,
        "-f", `expected_assignment_count=${wave.inputs.expected_assignment_count}`,
        "-f", `fast_confirm_apply=${wave.inputs.fast_confirm_apply}`,
        "-f", `fast_confirm_metadata=${wave.inputs.fast_confirm_metadata}`,
      ];
      if (wave.inputs.campaign_ordinary_count_overrides) {
        args.push("-f", `campaign_ordinary_count_overrides=${wave.inputs.campaign_ordinary_count_overrides}`);
      }
      if (wave.inputs.recovery_source_campaign_id) {
        args.push("-f", `recovery_source_campaign_id=${wave.inputs.recovery_source_campaign_id}`);
        args.push("-f", `recovery_source_manifest_hash=${wave.inputs.recovery_source_manifest_hash}`);
      }
      if (wave.inputs.recovery_assignment_keys) {
        args.push("-f", `recovery_assignment_keys=${wave.inputs.recovery_assignment_keys}`);
      }
      execText("gh", args, repoDir);
      notifyMac("LunaCards Autopilot", `Dispatched ${wave.totalVideos} videos (${wave.supports.length} channels)`, config.notifyMacOS);
    }

    appendLog(repoDir, summary);
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  // 5. Fallback backfill queues when backfillPriority is false
  if (!config.backfillPriority) {
    if (dispatchPlaylistImages()) return;
    if (dispatchThumbnails(waiting.length)) return;
  }

  // 6. Nothing ready right now
  const nextOpening = [...waiting].sort((a, b) => a.waitMinutes - b.waitMinutes).slice(0, 5);
  const out = {
    action: "idle_waiting_windows",
    waitingVideoChannels: waiting.length,
    nextOpenings: nextOpening,
  };
  appendLog(repoDir, out);
  console.log(JSON.stringify(out, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
