#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { readYoutubeDurableJson, serializeYoutubeDurableJson } from "./lib/youtube-durable-json.mjs";
import { calendarAssignmentKey as semanticCalendarAssignmentKey } from "./lib/youtube-publication-control.mjs";

const DEFAULT_ARTIFACT_DIR = ".state-artifact";
const DEFAULT_SUMMARY_PATH = "outputs/youtube-publish-state-merge-github.json";
const LIVE_AUDIT_PUBLICATIONS_PATH = "outputs/youtube-live-publications-github.json";
const LIVE_AUDIT_PUBLICATIONS_BASENAME = "youtube-live-publications-github.json";

function parseArgs(argv) {
  const options = {
    artifactDir: DEFAULT_ARTIFACT_DIR,
    repoRoot: process.cwd(),
    summary: DEFAULT_SUMMARY_PATH,
    thumbnailStateOnly: false,
  };
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg.startsWith("--artifact-dir=")) options.artifactDir = arg.slice("--artifact-dir=".length);
    else if (arg.startsWith("--repo-root=")) options.repoRoot = arg.slice("--repo-root=".length);
    else if (arg.startsWith("--summary=")) options.summary = arg.slice("--summary=".length);
    else if (arg === "--thumbnail-state-only") options.thumbnailStateOnly = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function usage() {
  return [
    "Usage:",
    "  node scripts/merge-youtube-publish-state.mjs --artifact-dir=.state-artifact",
    "  node scripts/merge-youtube-publish-state.mjs --artifact-dir=.state-artifact --thumbnail-state-only",
    "",
    "Merges non-secret YouTube publish state from a GitHub Actions artifact into",
    "the current checkout without overwriting newer local state for existing keys.",
  ].join("\n");
}

function readJson(filePath) {
  return readYoutubeDurableJson(filePath);
}

function writeJsonIfChanged(filePath, data, serialize = (value) => `${JSON.stringify(value, null, 2)}\n`) {
  const next = serialize(data);
  const current = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  if (current === next) return false;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, next, "utf8");
  return true;
}

function normalizeLanguageCode(value) {
  return String(value || "").trim().replace(/_/g, "-").toUpperCase();
}

function assignmentKey(row = {}) {
  return [
    row.setId || "",
    normalizeLanguageCode(row.supportLang),
    normalizeLanguageCode(row.targetLang),
    row.channelKey || "",
  ].join("|");
}

function calendarAssignmentKey(row = {}) {
  return semanticCalendarAssignmentKey(row);
}

function publicationKey(row = {}) {
  return [
    row.setId || "",
    normalizeLanguageCode(row.supportLang),
    normalizeLanguageCode(row.targetLang),
    row.youtubeVideoId || "",
  ].join("|");
}

function polyglotVideoKey(row = {}) {
  return [
    row.setId || "",
    normalizeLanguageCode(row.supportLang),
    row.youtubeVideoId || "",
  ].join("|");
}

function isEmpty(value) {
  return value === undefined || value === null || value === "";
}

function fillMissing(existing, incoming, fields) {
  let changed = false;
  for (const field of fields) {
    if (isEmpty(existing[field]) && !isEmpty(incoming[field])) {
      existing[field] = incoming[field];
      changed = true;
    }
  }
  return changed;
}

function isPolyglotRow(row = {}) {
  return row.videoType === "polyglot"
    || String(row.polyglotKey || "").startsWith("polyglot:")
    || normalizeLanguageCode(row.targetLang || row.targetLangsCsv).includes(",");
}

function assignIfChanged(existing, incoming, field) {
  if (isEmpty(incoming[field])) return false;
  const currentValue = JSON.stringify(existing[field] ?? null);
  const nextValue = JSON.stringify(incoming[field]);
  if (currentValue === nextValue) return false;
  existing[field] = incoming[field];
  return true;
}

function repairPolyglotPublicationIdentity(existing, incoming) {
  if (!isPolyglotRow(incoming)) return false;
  let changed = false;
  for (const field of [
    "videoType",
    "polyglotKey",
    "bundleKey",
    "bundleLabel",
    "contentScope",
    "wordLimit",
    "videoDurationSeconds",
    "maxDurationSeconds",
    "durationGate",
    "targetLangs",
    "targetLangsCsv",
    "targetLangsHash",
    "targetLang",
  ]) {
    changed = assignIfChanged(existing, incoming, field) || changed;
  }
  if (String(incoming.playlist_key || "").startsWith("POLYGLOT__")) {
    changed = assignIfChanged(existing, incoming, "playlist_key") || changed;
  } else {
    changed = fillMissing(existing, incoming, ["playlist_key"]) || changed;
  }
  return changed;
}

