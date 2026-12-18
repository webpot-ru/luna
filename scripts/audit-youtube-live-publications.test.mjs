#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  courseSetBySlug,
  getAccessToken,
  inferPublicationFromDescription,
  isRetryableYoutubeReadStatus,
  isYoutubeDeletedTombstone,
  loadArchivedVideoIds,
  markPotentialCurrentSetUnmatched,
  publicationFromRegistryItem,
  readUploadPlaylistItems,
  validateAuditExclusions,
  youtubeJson,
} from "./audit-youtube-live-publications.mjs";

function jsonResponse(body, { status = 200 } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  };
}

assert.equal(isRetryableYoutubeReadStatus(429), true);
assert.equal(isRetryableYoutubeReadStatus(503), true);
assert.equal(isRetryableYoutubeReadStatus(401), false);

{
  const logs = [];
  let calls = 0;
  const session = { value: "SECRET-old", refresh: async () => "SECRET-new", diagnostics: true, support: "LV" };
  await youtubeJson({
    accessToken: session, pathName: "playlistItems", diagnosticPage: 3,
    query: { pageToken: "SECRET-page-token" },
    fetchImpl: async () => jsonResponse({}, { status: ++calls === 1 ? 401 : 200 }),
    warnImpl: (line) => logs.push(line),
  });
  const output = logs.join("\n");
  assert.equal(output.includes("SECRET"), false);
  assert.match(output, /"page":3/);
  assert.match(output, /"support":"LV"/);
  assert.match(output, /"event":"refresh_succeeded"/);
  assert.match(output, /"generation":1/);
  assert.match(output, /"status":200/);
}

{
  let refreshes = 0;
  const session = { value: "old-token", refresh: async () => { refreshes += 1; return "new-token"; } };
  const headers = [];
  const fetchImpl = async (_url, options) => {
    assert.equal(options.method, "GET");
    headers.push(options.headers.authorization);
    return options.headers.authorization === "Bearer old-token"
      ? jsonResponse({ error: "unauthorized" }, { status: 401 })
      : jsonResponse({ items: [] });
  };
  await youtubeJson({ accessToken: session, pathName: "channels", fetchImpl, maxAttempts: 1, warnImpl: () => {} });
  await youtubeJson({ accessToken: session, pathName: "playlistItems", fetchImpl, warnImpl: () => {} });
  assert.equal(refreshes, 1);
  assert.deepEqual(headers, ["Bearer old-token", "Bearer new-token", "Bearer new-token"]);
}

{
  let calls = 0;
  let refreshes = 0;
  await assert.rejects(youtubeJson({
    accessToken: { value: "old", refresh: async () => { refreshes += 1; return "new"; } },
    pathName: "videos",
    fetchImpl: async () => { calls += 1; return jsonResponse({}, { status: 401 }); },
    warnImpl: () => {},
  }), /failed \(401\)/);
  assert.equal(calls, 2);
  assert.equal(refreshes, 1);
}

{
  let calls = 0;
  await assert.rejects(youtubeJson({
    accessToken: { value: "old", refresh: async () => { throw new Error("OAuth refresh rejected"); } },
    pathName: "channels",
    fetchImpl: async () => { calls += 1; return jsonResponse({}, { status: 401 }); },
    warnImpl: () => {},
  }), /OAuth refresh rejected/);
  assert.equal(calls, 1);
}

{
  const waits = [];
  let calls = 0;
  const result = await youtubeJson({
    accessToken: "test-token",
    pathName: "channels",
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) throw new TypeError("fetch failed");
      return jsonResponse({ items: [{ id: "channel" }] });
    },
    sleepImpl: async (delayMs) => waits.push(delayMs),
    warnImpl: () => {},
    retryBaseMs: 7,
  });
  assert.equal(calls, 2);
  assert.deepEqual(waits, [7]);
  assert.equal(result.items[0].id, "channel");
}

{
  const waits = [];
  let calls = 0;
  const result = await youtubeJson({
    accessToken: "test-token",
    pathName: "playlistItems",
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) return jsonResponse({ error: "temporary" }, { status: 503 });
      return jsonResponse({ items: [] });
    },
    sleepImpl: async (delayMs) => waits.push(delayMs),
    warnImpl: () => {},
    retryBaseMs: 11,
  });
  assert.equal(calls, 2);
  assert.deepEqual(waits, [11]);
  assert.deepEqual(result, { items: [] });
}

{
  let calls = 0;
  await assert.rejects(
    youtubeJson({
      accessToken: "test-token",
      pathName: "channels",
      fetchImpl: async () => {
        calls += 1;
        return jsonResponse({ error: "unauthorized" }, { status: 401 });
      },
      sleepImpl: async () => assert.fail("401 must not retry"),
      warnImpl: () => {},
      retryBaseMs: 0,
    }),
    /failed \(401\)/,
  );
  assert.equal(calls, 1);
}

