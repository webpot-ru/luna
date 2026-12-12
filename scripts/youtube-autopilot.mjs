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
]);

const LAUNCHD_LABEL = "com.lunacards.youtube-autopilot";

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
  const lastActivityBySupport = new Map();

  const record = (support, iso) => {
    if (!support || !iso) return;
    const ts = Date.parse(iso);
    if (!Number.isFinite(ts)) return;
    const prev = lastActivityBySupport.get(support) || 0;
    if (ts > prev) lastActivityBySupport.set(support, ts);
  };

  for (const row of ordPubs || []) {
    record(row.supportLang, row.uploadedAt);
    record(row.supportLang, row.thumbnailUploadedAt);
  }
  for (const row of polyPubs || []) {
    record(row.supportLang, row.uploadedAt);
    record(row.supportLang, row.thumbnailUploadedAt);
  }

  const result = {};
  for (const [support, lastMs] of lastActivityBySupport.entries()) {
    const opensAtMs = lastMs + cooldownMs;
    result[support] = {
      lastActivityAt: new Date(lastMs).toISOString(),
      opensAt: new Date(opensAtMs).toISOString(),
      free: nowMs >= opensAtMs,
      waitMinutes: nowMs >= opensAtMs ? 0 : Math.ceil((opensAtMs - nowMs) / 60000),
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

export function selectBestCampaignWave({
  channels,
  ordPubs,
  polyPubs,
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

  const candidates = [];
  const waiting = [];

  for (const ch of channels || []) {
    const support = canonicalSupportForChannel(ch);
    if (!support) continue;
    const allLangs = ch.supportLangs || [support];
    const doneOrd = allLangs.reduce((sum, l) => sum + (ordDone.get(l) || 0), 0);
    const donePoly = allLangs.reduce((sum, l) => sum + (polyDone.get(l) || 0), 0);
    const ordLeft = Math.max(0, expectedOrdinaryPerDeck - doneOrd);
    const polyLeft = Math.max(0, expectedPolyglotPerDeck - donePoly);
    if (ordLeft === 0 && polyLeft === 0) continue;

    let cd = { free: true, waitMinutes: 0, opensAt: null };
    for (const l of allLangs) {
      const c = cooldowns[l];
      if (c && !c.free && c.waitMinutes > cd.waitMinutes) cd = c;
    }
    const confirmed = ch.customThumbnailUploadAllowed === true;

    let wantPoly = 0;
    let wantOrd = 0;
    if (confirmed) {
      // Only ONE Polyglot per channel per run: a 2nd Polyglot in the same run is blocked by the publication
      // control gate (live_video_missing_durable_registry) because the 1st one is not registered until finalize.
      wantPoly = Math.min(1, polyLeft);
      wantOrd = Math.min(ordLeft, Math.max(0, confirmedDailyLimit - wantPoly));
    } else {
      wantPoly = Math.min(1, polyLeft);
      wantOrd = Math.min(ordLeft, Math.max(0, unconfirmedDailyLimit - wantPoly));
    }

    if (wantOrd === 0 && wantPoly === 0) continue;

    if (!cd.free) {
      waiting.push({ support, confirmed, ordLeft, polyLeft, wantOrd, wantPoly, opensAt: cd.opensAt, waitMinutes: cd.waitMinutes });
      continue;
    }

    candidates.push({ support, confirmed, ordLeft, polyLeft, wantOrd, wantPoly });
  }

  if (candidates.length === 0) {
    return { wave: null, waiting };
  }

  // Group by wantPoly because fast-lane requires a uniform campaign_polyglot_per_channel.
  const groups = new Map();
  for (const c of candidates) {
    const list = groups.get(c.wantPoly) || [];
    list.push(c);
    groups.set(c.wantPoly, list);
  }

  let bestGroup = null;
  let bestScore = -1;
  for (const [polyCount, list] of groups.entries()) {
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

export function selectNextMultiDeckWave({
  repoDir = "",
  channels,
  ordPubs,
  polyPubs,
  cooldowns,
  setIds,
  coverAssetsConfig,
  expectedOrdinaryPerDeck = 50,
  expectedPolyglotPerDeck = 4,
  unconfirmedDailyLimit = 10,
  confirmedDailyLimit = 100,
}) {
  let primaryWaiting = [];
  let best = null;
  for (let idx = 0; idx < (setIds || []).length; idx++) {
    const setId = setIds[idx];
    if (!setId) continue;
    // Secondary decks require local deck JSON and approved cover manifests for confirmed channels.
    if (idx > 0 && repoDir && !fs.existsSync(path.join(repoDir, `data/decks/${setId}.json`))) continue;
    const covered = approvedSupportsForSet(coverAssetsConfig, setId);
    if (idx > 0 && covered.size === 0) continue;

    // For lookahead decks (idx > 0), only run confirmed channels whose covers are approved,
    // so confirmed channels advance ahead while unconfirmed channels finish earlier decks first.
    const eligibleChannels = (channels || []).filter((ch) => {
      const support = canonicalSupportForChannel(ch);
      const confirmed = ch.customThumbnailUploadAllowed === true;
      if (idx > 0 && !confirmed) return false;
      if (confirmed && covered.size > 0 && !covered.has(support)) return false;
      return true;
    });

    const { wave, waiting } = selectBestCampaignWave({
      channels: eligibleChannels,
      ordPubs,
      polyPubs,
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
    return { state: "failed", run: latestCompleted };
  }
  return { state: "idle", latestCompleted };
}

export function canAutoRerunThumbnailPersist(run, jobs) {
  if (!run || run.workflowName !== "YouTube Thumbnail Batch Set") return false;
  if (!["failure", "cancelled", "timed_out"].includes(run.conclusion)) return false;
  const applyJob = (jobs || []).find((j) => j.name === "apply");
  const persistJob = (jobs || []).find((j) => j.name === "persist-thumbnail-state");
  return applyJob?.conclusion === "success" && Boolean(persistJob) && persistJob.conclusion !== "success";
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
    fs.mkdirSync(path.dirname(ackPath), { recursive: true });
    fs.writeFileSync(ackPath, JSON.stringify(acked, null, 2) + "\n");
    appendLog(repoDir, { action: "ack_failure", runId: ghState.run.databaseId });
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

    const out = { action: "paused_on_failure", failedRun: ghState.run };
    appendLog(repoDir, out);
    if (opts.mode === "apply") {
      notifyMac("LunaCards Autopilot PAUSED", `Run ${ghState.run.conclusion}: ${ghState.run.workflowName} (${ghState.run.databaseId})`, config.notifyMacOS);
    }
    console.log(JSON.stringify(out, null, 2));
    return;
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
  const nowMs = Date.now();
  const cooldowns = computeChannelCooldowns({ ordPubs, polyPubs, nowMs, cooldownHours: config.cooldownHours });

  // 4. Priority 1: Active deck + lookahead confirmed decks from deckQueue
  const coverAssetsConfig = JSON.parse(fs.readFileSync(path.join(repoDir, "config/youtube-cover-assets.json"), "utf8"));
  const setIds = [config.activeSetId, ...(config.deckQueue || [])].filter(Boolean);
  const { setId: selectedSetId, wave, waiting } = selectNextMultiDeckWave({
    repoDir,
    channels,
    ordPubs,
    polyPubs,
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
      execText("gh", args, repoDir);
      notifyMac("LunaCards Autopilot", `Dispatched ${wave.totalVideos} videos (${wave.supports.length} channels)`, config.notifyMacOS);
    }

    appendLog(repoDir, summary);
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  // 5. Priority 2: Legacy thumbnail repair queue
  const thumbBatch = selectNextThumbnailBatch({ repoDir, config, cooldowns, ordPubs, polyPubs });
  if (thumbBatch) {
    const summary = {
      action: opts.mode === "apply" ? "dispatch_thumbnails" : "plan_thumbnails",
      manifest: thumbBatch.manifest,
      support: thumbBatch.support,
      coverCount: thumbBatch.coverCount,
      youtubeEnvironment: thumbBatch.youtubeEnvironment,
      waitingVideoChannels: waiting.length,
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
    return;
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