function mergeAuthoritativeReadback(existing, incoming) {
  const status = incoming.youtubeStatus || incoming.readback || {};
  let changed = false;
  if (!isEmpty(status.privacyStatus)) changed = assignIfChanged(existing, status, "privacyStatus") || changed;
  if (!isEmpty(status.publishAt)) {
    changed = assignIfChanged(existing, status, "publishAt") || changed;
    changed = assignIfChanged(existing, { scheduledPublishAt: status.publishAt }, "scheduledPublishAt") || changed;
  }
  if (!isEmpty(incoming.lastReadbackAt)) changed = assignIfChanged(existing, incoming, "lastReadbackAt") || changed;
  if (Object.keys(status).length) changed = assignIfChanged(existing, { readback: status }, "readback") || changed;
  changed = assignIfChanged(existing, { liveReadbackPresent: true }, "liveReadbackPresent") || changed;
  return changed;
}

function mergePlaylistRepairReceipt(existing, incoming) {
  if (!incoming.playlistInsertRepairedAt || !incoming.playlistItemId) return false;
  let changed = false;
  for (const field of [
    "youtubePlaylistId",
    "youtubePlaylistUrl",
    "playlistItemId",
    "publicationStatus",
    "lastReadbackAt",
    "playlistCreateRepairedAt",
    "playlistCreateRepairStatus",
    "playlistInsertRepairedAt",
    "playlistInsertRepairStatus",
    "playlistInsertRepairGithubRunId",
    "playlistInsertRepairGithubRunUrl",
    "playlistInsertRepairNote",
    "readback",
  ]) {
    changed = assignIfChanged(existing, incoming, field) || changed;
  }
  for (const field of [
    "needsPlaylistCreate",
    "needsPlaylistInsert",
    "playlistCreateDeferredError",
    "playlistInsertDeferredError",
    "postUploadError",
  ]) {
    if (Object.hasOwn(existing, field)) {
      delete existing[field];
      changed = true;
    }
  }
  return changed;
}

function mergePublications(currentRegistry, incomingRegistry, { authoritativeReadback = false } = {}) {
  const currentRows = currentRegistry.publications || [];
  const incomingRows = (incomingRegistry.publications || []).filter((row) => row?.youtubeVideoId);
  currentRegistry.publications = currentRows;
  const byKey = new Map(currentRows.map((row) => [publicationKey(row), row]));
  const byPolyglotVideoKey = new Map(currentRows
    .filter((row) => row.youtubeVideoId)
    .map((row) => [polyglotVideoKey(row), row]));
  const summary = { created: 0, updated: 0, skipped: 0 };

  for (const incoming of incomingRows) {
    const key = publicationKey(incoming);
    const existing = byKey.get(key) || (isPolyglotRow(incoming) ? byPolyglotVideoKey.get(polyglotVideoKey(incoming)) : null);
    if (!existing) {
      const created = { ...incoming };
      if (authoritativeReadback) mergeAuthoritativeReadback(created, incoming);
      currentRows.push(created);
      byKey.set(key, created);
      if (isPolyglotRow(created)) byPolyglotVideoKey.set(polyglotVideoKey(created), created);
      summary.created += 1;
      continue;
    }

    let changed = fillMissing(existing, incoming, [
      "title",
      "youtubeVideoUrl",
      "youtubePlaylistId",
      "youtubePlaylistUrl",
      "playlistItemId",
      "youtubeChannelId",
      "channelHandle",
      "playlist_key",
      "videoType",
      "polyglotKey",
      "bundleKey",
      "bundleLabel",
      "contentScope",
      "wordLimit",
      "videoDurationSeconds",
      "maxDurationSeconds",
      "durationGate",
      "targetLangs",
      "targetLangsCsv",
      "targetLangsHash",
      "targetLang",
      "privacyStatus",
      "publishAt",
      "scheduledPublishAt",
      "desiredPrivacyStatus",
      "thumbnailUploadMode",
      "thumbnailSource",
      "thumbnailFallbackReason",
      "metadataSource",
      "metadataModel",
      "githubRunId",
      "githubRunUrl",
      "campaignId",
      "campaignManifestHash",
      "postUploadError",
      "playlistCreateDeferredError",
      "playlistInsertDeferredError",
      "thumbnailSetError",
      "uploadedAt",
      "lastReadbackAt",
    ]);
    changed = repairPolyglotPublicationIdentity(existing, incoming) || changed;
    changed = mergePlaylistRepairReceipt(existing, incoming) || changed;
    if (authoritativeReadback) changed = mergeAuthoritativeReadback(existing, incoming) || changed;
    if (existing.thumbnailSet !== true && incoming.thumbnailSet === true) {
      existing.thumbnailSet = true;
      changed = true;
    }
    if (!existing.readback && incoming.readback) {
      existing.readback = incoming.readback;
      changed = true;
    }
    if (changed) summary.updated += 1;
    else summary.skipped += 1;
  }

  return summary;
}