{
  let error;
  try {
    await youtubeJson({
      accessToken: "test-token",
      pathName: "playlistItems",
      fetchImpl: async () => jsonResponse({
        error: { errors: [{ reason: "playlistNotFound" }] },
      }, { status: 404 }),
      sleepImpl: async () => assert.fail("playlistNotFound must not retry"),
      warnImpl: () => {},
      retryBaseMs: 0,
    });
  } catch (caught) {
    error = caught;
  }
  assert.equal(error?.status, 404);
  assert.equal(error?.youtubeReason, "playlistNotFound");
  assert.equal(error?.youtubePath, "/youtube/v3/playlistItems");
}

{
  const waits = [];
  let calls = 0;
  await assert.rejects(
    youtubeJson({
      accessToken: "test-token",
      pathName: "videos",
      fetchImpl: async () => {
        calls += 1;
        throw new TypeError("fetch failed");
      },
      sleepImpl: async (delayMs) => waits.push(delayMs),
      warnImpl: () => {},
      maxAttempts: 3,
      retryBaseMs: 5,
    }),
    /fetch failed/,
  );
  assert.equal(calls, 3);
  assert.deepEqual(waits, [5, 10]);
}

assert.equal(isYoutubeDeletedTombstone({ title: "Deleted video", youtubeStatus: { uploadStatus: "not_returned" } }), true);

{
  const calls = [];
  let failedTokenOnce = false;
  const report = await readUploadPlaylistItems({
    accessToken: "test-token",
    uploadsPlaylistId: "UU-test",
    maxPages: 3,
    warnImpl: () => {},
    youtubeJsonImpl: async ({ query }) => {
      calls.push(query.pageToken);
      if (!query.pageToken) return { items: [{ contentDetails: { videoId: "first" } }], nextPageToken: "stale-token" };
      if (!failedTokenOnce) {
        failedTokenOnce = true;
        const error = new Error("playlistNotFound");
        error.status = 404;
        error.youtubeReason = "playlistNotFound";
        throw error;
      }
      return { items: [{ contentDetails: { videoId: "second" } }] };
    },
  });
  assert.deepEqual(calls, ["", "stale-token", "", "stale-token"]);
  assert.equal(report.paginationComplete, true);
  assert.equal(report.playlistNotFound, false);
  assert.equal(report.paginationRestartCount, 1);
  assert.equal(report.items.length, 2);
}

assert.equal(isYoutubeDeletedTombstone({ title: "Deleted video", youtubeStatus: { uploadStatus: "uploaded" } }), false);

const exclusions = validateAuditExclusions({
  entries: [{ youtubeVideoId: "reviewed-demo", status: "reviewed_non_product", reason: "manual API demo" }],
});
assert.equal(exclusions.get("reviewed-demo")?.reason, "manual API demo");
assert.throws(
  () => validateAuditExclusions({ entries: [{ youtubeVideoId: "missing-reason", status: "reviewed_non_product" }] }),
  /requires a review reason/,
);
assert.throws(
  () => validateAuditExclusions({ entries: [{ youtubeVideoId: "wrong-status", status: "ignored", reason: "not allowed" }] }),
  /status=reviewed_non_product/,
);

const courseLookup = courseSetBySlug({
  publishedCourseSlugBySetId: {
    deck1: "kitchenware",
    deck2: "cooking-actions",
  },
});
const inferredOtherDeck = inferPublicationFromDescription({
  supportLang: "ES-419",
  channelSupportLangs: ["ES", "ES-419"],
  courseSetLookup: courseLookup,
  item: {
    snippet: {
      title: "Cooking Actions",
      description: "https://flashcardsluna.com/es/courses/cooking-actions?langs=FR",
      resourceId: { videoId: "other-deck-video" },
    },
    contentDetails: { videoId: "other-deck-video" },
  },
});
assert.equal(inferredOtherDeck.setId, "deck2");
assert.equal(inferredOtherDeck.targetLang, "FR");

const registryFallback = publicationFromRegistryItem({
  setId: "deck1",
  supportLang: "EN",
  targetLang: "NB",
  youtubeVideoId: "registry-video",
}, {
  snippet: { title: "Edited description", publishedAt: "2026-07-10T10:00:00Z" },
  contentDetails: { videoId: "registry-video" },
});
assert.equal(registryFallback.setId, "deck1");
assert.equal(registryFallback.targetLang, "NB");
assert.equal(registryFallback.supportLangResolution, "local_registry_video_id");

