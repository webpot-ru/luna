#!/usr/bin/env node
import fs from "node:fs";
import { readYoutubeDurableJson, serializeYoutubeDurableJson } from "./lib/youtube-durable-json.mjs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

import {
  fileFingerprint,
  loadApprovedCovers,
  offlineDeckAssignmentCoverageBlockers,
  resolveCoverReadiness,
  sha256Json,
  verifyCampaignManifest,
} from "./lib/youtube-publication-campaign.mjs";
import {
  assignmentKey,
  calendarAssignmentKey,
  polyglotProductSlotKey,
} from "./lib/youtube-publication-control.mjs";
import {
  channelPolicy,
  findFreeSlot,
  isActiveCalendarReservation,
  slotKey,
  ymdInZone,
} from "./plan-youtube-publish-schedule.mjs";
import { longVideoUploadAllowed, resolveYoutubeVideoProductionReadiness } from "./lib/youtube-video-production-readiness.mjs";
import { loadCanonicalSupportRouting } from "./lib/youtube-support-routing.mjs";

const CONFIRM = "CREATE_PARTIAL_YOUTUBE_RECOVERY_CAMPAIGN";
const SHORT_MAX_SECONDS = 895;

function parseArgs(argv) {
  const options = {
    registry: "config/youtube-publication-campaigns.json",
    calendar: "config/youtube-publish-calendar.json",
    channels: "config/youtube-channels.json",
    routing: "config/youtube-api-project-routing.json",
    policy: "config/youtube-publish-schedule-policy.json",
    plansDir: "config/youtube-publication-campaign-plans",
    minFutureMinutes: 90,
    maxEvidenceAgeMinutes: 180,
    apply: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = () => arg.includes("=") ? arg.split("=").slice(1).join("=") : argv[++index];
    if (arg === "--campaign-id" || arg.startsWith("--campaign-id=")) options.campaignId = value();
    else if (arg === "--supports" || arg.startsWith("--supports=")) options.supports = value();
    else if (arg === "--assignment-keys-file" || arg.startsWith("--assignment-keys-file=")) options.assignmentKeysFile = value();
    else if (arg === "--polyglot-scope-upgrades-file" || arg.startsWith("--polyglot-scope-upgrades-file=")) options.polyglotScopeUpgradesFile = value();
    else if (arg === "--polyglot-scope-downgrades-file" || arg.startsWith("--polyglot-scope-downgrades-file=")) options.polyglotScopeDowngradesFile = value();
    else if (arg === "--control-reports" || arg.startsWith("--control-reports=")) options.controlReports = value();
    else if (arg === "--registry" || arg.startsWith("--registry=")) options.registry = value();
    else if (arg === "--calendar" || arg.startsWith("--calendar=")) options.calendar = value();
    else if (arg === "--channels" || arg.startsWith("--channels=")) options.channels = value();
    else if (arg === "--routing" || arg.startsWith("--routing=")) options.routing = value();
    else if (arg === "--policy" || arg.startsWith("--policy=")) options.policy = value();
    else if (arg === "--plans-dir" || arg.startsWith("--plans-dir=")) options.plansDir = value();
    else if (arg === "--output" || arg.startsWith("--output=")) options.output = value();
    else if (arg === "--generated-at" || arg.startsWith("--generated-at=")) options.generatedAt = value();
    else if (arg === "--min-future-minutes" || arg.startsWith("--min-future-minutes=")) options.minFutureMinutes = Number(value());
    else if (arg === "--max-evidence-age-minutes" || arg.startsWith("--max-evidence-age-minutes=")) options.maxEvidenceAgeMinutes = Number(value());
    else if (arg === "--expected-offline-deck-sha256" || arg.startsWith("--expected-offline-deck-sha256=")) options.expectedOfflineDeckSha256 = value();
    else if (arg === "--apply") options.apply = true;
    else if (arg === "--confirm" || arg.startsWith("--confirm=")) options.confirm = value();
    else if (arg === "--help" || arg === "-h") options.help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function readJson(filePath) {
  return readYoutubeDurableJson(filePath);
}

function writeJsonAtomic(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.tmp-${process.pid}`;
  fs.writeFileSync(temporaryPath, serializeYoutubeDurableJson(filePath, value), "utf8");
  fs.renameSync(temporaryPath, filePath);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function canonicalSupports(csv) {
  return [...new Set(String(csv || "").split(",").map((value) => value.trim().toUpperCase()).filter(Boolean))].sort();
}

function channelForSupport(channels, support) {
  return (channels.channels || []).find((row) => (row.supportLangs || []).includes(support));
}

export function resolveOfflineDeckRevision(oldCampaign, selectedRows, expectedSha256 = "") {
  const previous = oldCampaign.evidence?.sourceFingerprints?.offlineDeck;
  const expected = String(expectedSha256 || "").trim().toLowerCase();
  assert(!expected || /^[a-f0-9]{64}$/u.test(expected), "expected offline deck SHA-256 must contain 64 hexadecimal characters");
  if (!previous?.exists || !previous.path || !previous.sha256) {
    assert(!expected, "explicit offline deck revision requires a previous immutable fingerprint");
    return null;
  }
  const current = fileFingerprint(previous.path, { optional: true });
  if (!current.exists) {
    assert(!expected, "explicit offline deck revision requires a present Git-tracked source");
    return null;
  }
  if (current.sha256 === previous.sha256) {
    assert(!expected, "explicit offline deck revision was requested but the source has not changed");
    return null;
  }
  assert(expected, `offline deck source changed from ${previous.sha256} to ${current.sha256}; exact expected SHA-256 is required`);
  assert(current.sha256 === expected, `offline deck SHA-256 mismatch: expected ${expected}, got ${current.sha256}`);
  assert(oldCampaign.evidence?.deckSource?.mode === "git_offline_json", "explicit offline deck revision requires git_offline_json source mode");
  assert(previous.path === `data/decks/${oldCampaign.setId}.json`, "offline deck revision path is not the canonical deck source");
  const tracked = spawnSync("git", ["ls-files", "--error-unmatch", "--", previous.path], { stdio: "ignore" });
  assert(tracked.status === 0, "explicit offline deck revision requires a Git-tracked source");
  const deck = readJson(previous.path);
  assert(deck.setId === oldCampaign.setId, "revised offline deck setId does not match the campaign");
  const coverage = offlineDeckAssignmentCoverageBlockers(deck, selectedRows);
  assert(coverage.length === 0, `revised offline deck does not cover exact missing assignments: ${coverage.join("; ")}`);
  return {
    fingerprint: current,
    evidence: { path: previous.path, previousSha256: previous.sha256, expectedSha256: expected },
  };
}

function validateRouteReport(report, expectedSetId, selectedRows, now, maxAgeMinutes) {
  assert(report.setId === expectedSetId, `control report set mismatch: ${report.setId}`);
  const selectedSupports = new Set(selectedRows.map((row) => row.supportLang));
  const scopedBlockers = (report.blockers || []).filter((blocker) => !blocker.supportLang || selectedSupports.has(blocker.supportLang));
  assert(scopedBlockers.length === 0, `control report has selected-support or global blockers: ${scopedBlockers.map((blocker) => blocker.type || "unknown").join(",")}`);
  assert(report.summary?.liveAuditPaginationComplete === true, "control report pagination is incomplete");
  assert(report.evidence?.videoStatusReadback === true, "control report video status readback is incomplete");
  const generatedAt = Date.parse(report.generatedAt || report.evidence?.liveAuditGeneratedAt || "");
  const ageMinutes = Number.isFinite(generatedAt) ? (now.getTime() - generatedAt) / 60_000 : Number.POSITIVE_INFINITY;
  assert(ageMinutes >= -5 && ageMinutes <= maxAgeMinutes, `control report is stale: ${ageMinutes.toFixed(1)}m`);
  for (const row of selectedRows) {
    if (row.videoType === "ordinary") {
      const collision = (report.publications || []).find((publication) =>
        publication.youtubeVideoId
        && assignmentKey(publication) === row.assignmentKey);
      assert(!collision, `${row.supportLang} -> ${row.targetLang}: ordinary assignment already exists live as ${collision?.youtubeVideoId}`);
      // A partial recovery reuses an already immutable, still-claimed exact
      // assignment. The ordinary tail selector may deliberately omit it while
      // the source claim remains active, so live collision evidence is the
      // required gate here rather than a second tail-selection result.
      continue;
    }
    const collision = (report.publications || []).find((publication) =>
      publication.youtubeVideoId
      && polyglotProductSlotKey(publication) === polyglotProductSlotKey(row));
    assert(!collision, `${row.supportLang}: Polyglot product slot already exists live as ${collision?.youtubeVideoId}`);
    // As above, a current selector can hide this source slot merely because
    // the old campaign still owns it. The exact source identity plus complete
    // no-collision live evidence is sufficient for partial recovery.
  }
  return {
    generatedAt: new Date(generatedAt).toISOString(),
    ageMinutes,
    selectedBlockerCount: scopedBlockers.length,
    ignoredUnrelatedBlockerCount: (report.blockers || []).length - scopedBlockers.length,
  };
}

function campaignAssignment(row) {
  return {
    assignmentKey: row.assignmentKey,
    calendarAssignmentKey: row.calendarAssignmentKey,
    videoType: row.videoType,
    setId: row.setId,
    supportLang: row.supportLang,
    targetLang: row.targetLang || "",
    targetLangs: row.targetLangs || [],
    targetLangsHash: row.targetLangsHash || "",
    bundleKey: row.bundleKey || "",
    sourceAssignmentKey: row.sourceAssignmentKey || "",
    requestedContentScope: row.requestedContentScope || "",
    contentScope: row.contentScope || "",
    cardLimit: Number(row.cardLimit || 0),
    maxDurationSeconds: Number(row.maxDurationSeconds || 0),
    longVideoUploadAllowed: row.longVideoUploadAllowed === true,
    polyglotKey: row.polyglotKey || "",
    autoFallbackReason: row.autoFallbackReason || "",
    productionReadiness: row.productionReadiness || null,
    channelKey: row.channelKey,
    youtubeChannelId: row.youtubeChannelId,
    sourceRouteKey: row.sourceRouteKey || "",
    sourceYoutubeEnvironment: row.sourceYoutubeEnvironment || "",
    routeKey: row.routeKey,
    youtubeEnvironment: row.youtubeEnvironment,
    publishAt: row.publishAt,
    localDate: row.localDate,
    localTime: row.localTime,
    timeZone: row.timeZone,
    slotKey: row.slotKey,
    thumbnail: row.thumbnail,
    playlist: row.playlist,
    status: "claimed",
  };
}

export function buildPartialRecovery({ registry, calendar, channels, policy, routing = null, controlReports, campaignId, supports, assignmentKeys = [], polyglotScopeUpgrades = {}, polyglotScopeDowngrades = {}, expectedOfflineDeckSha256 = "", now = new Date(), minFutureMinutes = 90, maxEvidenceAgeMinutes = 180 }) {
  const oldCampaign = (registry.campaigns || []).find((row) => row.campaignId === campaignId);
  assert(oldCampaign, `campaign not found: ${campaignId}`);
  const scopeChangeRequested = Object.keys(polyglotScopeUpgrades || {}).length > 0 || Object.keys(polyglotScopeDowngrades || {}).length > 0;
  const unlaunchedClaimedScopeChange = oldCampaign.status === "claimed" && scopeChangeRequested;
  assert(oldCampaign.status === "reconciliation_required" || unlaunchedClaimedScopeChange, `campaign must be reconciliation_required, or an unlaunched claimed campaign with an explicit scope change, got ${oldCampaign.status}`);
  if (unlaunchedClaimedScopeChange) {
    assert(!oldCampaign.finalizedAt && !oldCampaign.finalizeSummary && !oldCampaign.githubRunId && !oldCampaign.dispatchRunId, `${campaignId}: claimed scope change requires no campaign dispatch/finalizer evidence`);
    assert((oldCampaign.assignments || []).every((row) => row.status === "claimed" && !row.youtubeVideoId && !row.youtubeVideoUrl), `${campaignId}: claimed scope change requires every source assignment to remain unaccepted`);
  }
  const requestedKeys = [...new Set(assignmentKeys.map(String).map((value) => value.trim()).filter(Boolean))].sort();
  let selectedOldRows;
  if (requestedKeys.length > 0) {
    selectedOldRows = requestedKeys.map((key) => {
      const matches = (oldCampaign.assignments || []).filter((row) => row.assignmentKey === key);
      assert(matches.length === 1, `${key}: expected exactly one source assignment, got ${matches.length}`);
      const row = matches[0];
      assert(!row.youtubeVideoId, `${key}: source assignment already has YouTube video ${row.youtubeVideoId}`);
      assert(!String(row.status || "").includes("superseded"), `${key}: source assignment is already superseded`);
      assert((oldCampaign.assignmentKeys || []).includes(key), `${key}: source assignment is no longer actively claimed`);
      return row;
    });
  } else {
    const legacySupports = canonicalSupports(supports);
    assert(legacySupports.length > 0, "--supports is empty and no assignment keys were provided");
    selectedOldRows = legacySupports.map((support) => {
      const matches = (oldCampaign.assignments || []).filter((row) =>
        row.supportLang === support
        && row.videoType === "polyglot"
        && !row.youtubeVideoId
        && !String(row.status || "").includes("superseded"));
      assert(matches.length === 1, `${support}: expected exactly one missing Polyglot assignment, got ${matches.length}`);
      assert((oldCampaign.assignmentKeys || []).includes(matches[0].assignmentKey), `${support}: original assignment is no longer actively claimed by the source campaign`);
      return matches[0];
    });
  }
  selectedOldRows = selectedOldRows.map((row) => {
    const sourceRouteKey = row.sourceRouteKey || row.routeKey || "";
    const sourceYoutubeEnvironment = row.sourceYoutubeEnvironment || row.youtubeEnvironment || "";
    if (!routing) return { ...row, sourceRouteKey, sourceYoutubeEnvironment };
    const route = routing.supportToRoute?.get(row.supportLang);
    assert(route, `${row.supportLang}: current canonical publication route is missing`);
    assert(route.publicationReady === true, `${row.supportLang}: current canonical route ${route.key || "(unknown)"} is publication-blocked`);
    const youtubeEnvironment = route.githubEnvironment || route.environment || "";
    assert(youtubeEnvironment, `${row.supportLang}: current canonical route ${route.key || "(unknown)"} has no GitHub environment`);
    return {
      ...row,
      sourceRouteKey,
      sourceYoutubeEnvironment,
      routeKey: route.key,
      youtubeEnvironment,
    };
  });
  const offlineDeckRevision = resolveOfflineDeckRevision(oldCampaign, selectedOldRows, expectedOfflineDeckSha256);
  const selectedSupports = [...new Set(selectedOldRows.map((row) => row.supportLang))].sort();
  const scopeUpgrades = Object.fromEntries(Object.entries(polyglotScopeUpgrades || {}).map(([key, value]) => [String(key).trim(), String(value).trim()]));
  const scopeDowngrades = Object.fromEntries(Object.entries(polyglotScopeDowngrades || {}).map(([key, value]) => [String(key).trim(), String(value).trim()]));
  const selectedOldKeySet = new Set(selectedOldRows.map((row) => row.assignmentKey));
  for (const [key, scope] of Object.entries(scopeUpgrades)) {
    assert(selectedOldKeySet.has(key), `${key}: scope upgrade is not an explicitly selected source assignment`);
    const row = selectedOldRows.find((candidate) => candidate.assignmentKey === key);
    assert(row.videoType === "polyglot", `${key}: only Polyglot assignments can receive a scope upgrade`);
    assert((row.contentScope || "full") === "short_unverified", `${key}: only short_unverified assignments can upgrade to full`);
    assert(scope === "full", `${key}: supported Polyglot scope upgrade is short_unverified -> full`);
  }
  for (const [key, scope] of Object.entries(scopeDowngrades)) {
    assert(selectedOldKeySet.has(key), `${key}: scope downgrade is not an explicitly selected source assignment`);
    const row = selectedOldRows.find((candidate) => candidate.assignmentKey === key);
    assert(row.videoType === "polyglot", `${key}: only Polyglot assignments can receive a scope downgrade`);
    assert((row.contentScope || "full") === "full", `${key}: only full assignments can downgrade to short_unverified`);
    assert(row.status === "claimed", `${key}: full -> short_unverified requires an unaccepted claimed source assignment`);
    assert(!row.youtubeVideoId && !row.youtubeVideoUrl, `${key}: full -> short_unverified requires no accepted YouTube video`);
    assert(scope === "short_unverified", `${key}: supported Polyglot scope downgrade is full -> short_unverified`);
  }
  const routeReports = new Map();
  for (const report of controlReports) {
    const routes = [...new Set(selectedOldRows.filter((row) => (report.supports || []).includes(row.supportLang)).map((row) => row.routeKey))];
    for (const route of routes) routeReports.set(route, report);
  }
  const evidence = [];
  for (const routeKey of [...new Set(selectedOldRows.map((row) => row.routeKey))]) {
    const rows = selectedOldRows.filter((row) => row.routeKey === routeKey);
    const report = routeReports.get(routeKey);
    assert(report, `${routeKey}: matching control report is missing`);
    evidence.push({ routeKey, ...validateRouteReport(report, oldCampaign.setId, rows, now, maxEvidenceAgeMinutes) });
  }

  const selectedOldKeys = new Set(selectedOldRows.map((row) => row.assignmentKey));
  const selectedOldCalendarKeys = new Set(selectedOldRows.map((row) => row.calendarAssignmentKey));
  const selectedOldSlotKeys = new Set(selectedOldRows.map((row) => row.slotKey));
  const ownedClaims = (calendar.reservations || []).filter((row) => row.campaignId === campaignId && isActiveCalendarReservation(row));
  for (const row of selectedOldRows) {
    const claim = ownedClaims.find((candidate) => calendarAssignmentKey(candidate) === row.calendarAssignmentKey);
    assert(claim && claim.publishAt === row.publishAt, `${row.supportLang}: original calendar claim is missing or mismatched`);
  }

  const occupied = new Set((calendar.reservations || [])
    .filter(isActiveCalendarReservation)
    .filter((row) => !(row.campaignId === campaignId && selectedOldCalendarKeys.has(calendarAssignmentKey(row))))
    .map(slotKey));
  const plannedSlots = new Set();
  const minPublishMillis = now.getTime() + minFutureMinutes * 60_000;
  const assignments = [];
  let approvedCoversCache = null;
  for (const oldRow of selectedOldRows.sort((a, b) =>
    a.supportLang.localeCompare(b.supportLang)
    || a.videoType.localeCompare(b.videoType)
    || String(a.targetLang || a.bundleKey).localeCompare(String(b.targetLang || b.bundleKey)))) {
    const channel = channelForSupport(channels, oldRow.supportLang);
    assert(channel, `${oldRow.supportLang}: channel config is missing`);
    const longAllowed = longVideoUploadAllowed(channels, channel);
    const requestedContentScope = oldRow.videoType === "polyglot"
      ? (scopeUpgrades[oldRow.assignmentKey] || scopeDowngrades[oldRow.assignmentKey] || oldRow.contentScope || "full")
      : "";
    if (oldRow.videoType === "polyglot" && scopeUpgrades[oldRow.assignmentKey] === "full" && !longAllowed) {
      assert(false, `${oldRow.supportLang}: full Polyglot upgrade requires longVideoUploadAllowed=true`);
    }
    const autoFallbackToShort = oldRow.videoType === "polyglot"
      && requestedContentScope === "full"
      && !longAllowed;
    const contentScope = autoFallbackToShort ? "short_unverified" : requestedContentScope;
    const productionReadiness = resolveYoutubeVideoProductionReadiness(channels, channel, oldRow.supportLang);
    assert(productionReadiness.ready, `${oldRow.supportLang}: video production preflight blocked (${productionReadiness.reason}); keep this support as a separate tail until readiness is restored`);
    const customThumbnailAllowed = channel.customThumbnailUploadAllowed === true;
    const carryForwardCustomThumbnail = customThumbnailAllowed
      && oldRow.thumbnail?.mode === "custom"
      && oldRow.thumbnail?.ready === true
      && oldRow.thumbnail?.path
      && oldRow.thumbnail?.manifestPath
      && oldRow.thumbnail?.sha256;
    let resolvedThumbnail = carryForwardCustomThumbnail
      ? structuredClone(oldRow.thumbnail)
      : { mode: "first_frame_auto", ready: true, reason: "custom_thumbnail_disabled_for_channel" };
    if (customThumbnailAllowed && !carryForwardCustomThumbnail) {
      if (approvedCoversCache === null) {
        approvedCoversCache = fs.existsSync("config/youtube-cover-assets.json")
          ? loadApprovedCovers("config/youtube-cover-assets.json").covers
          : [];
      }
      const upgradedCover = resolveCoverReadiness({
        candidate: { ...oldRow, contentScope, assignmentKey: "" },
        channel,
        covers: approvedCoversCache,
      });
      assert(
        upgradedCover?.mode === "custom" && upgradedCover?.ready === true,
        `${oldRow.supportLang}: partial recovery requires the exact approved source-campaign custom cover (${upgradedCover?.reason || "missing"})`,
      );
      resolvedThumbnail = upgradedCover;
    }
    const row = {
      ...oldRow,
      sourceAssignmentKey: oldRow.assignmentKey,
      sourceRouteKey: oldRow.sourceRouteKey || "",
      sourceYoutubeEnvironment: oldRow.sourceYoutubeEnvironment || "",
      requestedContentScope,
      contentScope,
      cardLimit: oldRow.videoType === "polyglot" ? 0 : oldRow.cardLimit,
      maxDurationSeconds: oldRow.videoType === "polyglot"
        ? (contentScope === "short_unverified" || !longAllowed ? SHORT_MAX_SECONDS : 0)
        : oldRow.maxDurationSeconds,
      longVideoUploadAllowed: oldRow.videoType === "polyglot" ? longAllowed : oldRow.longVideoUploadAllowed,
      autoFallbackReason: autoFallbackToShort ? "long_video_upload_not_confirmed" : "",
      productionReadiness,
      thumbnail: resolvedThumbnail,
      youtubeVideoId: undefined,
      youtubeVideoUrl: undefined,
      status: "planned",
    };
    row.polyglotKey = row.videoType === "polyglot"
      ? ["polyglot", row.setId, row.supportLang, row.bundleKey, row.targetLangsHash, contentScope].join(":")
      : "";
    row.assignmentKey = assignmentKey(row);
    row.calendarAssignmentKey = calendarAssignmentKey(row);
    const perChannelPolicy = channelPolicy(policy, channel.key);
    const startDate = ymdInZone(new Date(minPublishMillis), perChannelPolicy.timeZone);
    const slot = findFreeSlot({
      channelKey: channel.key,
      perChannelPolicy,
      baseDate: startDate,
      baseOccupiedSlotKeys: occupied,
      plannedSlotKeys: plannedSlots,
      preferredFreeOrdinal: null,
      minPublishMillis,
      fillDayGaps: perChannelPolicy.fillEarliestAvailable,
    });
    row.publishAt = slot.publishAt;
    row.timeZone = slot.timeZone;
    row.localDate = slot.localDate;
    row.localTime = slot.localTime;
    row.localSlotIndex = slot.localSlotIndex;
    row.slotKey = slotKey({ channelKey: channel.key, publishAt: slot.publishAt });
    plannedSlots.add(row.slotKey);
    assignments.push(row);
  }

  const generatedAt = now.toISOString();
  const routeKeys = [...new Set(assignments.map((row) => row.routeKey).filter(Boolean))].sort();
  const routeCounts = Object.fromEntries(routeKeys.map((route) => [route, assignments.filter((row) => row.routeKey === route).length]));
  const customThumbnailCount = assignments.filter((row) => row.thumbnail?.mode === "custom").length;
  const playlistCreateCount = assignments.filter((row) => row.playlist?.state === "verified_absent").length;
  const ordinaryCount = assignments.filter((row) => row.videoType === "ordinary").length;
  const polyglotCount = assignments.filter((row) => row.videoType === "polyglot").length;
  const ordinaryCountsBySupport = selectedSupports.map((support) => assignments.filter((row) => row.supportLang === support && row.videoType === "ordinary").length);
  const polyglotCountsBySupport = selectedSupports.map((support) => assignments.filter((row) => row.supportLang === support && row.videoType === "polyglot").length);
  const estimatedUsage = {
    estimatedVideoUploadCalls: assignments.length,
    estimatedPlaylistItemInsertUnits: assignments.length * 50,
    estimatedPlaylistCreateUnitsMaximum: playlistCreateCount * 50,
    estimatedThumbnailSetUnits: customThumbnailCount * 50,
  };
  estimatedUsage.estimatedGeneralQuotaUnitsMaximum = estimatedUsage.estimatedPlaylistItemInsertUnits + estimatedUsage.estimatedPlaylistCreateUnitsMaximum + estimatedUsage.estimatedThumbnailSetUnits;
  estimatedUsage.byRoute = Object.fromEntries(Object.keys(routeCounts).map((route) => {
    const rows = assignments.filter((row) => row.routeKey === route);
    const creates = rows.filter((row) => row.playlist?.state === "verified_absent").length;
    const thumbnails = rows.filter((row) => row.thumbnail?.mode === "custom").length;
    return [route, {
      estimatedVideoUploadCalls: rows.length,
      estimatedGeneralQuotaUnitsMaximum: rows.length * 50 + creates * 50 + thumbnails * 50,
    }];
  }));
  const core = {
    schemaVersion: 1,
    generatedAt,
    mode: "partial_recovery_no_spend_plan",
    setId: oldCampaign.setId,
    inputs: {
      supports: selectedSupports.join(","),
      supportCount: selectedSupports.length,
      ordinarySupportCount: new Set(assignments.filter((row) => row.videoType === "ordinary").map((row) => row.supportLang)).size,
      polyglotSupportCount: new Set(assignments.filter((row) => row.videoType === "polyglot").map((row) => row.supportLang)).size,
      ordinaryPerChannel: Math.max(0, ...ordinaryCountsBySupport),
      // A partial recovery may contain different numbers of ordinary rows per
      // support language. The dispatch preflight must preserve that exact tail
      // instead of treating the largest per-support count as a full-wave rule.
      allowPartialOrdinaryTail: true,
      polyglotPerChannel: Math.max(0, ...polyglotCountsBySupport),
      // A recovery can carry more than one distinct Polyglot product for one
      // support (for example romance_core plus east_asia_core). Keep each
      // immutable row and let the per-channel worker execute them serially.
      allowPartialPolyglotTail: polyglotCount > 0,
      assignmentKeys: assignments.map((row) => row.assignmentKey),
      startDate: "auto",
      minFutureMinutes,
      maxSnapshotAgeMinutes: maxEvidenceAgeMinutes,
      partialRecoveryOfCampaignId: campaignId,
      ...(offlineDeckRevision ? { expectedOfflineDeckSha256: offlineDeckRevision.fingerprint.sha256 } : {}),
      polyglotScopeUpgrades: Object.entries(scopeUpgrades).map(([sourceAssignmentKey, contentScope]) => ({ sourceAssignmentKey, contentScope })),
      polyglotScopeDowngrades: Object.entries(scopeDowngrades).map(([sourceAssignmentKey, contentScope]) => ({ sourceAssignmentKey, contentScope })),
      automaticPolyglotScopeDowngrades: assignments
        .filter((row) => row.videoType === "polyglot" && row.autoFallbackReason === "long_video_upload_not_confirmed")
        .map((row) => ({ sourceAssignmentKey: row.sourceAssignmentKey, contentScope: row.contentScope })),
    },
    evidence: {
      partialRecoveryCampaign: { campaignId, manifestHash: oldCampaign.manifestHash, status: oldCampaign.status, scopeUpgrades, scopeDowngrades },
      routeMigrations: assignments
        .filter((row) => row.sourceRouteKey && row.sourceRouteKey !== row.routeKey)
        .map((row) => ({ supportLang: row.supportLang, sourceRouteKey: row.sourceRouteKey, routeKey: row.routeKey })),
      routeControlReports: evidence,
      sourceFingerprints: {
        ...(oldCampaign.evidence?.sourceFingerprints || {}),
        ...(offlineDeckRevision ? { offlineDeck: offlineDeckRevision.fingerprint } : {}),
      },
      deckSource: oldCampaign.evidence?.deckSource || {},
      ...(offlineDeckRevision ? { offlineDeckRevision: offlineDeckRevision.evidence } : {}),
    },
    summary: {
      applyReady: true,
      blockerCount: 0,
      warningCount: assignments.filter((row) => row.contentScope === "short_unverified").length,
      supportCount: selectedSupports.length,
      ordinaryCount,
      polyglotCount,
      assignmentCount: assignments.length,
      firstPublishAt: assignments.map((row) => row.publishAt).sort()[0],
      lastPublishAt: assignments.map((row) => row.publishAt).sort().at(-1),
      customThumbnailCount,
      automaticThumbnailCount: assignments.length - customThumbnailCount,
      existingPlaylistCount: assignments.length - playlistCreateCount,
      playlistCreateCount,
      playlistCreateCountMaximum: playlistCreateCount,
      routeCounts,
    },
    estimatedUsage,
    blockers: [],
    warnings: assignments.filter((row) => row.contentScope === "short_unverified").map((row) => `${row.supportLang}: short_unverified <=895s`),
    assignments,
  };
  const identityHash = sha256Json({ setId: core.setId, inputs: core.inputs, evidence: core.evidence.routeControlReports, assignments });
  const manifest = { ...core, campaignId: `yt-${core.setId}-${generatedAt.slice(0, 10)}-${identityHash.slice(0, 12)}` };
  manifest.manifestHash = sha256Json(manifest);
  verifyCampaignManifest(manifest);

  const changedAt = now.toISOString();
  const nextRegistry = structuredClone(registry);
  const nextOldCampaign = nextRegistry.campaigns.find((row) => row.campaignId === campaignId);
  nextOldCampaign.assignmentKeys = (nextOldCampaign.assignmentKeys || []).filter((key) => !selectedOldKeys.has(key));
  nextOldCampaign.slotKeys = (nextOldCampaign.slotKeys || []).filter((key) => !selectedOldSlotKeys.has(key));
  nextOldCampaign.partialRecoveryCampaignIds = [...new Set([...(nextOldCampaign.partialRecoveryCampaignIds || []), manifest.campaignId])];
  for (const row of nextOldCampaign.assignments || []) {
    if (!selectedOldKeys.has(row.assignmentKey)) continue;
    row.status = "superseded_partial_recovery";
    row.supersededAt = changedAt;
    row.supersededByCampaignId = manifest.campaignId;
  }
  nextRegistry.campaigns.push({
    schemaVersion: 1,
    campaignId: manifest.campaignId,
    manifestHash: manifest.manifestHash,
    setId: manifest.setId,
    status: "claimed",
    claimedAt: changedAt,
    generatedAt: manifest.generatedAt,
    manifestPath: path.join("config/youtube-publication-campaign-plans", `${manifest.campaignId}.json`),
    recoveryOfCampaignId: campaignId,
    inputs: manifest.inputs,
    summary: manifest.summary,
    evidence: manifest.evidence,
    assignmentKeys: manifest.assignments.map((row) => row.assignmentKey),
    slotKeys: manifest.assignments.map((row) => row.slotKey),
    assignments: manifest.assignments.map(campaignAssignment),
  });

  const nextCalendar = structuredClone(calendar);
  for (const row of nextCalendar.reservations || []) {
    if (row.campaignId !== campaignId || !selectedOldCalendarKeys.has(calendarAssignmentKey(row)) || !isActiveCalendarReservation(row)) continue;
    row.status = "superseded_partial_recovery";
    row.supersededAt = changedAt;
    row.supersededByCampaignId = manifest.campaignId;
    row.updatedAt = changedAt;
  }
  for (const row of manifest.assignments) {
    nextCalendar.reservations.push({
      schemaVersion: 1,
      campaignId: manifest.campaignId,
      campaignManifestHash: manifest.manifestHash,
      status: "campaign_claimed",
      source: "youtube-publication-campaign-partial-recovery",
      videoType: row.videoType,
      setId: row.setId,
      supportLang: row.supportLang,
      targetLang: row.targetLang || "",
      targetLangs: row.targetLangs || [],
      targetLangsHash: row.targetLangsHash || "",
      bundleKey: row.bundleKey || "",
      contentScope: row.contentScope || "",
      polyglotKey: row.polyglotKey || "",
      channelKey: row.channelKey,
      youtubeChannelId: row.youtubeChannelId,
      publishAt: row.publishAt,
      timeZone: row.timeZone,
      localDate: row.localDate,
      localTime: row.localTime,
      localSlotIndex: row.localSlotIndex,
      createdAt: changedAt,
      updatedAt: changedAt,
    });
  }
  return { manifest, nextRegistry, nextCalendar };
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(`node scripts/create-youtube-partial-recovery-campaign.mjs --campaign-id=<id> (--supports=JA,RU | --assignment-keys-file=<keys.json>) --control-reports=<a.json,b.json> [--expected-offline-deck-sha256=<sha256>] [--polyglot-scope-upgrades-file=<json>] [--polyglot-scope-downgrades-file=<json>] [--generated-at=<ISO>] [--apply --confirm=${CONFIRM}]`);
    return;
  }
  assert(options.campaignId && (options.supports || options.assignmentKeysFile) && options.controlReports, "--campaign-id, --control-reports and either --supports or --assignment-keys-file are required");
  if (options.apply) assert(options.confirm === CONFIRM, `--apply requires --confirm=${CONFIRM}`);
  const now = options.generatedAt ? new Date(options.generatedAt) : new Date();
  assert(Number.isFinite(now.getTime()), `invalid --generated-at: ${options.generatedAt}`);
  const polyglotScopeUpgrades = options.polyglotScopeUpgradesFile ? readJson(options.polyglotScopeUpgradesFile) : {};
  assert(polyglotScopeUpgrades && typeof polyglotScopeUpgrades === "object" && !Array.isArray(polyglotScopeUpgrades), "--polyglot-scope-upgrades-file must contain an object keyed by source assignmentKey");
  const polyglotScopeDowngrades = options.polyglotScopeDowngradesFile ? readJson(options.polyglotScopeDowngradesFile) : {};
  assert(polyglotScopeDowngrades && typeof polyglotScopeDowngrades === "object" && !Array.isArray(polyglotScopeDowngrades), "--polyglot-scope-downgrades-file must contain an object keyed by source assignmentKey");
  const result = buildPartialRecovery({
    registry: readJson(options.registry),
    calendar: readJson(options.calendar),
    channels: readJson(options.channels),
    routing: loadCanonicalSupportRouting({ routingPath: options.routing, channelsPath: options.channels }),
    policy: readJson(options.policy),
    controlReports: String(options.controlReports).split(",").map(readJson),
    campaignId: options.campaignId,
    supports: options.supports,
    assignmentKeys: options.assignmentKeysFile
      ? (Array.isArray(readJson(options.assignmentKeysFile)) ? readJson(options.assignmentKeysFile) : readJson(options.assignmentKeysFile).assignmentKeys)
      : [],
    polyglotScopeUpgrades,
    polyglotScopeDowngrades,
    expectedOfflineDeckSha256: options.expectedOfflineDeckSha256,
    now,
    minFutureMinutes: options.minFutureMinutes,
    maxEvidenceAgeMinutes: options.maxEvidenceAgeMinutes,
  });
  const output = options.output || `outputs/youtube-partial-recovery-${result.manifest.campaignId}.json`;
  writeJsonAtomic(output, result.manifest);
  if (options.apply) {
    writeJsonAtomic(options.registry, result.nextRegistry);
    writeJsonAtomic(options.calendar, result.nextCalendar);
    writeJsonAtomic(path.join(options.plansDir, `${result.manifest.campaignId}.json`), result.manifest);
  }
  console.log(JSON.stringify({
    mode: options.apply ? "apply" : "dry_run",
    campaignId: result.manifest.campaignId,
    manifestHash: result.manifest.manifestHash,
    summary: result.manifest.summary,
    estimatedUsage: result.manifest.estimatedUsage,
  }, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  try { main(); } catch (error) { console.error(error.stack || error.message); process.exit(1); }
}