function samePublicationIdentity(current, incoming) {
  return String(current.setId || "") === String(incoming.setId || "")
    && normalizeLanguageCode(current.supportLang) === normalizeLanguageCode(incoming.supportLang)
    && String(current.videoType || "ordinary") === String(incoming.videoType || "ordinary")
    && normalizeLanguageCode(current.targetLang || current.targetLangsCsv)
      === normalizeLanguageCode(incoming.targetLang || incoming.targetLangsCsv);
}

function copyNewerTimestamp(current, incoming, field) {
  if (isEmpty(incoming[field])) return false;
  const currentTime = Date.parse(current[field] || 0) || 0;
  const incomingTime = Date.parse(incoming[field]) || 0;
  if (incomingTime <= currentTime) return false;
  current[field] = incoming[field];
  return true;
}

function mergeThumbnailStateOnly(currentRegistry, incomingRegistry, allowedVideoIds) {
  const currentRows = currentRegistry.publications || [];
  const incomingRows = (incomingRegistry.publications || [])
    .filter((row) => row?.youtubeVideoId && row.thumbnailSet === true && allowedVideoIds.has(row.youtubeVideoId));
  const byVideoId = new Map();
  for (const row of currentRows) {
    if (!row?.youtubeVideoId) continue;
    const rows = byVideoId.get(row.youtubeVideoId) || [];
    rows.push(row);
    byVideoId.set(row.youtubeVideoId, rows);
  }
  const summary = { created: 0, updated: 0, skipped: 0 };

  for (const incoming of incomingRows) {
    const matches = byVideoId.get(incoming.youtubeVideoId) || [];
    if (matches.length === 0) {
      summary.skipped += 1;
      continue;
    }
    const missingMatches = matches.filter((row) => row.thumbnailSet === false);
    if (missingMatches.length === 0) {
      summary.skipped += 1;
      continue;
    }
    if (missingMatches.length !== 1) {
      throw new Error(`Thumbnail-state merge requires one current thumbnailSet=false row for video ${incoming.youtubeVideoId}, got ${missingMatches.length}`);
    }
    const current = missingMatches[0];
    if (!samePublicationIdentity(current, incoming)) {
      throw new Error(`Thumbnail-state identity mismatch for video ${incoming.youtubeVideoId}`);
    }
    current.thumbnailSet = true;
    for (const field of ["thumbnailUploadMode", "thumbnailSource"]) {
      if (isEmpty(current[field]) && !isEmpty(incoming[field])) current[field] = incoming[field];
    }
    for (const field of ["thumbnailUploadedAt", "lastThumbnailReadbackAt", "lastReadbackAt"]) {
      copyNewerTimestamp(current, incoming, field);
    }
    for (const field of ["thumbnailSetError", "needsThumbnailPermission"]) {
      if (Object.hasOwn(current, field) && !Object.hasOwn(incoming, field)) delete current[field];
    }
    summary.updated += 1;
  }

  return summary;
}

function publicationRegistryWithRows(registry, rows) {
  return { ...registry, publications: rows };
}