const recent = markPotentialCurrentSetUnmatched({
  youtubeVideoId: "unknown-live",
  uploadedAt: "2026-07-11T10:00:00Z",
  youtubeStatus: { uploadStatus: "uploaded", privacyStatus: "private" },
}, {
  auditWindowStart: "2026-07-10T00:00:00Z",
  exclusionByVideoId: new Map(),
});
assert.equal(recent.potentialCurrentSet, true);

const deleted = markPotentialCurrentSetUnmatched({
  youtubeVideoId: "deleted",
  uploadedAt: "2026-07-11T10:00:00Z",
  youtubeStatus: { uploadStatus: "not_returned" },
}, {
  auditWindowStart: "2026-07-10T00:00:00Z",
  exclusionByVideoId: new Map(),
});
assert.equal(deleted.potentialCurrentSet, false);

const reviewed = markPotentialCurrentSetUnmatched({
  youtubeVideoId: "reviewed-demo",
  uploadedAt: "2026-07-11T10:00:00Z",
  youtubeStatus: { uploadStatus: "uploaded" },
}, {
  auditWindowStart: "2026-07-10T00:00:00Z",
  exclusionByVideoId: new Map([["reviewed-demo", { reason: "manual demo" }]]),
});
assert.equal(reviewed.potentialCurrentSet, false);
assert.equal(reviewed.reviewedNonProduct, true);

const productionCourseLinks = JSON.parse(fs.readFileSync(new URL("../config/video-public-course-links.json", import.meta.url), "utf8"));
assert.equal(productionCourseLinks.publishedCourseSlugBySetId.home_office_desk_a1_a2, "home-office-desk");
assert.equal(courseSetBySlug(productionCourseLinks).get("home-office-desk"), "home_office_desk_a1_a2");

{
  // Videos known only from archived registry history must not block as unclassified recent uploads.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "luna-audit-archive-"));
  fs.mkdirSync(path.join(dir, "hist"));
  fs.writeFileSync(path.join(dir, "hist", "a.json"), JSON.stringify({ publications: [
    { youtubeVideoId: "archived-live", publicationStatus: "live_youtube_upload_detected" },
    { youtubeVideoId: "archived-deleted", publicationStatus: "deleted_on_youtube" },
  ] }));
  const registryPath = path.join(dir, "reg.json");
  const ids = loadArchivedVideoIds(registryPath, {
    publicationArchives: [{ path: "hist/a.json" }, { path: "hist/missing.json" }],
  });
  assert.deepEqual([...ids], ["archived-live"]);
  const archivedRow = markPotentialCurrentSetUnmatched({
    youtubeVideoId: "archived-live",
    uploadedAt: "2026-07-11T10:00:00Z",
    youtubeStatus: { uploadStatus: "processed" },
  }, { auditWindowStart: "2026-07-10T00:00:00Z", exclusionByVideoId: new Map(), archivedVideoIds: ids });
  assert.equal(archivedRow.potentialCurrentSet, false);
  assert.equal(archivedRow.knownInArchivedRegistry, true);
  const unknownRow = markPotentialCurrentSetUnmatched({
    youtubeVideoId: "never-seen",
    uploadedAt: "2026-07-11T10:00:00Z",
    youtubeStatus: { uploadStatus: "processed" },
  }, { auditWindowStart: "2026-07-10T00:00:00Z", exclusionByVideoId: new Map(), archivedVideoIds: ids });
  assert.equal(unknownRow.potentialCurrentSet, true);
  fs.rmSync(dir, { recursive: true, force: true });
}

{
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "luna-audit-oauth-"));
  const clientFile = path.join(tmpDir, "client.json");
  const tokenFile = path.join(tmpDir, "token.json");
  fs.writeFileSync(clientFile, JSON.stringify({
    installed: {
      client_id: "test-client",
      client_secret: "test-secret",
      token_uri: "https://oauth2.googleapis.com/token",
    },
  }));
  fs.writeFileSync(tokenFile, JSON.stringify({
    refresh_token: "test-refresh",
    access_token: "expired",
    expires_at: 0,
  }));
  let calls = 0;
  const warnings = [];
  const token = await getAccessToken({
    clientFile,
    tokenFile,
    forceRefresh: true,
    retryBaseMs: 0,
    maxAttempts: 4,
    sleepImpl: async () => {},
    warnImpl: (msg) => warnings.push(msg),
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) throw new TypeError("fetch failed");
      if (calls === 2) return { ok: false, status: 503, json: async () => ({ error: "temporarily_unavailable" }) };
      return { ok: true, status: 200, json: async () => ({ access_token: "fresh-token", expires_in: 3600 }) };
    },
  });
  assert.equal(token, "fresh-token");
  assert.equal(calls, 3);
  assert.equal(warnings.length, 2);
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log("youtube live publication audit classification tests passed");