function publicationByAssignment(registry) {
  const byAssignment = new Map();
  for (const row of registry.publications || []) {
    if (!row?.youtubeVideoId) continue;
    const key = calendarAssignmentKey(row);
    const previous = byAssignment.get(key);
    const previousTime = Date.parse(previous?.lastReadbackAt || previous?.uploadedAt || 0) || 0;
    const rowTime = Date.parse(row.lastReadbackAt || row.uploadedAt || 0) || 0;
    if (!previous || rowTime >= previousTime) byAssignment.set(key, row);
  }
  return byAssignment;
}

function enrichCalendarRow(row, publication) {
  if (!publication) return false;
  return fillMissing(row, publication, [
    "youtubeVideoId",
    "youtubePlaylistId",
    "playlistItemId",
  ]);
}

function hasCalendarBackingPublication(row, publication) {
  return Boolean(row?.youtubeVideoId || publication?.youtubeVideoId);
}

function mergeCalendar(currentCalendar, incomingCalendar, currentPublications) {
  const currentRows = currentCalendar.reservations || [];
  const incomingRows = incomingCalendar.reservations || [];
  currentCalendar.reservations = currentRows;
  const byAssignment = new Map(currentRows.map((row) => [calendarAssignmentKey(row), row]));
  const publicationsByAssignment = publicationByAssignment(currentPublications);
  const summary = { created: 0, updated: 0, skipped: 0 };

  for (const incoming of incomingRows) {
    if (!incoming?.setId || !incoming?.supportLang || !incoming?.targetLang || !incoming?.channelKey) {
      summary.skipped += 1;
      continue;
    }
    const key = calendarAssignmentKey(incoming);
    const publication = publicationsByAssignment.get(key);
    const existing = byAssignment.get(key);
    if (!existing) {
      if (!hasCalendarBackingPublication(incoming, publication)) {
        summary.skipped += 1;
        continue;
      }
      const next = { ...incoming };
      enrichCalendarRow(next, publication);
      currentRows.push(next);
      byAssignment.set(key, next);
      summary.created += 1;
      continue;
    }

    let changed = fillMissing(existing, incoming, [
      "videoType",
      "polyglotKey",
      "bundleKey",
      "bundleLabel",
      "contentScope",
      "targetLangs",
      "targetLangsCsv",
      "targetLangsHash",
      "youtubeChannelId",
      "youtubeVideoId",
      "youtubePlaylistId",
      "playlistItemId",
      "publishAt",
      "timeZone",
      "localDate",
      "localTime",
      "localSlotIndex",
      "localDayOffset",
      "slotOrdinal",
      "source",
      "policyPath",
      "metadataFile",
      "title",
      "playlist_key",
      "githubRunId",
      "githubRunUrl",
      "createdAt",
      "updatedAt",
    ]);
    if (!Array.isArray(existing.analyticsCheckpointsAt) || existing.analyticsCheckpointsAt.length === 0) {
      if (Array.isArray(incoming.analyticsCheckpointsAt) && incoming.analyticsCheckpointsAt.length > 0) {
        existing.analyticsCheckpointsAt = incoming.analyticsCheckpointsAt;
        changed = true;
      }
    }
    changed = enrichCalendarRow(existing, publication) || changed;
    if (changed) summary.updated += 1;
    else summary.skipped += 1;
  }

  return summary;
}

function mergePlaylists(currentRegistry, incomingRegistry) {
  const currentRows = currentRegistry.playlists || [];
  const incomingRows = incomingRegistry.playlists || [];
  currentRegistry.playlists = currentRows;
  const byKey = new Map(currentRows.map((row) => [row.playlist_key || row.key || "", row]));
  const summary = { created: 0, updated: 0, skipped: 0 };

  for (const incoming of incomingRows) {
    const key = incoming.playlist_key || incoming.key || "";
    if (!key) {
      summary.skipped += 1;
      continue;
    }
    const existing = byKey.get(key);
    if (!existing) {
      currentRows.push(incoming);
      byKey.set(key, incoming);
      summary.created += 1;
      continue;
    }

    let changed = fillMissing(existing, incoming, [
      "supportLang",
      "targetLang",
      "courseFamily",
      "levelOrTrack",
      "variantOrYear",
      "channelKey",
      "youtube_channel_id",
      "youtube_playlist_id",
      "title",
      "description",
      "titleReviewStatus",
      "createdAt",
      "lastReadbackAt",
    ]);
    if (String(existing.status || "") === "planned" && String(incoming.status || "").startsWith("created_")) {
      existing.status = incoming.status;
      changed = true;
    }
    if (changed) summary.updated += 1;
    else summary.skipped += 1;
  }

  return summary;
}

function mergeChannels(currentRegistry, incomingRegistry) {
  const currentRows = currentRegistry.channels || [];
  const incomingRows = incomingRegistry.channels || [];
  const byKey = new Map(currentRows.map((row) => [row.key || "", row]));
  const summary = { updated: 0, skipped: 0 };

  for (const incoming of incomingRows) {
    const key = incoming.key || "";
    const existing = byKey.get(key);
    if (!key || !existing) {
      summary.skipped += 1;
      continue;
    }
    let changed = false;
    if (incoming.customThumbnailUploadAllowed === false && existing.customThumbnailUploadAllowed !== false) {
      existing.customThumbnailUploadAllowed = false;
      changed = true;
    }
    if (incoming.thumbnailFallbackMode && !existing.thumbnailFallbackMode) {
      existing.thumbnailFallbackMode = incoming.thumbnailFallbackMode;
      changed = true;
    }
    if (Array.isArray(incoming.notes) && incoming.notes.length) {
      existing.notes = Array.isArray(existing.notes) ? existing.notes : [];
      for (const note of incoming.notes) {
        if (!existing.notes.includes(note)) {
          existing.notes.push(note);
          changed = true;
        }
      }
    }
    if (changed) summary.updated += 1;
    else summary.skipped += 1;
  }

  return summary;
}

function mergePolyglotProgress(currentRegistry, incomingRegistry) {
  const currentRows = currentRegistry.items || [];
  const incomingRows = incomingRegistry.items || [];
  currentRegistry.items = currentRows;
  const byKey = new Map(currentRows.map((row) => [row.polyglotKey || "", row]));
  const summary = { created: 0, updated: 0, skipped: 0 };

  for (const incoming of incomingRows) {
    const key = incoming.polyglotKey || "";
    if (!key) {
      summary.skipped += 1;
      continue;
    }
    const existing = byKey.get(key);
    if (!existing) {
      currentRows.push(incoming);
      byKey.set(key, incoming);
      summary.created += 1;
      continue;
    }

    let changed = fillMissing(existing, incoming, [
      "status",
      "videoType",
      "setId",
      "supportLang",
      "bundleKey",
      "bundleLabel",
      "contentScope",
      "wordLimit",
      "videoDurationSeconds",
      "maxDurationSeconds",
      "targetLangs",
      "targetLangsCsv",
      "targetLangsHash",
      "youtubeVideoId",
      "youtubeVideoUrl",
      "youtubePlaylistId",
      "playlistItemId",
      "channelKey",
      "privacyStatus",
      "publishAt",
      "githubRunId",
      "githubRunUrl",
      "createdAt"
    ]);
    if (incoming.updatedAt && (!existing.updatedAt || new Date(incoming.updatedAt) > new Date(existing.updatedAt))) {
      existing.updatedAt = incoming.updatedAt;
      existing.status = incoming.status;
      changed = true;
    }
    if (changed) summary.updated += 1;
    else summary.skipped += 1;
  }
  return summary;
}



function loadPair(repoRoot, artifactDir, relativePath, fallback) {
  const currentPath = path.join(repoRoot, relativePath);
  const incomingPath = path.join(artifactDir, relativePath);
  const current = fs.existsSync(currentPath) ? readJson(currentPath) : fallback();
  const incoming = fs.existsSync(incomingPath) ? readJson(incomingPath) : fallback();
  return { currentPath, incomingPath, current, incoming, hasIncoming: fs.existsSync(incomingPath) };
}

function resolveArtifactPath(artifactDir, relativePath, basename) {
  const candidates = [
    path.join(artifactDir, relativePath),
    path.join(artifactDir, basename),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || "";
}

function mergeYoutubePublishState(options) {
  const repoRoot = path.resolve(options.repoRoot);
  const artifactDir = path.resolve(options.artifactDir);
  const summary = {
    artifactDir,
    mergedAt: new Date().toISOString(),
    filesChanged: [],
    publications: { created: 0, updated: 0, skipped: 0 },
    calendar: { created: 0, updated: 0, skipped: 0 },
    playlists: { created: 0, updated: 0, skipped: 0 },
    channels: { updated: 0, skipped: 0 },
    liveAudit: { created: 0, updated: 0, skipped: 0, hasIncoming: false, sourcePath: "" },
  };

  if (options.thumbnailStateOnly) {
    const ledgerPath = resolveArtifactPath(
      artifactDir,
      "outputs/youtube-thumbnail-ledger.jsonl",
      "youtube-thumbnail-ledger.jsonl",
    );
    if (!ledgerPath) throw new Error("Thumbnail-state merge requires youtube-thumbnail-ledger.jsonl");
    const ledgerRows = fs.readFileSync(ledgerPath, "utf8")
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line));
    const allowedVideoIds = new Set(ledgerRows
      .filter((row) => row.action === "youtube_set_video_thumbnail" && row.status === "custom_thumbnail_set")
      .map((row) => String(row.videoId || ""))
      .filter(Boolean));
    if (!allowedVideoIds.size) throw new Error("Thumbnail-state ledger contains no successful custom_thumbnail_set rows");
    summary.thumbnailEvidence = {
      ledgerPath: path.relative(artifactDir, ledgerPath),
      successfulVideoCount: allowedVideoIds.size,
      videoIds: [...allowedVideoIds].sort(),
    };
    const publications = loadPair(repoRoot, artifactDir, "config/youtube-published-videos.json", () => ({
      schemaVersion: 1,
      publications: [],
    }));
    if (publications.hasIncoming) {
      summary.publications = mergeThumbnailStateOnly(publications.current, publications.incoming, allowedVideoIds);
      if (writeJsonIfChanged(publications.currentPath, publications.current, (value) => serializeYoutubeDurableJson(publications.currentPath, value))) {
        summary.filesChanged.push("config/youtube-published-videos.json");
      }
    }
    const polyglotPublications = loadPair(repoRoot, artifactDir, "config/youtube-polyglot-published-videos.json", () => ({
      schemaVersion: 1,
      publications: [],
    }));
    if (polyglotPublications.hasIncoming) {
      summary.polyglotPublications = mergeThumbnailStateOnly(polyglotPublications.current, polyglotPublications.incoming, allowedVideoIds);
      if (writeJsonIfChanged(polyglotPublications.currentPath, polyglotPublications.current)) {
        summary.filesChanged.push("config/youtube-polyglot-published-videos.json");
      }
    }
    const summaryPath = path.resolve(repoRoot, options.summary);
    writeJsonIfChanged(summaryPath, summary);
    return summary;
  }

  const publications = loadPair(repoRoot, artifactDir, "config/youtube-published-videos.json", () => ({
    schemaVersion: 1,
    publications: [],
  }));
  if (publications.hasIncoming) {
    summary.publications = mergePublications(publications.current, publications.incoming);
    if (writeJsonIfChanged(publications.currentPath, publications.current, (value) => serializeYoutubeDurableJson(publications.currentPath, value))) summary.filesChanged.push("config/youtube-published-videos.json");
  }

  const polyglotPublications = loadPair(repoRoot, artifactDir, "config/youtube-polyglot-published-videos.json", () => ({
    schemaVersion: 1,
    publications: [],
  }));
  if (polyglotPublications.hasIncoming) {
    summary.polyglotPublications = mergePublications(polyglotPublications.current, polyglotPublications.incoming);
    if (writeJsonIfChanged(polyglotPublications.currentPath, polyglotPublications.current)) {
      summary.filesChanged.push("config/youtube-polyglot-published-videos.json");
    }
  }

  const liveAuditPath = resolveArtifactPath(artifactDir, LIVE_AUDIT_PUBLICATIONS_PATH, LIVE_AUDIT_PUBLICATIONS_BASENAME);
  if (liveAuditPath) {
    const liveAudit = readJson(liveAuditPath);
    const liveRows = liveAudit.publications || [];
    const ordinaryLiveAudit = publicationRegistryWithRows(liveAudit, liveRows.filter((row) => !isPolyglotRow(row)));
    const polyglotLiveAudit = publicationRegistryWithRows(liveAudit, liveRows.filter(isPolyglotRow));
    const ordinaryMerge = mergePublications(publications.current, ordinaryLiveAudit, { authoritativeReadback: true });
    const polyglotMerge = mergePublications(polyglotPublications.current, polyglotLiveAudit, { authoritativeReadback: true });
    summary.liveAudit = {
      created: ordinaryMerge.created + polyglotMerge.created,
      updated: ordinaryMerge.updated + polyglotMerge.updated,
      skipped: ordinaryMerge.skipped + polyglotMerge.skipped,
      ordinary: ordinaryMerge,
      polyglot: polyglotMerge,
      hasIncoming: true,
      sourcePath: path.relative(artifactDir, liveAuditPath),
      missingFromLocalRegistryCount: liveAudit.missingFromLocalRegistryCount || 0,
      matchedPublicationCount: liveAudit.matchedPublicationCount || 0,
    };
    if (writeJsonIfChanged(publications.currentPath, publications.current, (value) => serializeYoutubeDurableJson(publications.currentPath, value))) {
      if (!summary.filesChanged.includes("config/youtube-published-videos.json")) {
        summary.filesChanged.push("config/youtube-published-videos.json");
      }
    }
    if (writeJsonIfChanged(polyglotPublications.currentPath, polyglotPublications.current)) {
      if (!summary.filesChanged.includes("config/youtube-polyglot-published-videos.json")) {
        summary.filesChanged.push("config/youtube-polyglot-published-videos.json");
      }
    }
  }

  const calendar = loadPair(repoRoot, artifactDir, "config/youtube-publish-calendar.json", () => ({
    schemaVersion: 1,
    reservations: [],
  }));
  if (calendar.hasIncoming) {
    summary.calendar = mergeCalendar(calendar.current, calendar.incoming, {
      publications: [
        ...(publications.current.publications || []),
        ...(polyglotPublications.current.publications || []),
      ],
    });
    if (writeJsonIfChanged(calendar.currentPath, calendar.current, (value) => serializeYoutubeDurableJson(calendar.currentPath, value))) {
      summary.filesChanged.push("config/youtube-publish-calendar.json");
    }
  }

  const playlists = loadPair(repoRoot, artifactDir, "config/youtube-playlists.json", () => ({
    schemaVersion: 1,
    playlists: [],
  }));
  if (playlists.hasIncoming) {
    summary.playlists = mergePlaylists(playlists.current, playlists.incoming);
    if (writeJsonIfChanged(playlists.currentPath, playlists.current)) summary.filesChanged.push("config/youtube-playlists.json");
  }

  const channels = loadPair(repoRoot, artifactDir, "config/youtube-channels.json", () => ({
    schemaVersion: 1,
    channels: [],
  }));
  if (channels.hasIncoming) {
    summary.channels = mergeChannels(channels.current, channels.incoming);
    if (writeJsonIfChanged(channels.currentPath, channels.current)) summary.filesChanged.push("config/youtube-channels.json");
  }

  // Polyglot playlists
  const polyglotPlaylists = loadPair(repoRoot, artifactDir, "config/youtube-polyglot-playlists.json", () => ({
    schemaVersion: 1,
    playlists: [],
  }));
  if (polyglotPlaylists.hasIncoming) {
    summary.polyglotPlaylists = mergePlaylists(polyglotPlaylists.current, polyglotPlaylists.incoming);
    if (writeJsonIfChanged(polyglotPlaylists.currentPath, polyglotPlaylists.current)) {
      summary.filesChanged.push("config/youtube-polyglot-playlists.json");
    }
  }

  // Polyglot progress
  const polyglotProgress = loadPair(repoRoot, artifactDir, "config/youtube-polyglot-progress.json", () => ({
    schemaVersion: 1,
    items: [],
  }));
  if (polyglotProgress.hasIncoming) {
    summary.polyglotProgress = mergePolyglotProgress(polyglotProgress.current, polyglotProgress.incoming);
    if (writeJsonIfChanged(polyglotProgress.currentPath, polyglotProgress.current)) {
      summary.filesChanged.push("config/youtube-polyglot-progress.json");
    }
  }

  const summaryPath = path.resolve(repoRoot, options.summary);
  writeJsonIfChanged(summaryPath, summary);
  return summary;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return;
  }
  console.log(JSON.stringify(mergeYoutubePublishState(options), null, 2));
}

const isCli = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isCli) main();

export { mergeYoutubePublishState };
