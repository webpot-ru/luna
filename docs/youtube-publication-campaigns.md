# YouTube Publication Campaigns

## Channel Daily Operation Limits (confirmed 2026-11-29)

- **Confirmed channels** (`customThumbnailUploadAllowed=true`, currently 19 channels including `AZ`, `KK`, `FR`, `SR`): **100 operations per rolling 24h day combined** across `videos.insert` and `thumbnails.set`. Every custom thumbnail update/correction counts as one operation in the same 100/day bucket as video uploads (a new video uploaded with a custom thumbnail consumes budget from that same channel cap).
- **Unconfirmed channels** (`customThumbnailUploadAllowed=false`, currently 32 channels): **10 video uploads per rolling 24h day** maximum (automatic thumbnails only).
- **Planning rule:** never stack an old-video thumbnail repair batch and a video publication wave on the same confirmed channel within one 24h window without budgeting the combined total safely under 100 (target <= 85–90 combined ops/day). Always wait for the 24h rolling window to clear after an HTTP `429` stop before launching the next wave or thumbnail batch on that channel.

## Owner-approved November1 17:00Bangkok batch522

The owner selected522videos for **2026-11-01 17:00Asia/Bangkok =10:00UTC**:
471ordinary+51Polyglots. The previous15+1/9+1limits are capped by the proven
remaining tail:12supports10ordinary+1Polyglot;39supports9ordinary+1Polyglot
(includingEN/ES-419/PT-BR/SR). Whole1136tail is NOTapproved. Original immutable
585manifest is read only to verify physical grouping, never replayed or changed.
Full Polyglot remains only for longVideoUploadAllowed=true; all other channels
receive measured short_unverified<=895seconds. No images or voices are changed.

`youtube-once-20261101.yml` first cron is `0 10 1 11 *`. Off-hour delivery
fallbacks are `17,37,57 10-16 1 11 *` on the SAMEday only. These handle absence of
the primary event, not a failed production attempt. GitHub cron remains best
effort; this is not a minute-exact guarantee. The script refuses early/next-year
production and any start after17:00UTC/end of that Bangkok day. Manual defaults
to a network-free preview; start requires START_APPROVED_20261101_522.

A serialized coordinator fully paginates its run inventory. Any earlier same-day
coordinator consumes this scope even if failed, cancelled or without a receipt.
Subsequent cron ticks return no-op, never retry. Later pending ticks do not block
the oldest coordinator. Unknown/ambiguous inventory or child identity stops.
A receipt is written before the single fast-lane dispatch. This prevents a
second attempt; it deliberately may require owner intervention after a cancelled
or failed earlier coordinator. A preview on the approved day after the opening
also blocks a later production start; use preview on preparation day only.

The unchanged fast lane performs fresh4-route control and full owned public
playlist discovery, exact522plan/accepted-ID exclusion, only3claim files then
ONEstandard parent. Count/readiness/quota/playlist failures stop; no silent
scope reduction, ready-media resume, old600/16replay or automatic recovery. Any
intervening parent after preparation approval also stops for reconciliation.
Paid OpenAI metadata is the approved standard lane, no paid image API. Video
publication times follow future free policy calendar slots;17:00is processstart.

Starter checkout is shallow/sparse scripts+config, not the images or full Git
history. Production workers retain the tested disk/cover checks. The receipt
artifact is youtube-20261101-receipt-<runId>, recording childRunId/head/count;
fast-lane receipt then records campaignID/hash/claimhead. Follow only those IDs.
No Codex production timer, polling loop or extra wave is created. Verification
is local tests, YAML parsing and a no-write cloud preview; these are not proof
of future YouTube acceptance. Published scheduling itself does not start video
production before the approved date.


## Owner-approved retirement of Deck1-13 video-cover packages

OnOctober31 the owner explicitly confirmed direct deletion without Trash of
exactly27,559unchanged tracked files (3,822,560,011bytes) from37generated
video-cover directories for Deck1-13. The exact path/blob inventory is retained
locally in scratch/decks1-13-cover-removal-20261031/inventory.json. No original
base/templates, Deck14files, shared playlist covers, video registry, campaign
manifest, publication calendar, metadata receipt or YouTube video is removed.
Cover registry descriptors pointing into these removed packages are archived
(status no longer approved), retaining their identities for history. Future
old-deck cover repair requires explicit historical asset restoration first.

Deletion removes these files from the CURRENT main tree, not from Git history.
The blob-filtered/sparse production checkouts avoid downloading deleted historic
images; no force-push/history rewrite or repository garbage collection occurs.
This commit also publishes the tested video-worker disk fix below. No upload or
missing16recovery is dispatched by committing this patch.


## Video-worker disk follow-up (October31)

Parent41184632358 durably accepted584/600 (534ordinary50Polyglot), no duplicate,
receipt or unexpected-publication errors. Exact missing16are VI15ordinary and
ML1east_asia_core short_unverified. Both video workers ran out of disk; metadata
repair succeeded but filtering historical blobs alone still checked out every
current cover package. The worker checkout now initially omits deck JSON and
cover trees, then expands only to the input deck and approved manifests relevant
to its canonical support. This keeps the normal approved cover package, manifest,
JPGs/sidecars unchanged and Git-tracked. Other decks never enter this workspace.
Commit/tree history remains available for historical deck restore. No cleanup or
file deletion is introduced. A built-in Node disk check requires8GiB free after
hydration, before dependencies/OAuth/audit/TTS/render/upload. FFmpeg installation
uses --no-install-recommends; encoder options, package itself and output quality
are unchanged. Insufficient disk stops without provider/YouTube writes.

Local tests check exact inclusion/exclusion, unsafe paths/supports, disk boundary,
and workflow order. Cloud rendering with this follow-up is not yet verified.
This fix does not itself dispatch a recovery. Never replay584accepted assignments;
any next upload must use only the reconciled16missing keys and a separately
approved exact recovery. All earlier accepted video IDs remain protected.


## Runner disk and exact metadata-only recovery (October31)

Parent41181170424 failed during setup-node on youtube-1 with confirmed
No space left on device. Checkout used full blob history in a repository whose
current tracked tree alone is6.57GiB (cover JPGs account for4.73GiB). The precise
per-directory runner usage was not retained; full history is an avoidable disk
amplifier, not a measured sole cause. Production checkout now retains commit/tree
history but filters historical blobs with blob:none. Metadata checkout instead
uses sparse patterns (implicitly blob-filtered) excluding cover images/assets;
metadata does not consume images. Preflight/workers keep current approved covers
and exact checksum/ownership validation. No deletion or external disk-cleanup
action is introduced. Historical deck blobs remain fetchable through Git.

Owner approved one retry of the SAME immutable600campaign2689f2ea79e0/hash
d3d8fbb7e1c3b6a560c4ae6ed74f846c506973ec393202c4358f9aa8bc1f05d4.
Finalizer proves expected600/observed0/completed0/missing600, zero workers,
receipts/duplicates/unexpected entries, all assignment rows still claimed/noID.
Only that campaign top-level status is restored from reconciliation_required to
claimed; retain the prior zero-upload finalizeSummary and all calendar/assignment
rows. No new campaign or second content wave is created. Existing metadata-only
exception permits this exact approved state recovery without another full audit.
Use metadata_resume_run_id=41181170424: validate all438completed entries from
routes2/3/4 with the standard checkpoint loader; missing route1 generates162.
Mismatch/corruption stops; original provider limits and strict upload controls
remain unchanged. No ready-media, video-cache or accepted-ID replay is allowed.

## October31 missed cron and renewed one-time start

At2026-10-31T07:02UTC GitHub returned zero repository runs for October31;
this workflow had only the successful October30preview. The workflow was active,
on default branch main with valid03:00UTC cron. No coordinator, claim or upload
started. This is absence of a schedule event, not an upload failure or a guard
failure. GitHub does not expose the precise scheduler cause; official docs allow
schedule delays and dropped events, especially at the start of an hour:
https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule

The owner renewed one exact600start now. Retire this missed cron before using
manual action=start with the exact confirmation. This prevents a later cron from
competing with the renewed manual attempt. Existing serialized coordinator,
all-prior-run inventory, receipt-before-POST, fresh control, exact600claim and
accepted-ID exclusion gates remain unchanged. No retry or second wave is allowed.
A successful manual dispatch cannot establish cron reliability. Future unattended
starts need a separately validated delivery strategy; do not claim this fixes the
external scheduler. First scheduled10:00 below is historical, superseded by the
renewed manual start on October31.

## Owner-approved next batch: October31 10:00Bangkok

`youtube-once-20261031.yml` starts the next Deck14 process at **2026-10-31
03:00UTC / 10:00Asia/Bangkok**. Owner restored the previous9+1lower group; the higher15+1group remains:
**15channels15ordinary+1Polyglot**, **36channels9ordinary+1Polyglot**, exact
**600=549ordinary+51Polyglots**. SR is back to9ordinary+1Polyglot; its prior
reduction by two applied only to the previous batch. The original immutable585
plan validates physical channel grouping and is never rewritten.

The starter invokes the unchanged fast lane exactly once: fresh all-route
control and complete public playlist discovery, exact600plan, normal three-file
claim/strict parent prepare, then one standard publication parent. Every existing
accepted ID is excluded. Paid OpenAI metadata remains part of the approved normal
workflow; no new images/providers/voices/dependencies are introduced. Full only
for longVideoUploadAllowed=true, otherwise measured short_unverified<=895seconds;
automatic thumbnails never exclude a video. Scope/count/readiness/playlist/quota
failures stop instead of silently reducing scope or replaying videos. Public
release uses future free policy calendar slots, not immediate publication at10:00.

Lessons from October30: delays may start later that same day until
**17:00UTC / midnight Bangkok**, without a narrow hourly expiry. Lower-bound,
date/year guards remain. GitHub scheduling is not a minute-exact service.
Serialized startup and full prior-coordinator inventory reject duplicates,
including cancelled/failed/unrecorded attempts. A receipt is written before the
single POST; ambiguity stops without retry. Manual mode defaults preview and
requires the separate exact approval token for a renewed start. Publishing code
or running preview does not initiate production now.

The entry point uses only the proven fast-lane control→claim→parent path, with
**no nested workflow_run dependency**: October30continuations were not observed.
Starter artifact records childRunId/head/count; fast-lane artifact records exact
campaignID/hash/claimhead. A separate one-shot read-only Codex check at
**13:00Bangkok** follows these IDs, verifies full final artifacts/durable accepted
IDs, counts/errors and preservation of previous IDs, then deletes its monitor.
It never retries uploads; active progress is reported once without polling loops.

Check `node scripts/youtube-once-20261031.test.mjs`, YAML parsing and the unchanged
fast-lane tests. October30workflow, accepted583batch and repairedSRcovers remain
untouched. Tests/preview are not proof of future YouTube acceptance.


## Owner-approved one-time GitHub schedule: 2026-10-30

The owner explicitly approved both scheduled tasks, publishing workflow fixes,
and on October30 renewed approval to fix expired windows and run583plus the two
existing SR thumbnails now. GitHub delayed both original scheduler jobs past the
old short windows:40976690245 and40986660847 exited before any POST/receipt,
claim, provider or YouTube operation. Neither consumed a publication attempt.

The requested starts remain October30 **03:20Bangkok** for the583batch and
**05:00Bangkok** for SR. Delayed starts are accepted until the end of that same
Bangkok day: **2026-10-30T17:00UTC**, never next year or before the lower bound.
Read-only inventories load coordinator receipts before any write: an existing
`attempt_started_no_retry` or accepted receipt consumes its scope even when a
POST response or child-ID lookup was ambiguous. An expired pre-dispatch job with
no receipt does not consume a YouTube attempt. There is no automatic upload retry.

Manual dispatch defaults to a no-write preview. An explicitly renewed approved
start uses action=`batch` (or exact`sr`) and
confirm=`RUN_APPROVED_20261030_ONCE`, main only, attempt1only and the same date
and receipt guards. The batch completion event starts the independently approved
SR task once after its lower bound if it has not already been attempted, so
thumbnail persistence cannot invalidate the in-flight claim's main-head guard.
Cancellation still stops continuation. All normal fast-lane/parent gates remain.
The old one-shot Codex monitor was completed/deleted after diagnosing the failures.

The initial attempt dispatches the existing fast lane once with fresh all-route
control, strict583expected assignments and paid-metadata confirmation. The owner
explicitly reduced only SR by two ordinary videos to reserve two thumbnail writes
for its old Deck13 covers:15supports14ordinary,35supports9ordinary,SR7ordinary,
plus51Polyglots (SR still gets one Polyglot). This reduction applies only to this
batch. The prior immutable585plan validates the other channel counts and remains
unchanged. The prior grouping is the authority, not the
custom-thumbnail allowlist. Two fewer videos remove two new thumbnail requests;
this does not guarantee YouTube will lift its thumbnail limit. Insufficient tails, changed counts, invalid playlists,
quota/readiness/identity gates or an intervening publication stop before claim;
the scheduler does not silently reduce/fill scope or reuse accepted IDs. Full vs
short_unverified<=895s, approved covers and normal future calendar slots remain
unchanged. No existing publication/control/worker workflow is modified.

SR repair has its own05:00lower bound and can never be triggered early by
the batch's completion. It requires a bound terminal fast-lane
wrapper, so thumbnail persistence cannot invalidate an in-flight claim's main-head
guard. If the wrapper is still active or its dispatch is ambiguous, SR stops for
reconciliation rather than polling/retrying. Fast-lane failure never retries the
batch; the separately approved SR repair may proceed after a terminal failure,
but cancellation stops it. Only the
existing exact SR manifest and IDs`_ksC50YFLdQ`/`v5j866U2V6E` are permitted;
force_reupload=false and exact_missing_only=true remain required. Already-set
both IDs skip the write; mixed/unknown state stops for reconciliation.

Run-ID/head/workflow/repository provenance and persisted attempt receipts bind
all follow-ups. A date-window guard, attempt-number guard, same-workflow run
inventory and serialized coordinator prevent duplicate orchestration. One POST
is issued per task, with a receipt written before the call. An ambiguous response
or ID lookup stops without retry. No watch/sleep loop or new credential/dependency
is introduced; the existing GITHUB_TOKEN has only contents:read/actions:write.

Completion events read complete artifact pagination and durable main. Batch
verification compares finalizer assignments/counts/errors and preserved accepted
identities; thumbnail verification requires both successful per-ID receipts and
durable thumbnailSet=true. Results and links are stored in coordinator artifacts
and GitHub job summaries. Failed or incomplete tasks are not automatically
recovered. Old Codex timers`14-30-07-05` and`sr-13-30-07-05` must be disabled after
the published workflow/read-only preview are verified. This schedule authorizes
no other date, deck, replay, provider/image generation or following wave.

Check with `node scripts/youtube-once-20261030.test.mjs` plus YAML parsing and
the unchanged fast-lane regression suite. The schedule remains unexecuted until
its approved date; local checks and preview do not prove future YouTube acceptance.

## Optional experimental fast lane — prepared 2026-10-28

### Reuse a completed fresh control instead of repeating the audit

Set `reuse_control_run_id` to an existing complete all-route control when its
original evidence is <=180min and the audited data/core code have not changed.
The variant skips `select-routes`, all new route audit jobs and `aggregate`;
`reuse-control` downloads the original full artifacts and rebuilds only the
no-spend plan. With no ID, the original fresh-audit path remains available.
An invalid/stale source stops; it never silently falls back to another audit.

The source must be a completed main run of the standard controller or fast
lane with all four audit jobs and aggregate successful. A later claim failure
is acceptable only if parent dispatch was skipped and no publication parent has
been created since that audit began. Active parents also prohibit reuse. All
artifact/job pages must be read completely, every artifact must be present and
unexpired, original video/status pagination must be complete, and playlists must
be complete for all51supports. The source commit must be an ancestor of current
main. Git differences may contain only the explicit fast-lane wrapper/test files
or documentation; changed registries, calendar, source deck, cover assets,
channels, audit code, standard generator or production workflows stop reuse.

Evidence JSON is copied byte-for-byte. Original control/playlist timestamps
remain unchanged and are checked against the real current clock again before
claim and dispatch. The rebuilt plan gets its actual new generation time, not
a refreshed audit time. Source run/head and reuse proof are saved in
`youtube-fast-lane-reuse.json`. Existing accepted-ID exclusion, exact count and
source selection, public owned playlists, strict parent prepare and fresh
per-worker pre-upload readback all remain in place.

The generated variant keeps GitHub's25inputlimit by omitting the unused
`campaign_max_video_uploads_per_route` override. Permissive quota-tail mode is
still forbidden; the standard routing/planner quota policy remains unchanged.
Check reuse with `node scripts/lib/youtube-fast-lane-control-reuse.test.mjs`.
This mode was requested after explicitly cancelling trial40731153486 before
claim/upload, to avoid repeating an already valid source audit.

In trial40733568353, reuse and claim succeeded but the dispatch job was skipped:
its condition lacked an explicit status function, so GitHub's implicit success
check propagated skipped audit ancestors down the dependency chain. Dispatch now
requires `!cancelled()` AND a successful claim AND explicit `fast_apply=true`.
This overrides that implicit check while still prohibiting dispatch on failure,
skipped claim, preview or cancellation. The regression evaluates the emitted
condition for both paths and reproduces the old skipped-ancestor failure.
See [GitHub's status-check expressions](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#status-check-functions).
The first207parent40737872306 was separately dispatched once against the already
validated claim; publishing this workflow correction must not replay that parent.

Owner requested a separate faster variant for the following day's batch while
preserving the old process. `.github/workflows/youtube-publication-fast-lane.yml`
is an optional generated copy of the standard control workflow, followed by one
dispatch of the unchanged `youtube-publication-campaign.yml`. The original
control, parent, ordinary and Polyglot workers are unchanged. This is preparation
only: no timetable, tomorrow's batch count, Git publication or production run is
authorized by creating this variant.

Default `fast_apply=false` is read-only preview; `claim_campaign` must also be
false. An explicitly approved run sets both to true, `claim_target_branch=main`,
`claim_confirm=CLAIM_YOUTUBE_PUBLICATION_CAMPAIGN`,
`fast_confirm_apply=APPLY_YOUTUBE_PUBLICATION_CAMPAIGN` and
`fast_confirm_metadata=USE_OPENAI_METADATA`. Supply the separately approved
`expected_assignment_count` and standard set/support/count/override inputs.
All-route full readback, evidence <=180min, exact total, no permissive partial
flags and existing public playlists are required before claim. A mismatch stops
before writing claims. `persist_snapshot` must remain false; only the normal
three claim files are committed by the existing claim job.

After claim, the variant verifies that main consists of exactly that one new
three-file claim commit, the immutable plan equals the artifact and the standard
parent prepare passes. One paginated parent inventory rejects an existing parent
for that claim, including failed/cancelled attempts, and rejects another active
parent. It sends exactly one workflow-dispatch request with no retry/watch loop.
An attempted/accepted request receipt and strict preflight are uploaded even on
failure; an ambiguous response requires reconciliation, never an automatic retry.
These receipts prove dispatch intent/acceptance only, not video acceptance.
Normal finalizer and durable video-ID verification remain mandatory.

The speed improvement is removal of chat handoff delays between control, claim
and parent dispatch. Voices, video quality, render/TTS/upload concurrency, the
<=895s short rule, paid metadata settings, channel locks and live-upload gates
are unchanged. This is not an upload-limit workaround. No automatic recovery,
thumbnail repair, existing-video replay or scheduled next wave is added.

Maintain with `node scripts/build-youtube-fast-lane-workflow.mjs`; check parity
using `--check` and run `node scripts/youtube-fast-lane.test.mjs`. This preserves
the old workflow byte-for-byte and prevents the fork from silently drifting.
The original control + claim + parent process remains the fallback. Do not retry
a consumed claim through the old path; reconcile accepted IDs first. Local tests
do not prove cloud token permissions or actual production dispatch; a separately
approved first trial is still required.

### Exact missing-only recovery in the fast lane

The owner also requested support for selective failed-batch top-ups. Leave
`recovery_source_campaign_id` empty for an ordinary new batch. For recovery,
supply that terminal campaign ID plus its exact
`recovery_source_manifest_hash`. An empty `recovery_assignment_keys` selects
ALL still-active source assignments without an accepted ID. Alternatively,
provide a JSON array of the explicitly approved source keys. Duplicates,
foreign/superseded keys, non-terminal sources and accepted video IDs fail closed.
In both cases `expected_assignment_count` must match exactly; no new assignment
is added to fill an expected total. Ordinary count inputs activate playlist
discovery in recovery mode; actual per-support counts come from the selected
immutable source rows, not those regular-wave maxima or overrides.

The fast lane uses the existing `buildPartialRecovery` implementation from
`create-youtube-partial-recovery-campaign.mjs`, without changing that generator.
All four original route reports are packaged with the aggregate artifact. The
preview, pre-claim verification and parent-dispatch verification require fresh
complete all-route evidence, every accepted source ID matched live, every
selected ordinary/product slot absent live, and complete owned public-playlist
evidence for the selected rows. A source video accepted with a post-upload
thumbnail/playlist error is still excluded from videos.insert recovery. Such
repairs require their own explicit scope.

Recovery preserves the exact key set, target languages, full/short scope, voice,
route and approved cover contracts. No scope upgrade/downgrade, new-wave filler,
media-cache resume or automatic thumbnail repair is exposed here. The standard
partial generator may replace the explanatory automatic-thumbnail reason and
normalize full-duration arguments; it may not change those content contracts.
Short scope remains <=895s and the unchanged worker measures actual duration.

The claim rebuilds the exact preview using its original generation time and
checks byte-level JSON equality after checking freshness against the REAL
current clock. This is deterministic reconstruction, never a timestamp refresh.
The comparison uses the actual JSON representation: the standard builder's
undefined `youtubeVideoId` / `youtubeVideoUrl` properties are omitted by JSON
serialization. Both immutable hashes are still verified, and null, empty strings,
accepted IDs, changed slots or any other persisted-value changes remain errors.
The first cloud trial `40719896858` stopped before claim/provider/upload because
the initial in-memory comparison incorrectly distinguished omitted JSON keys
from undefined properties. Its source state and accepted IDs were unchanged;
this local correction does not authorize repeating that consumed trial.
All three durable payloads are serialized and pass the existing size guard
before writing. Only selected missing source claims/calendar rows are
superseded and the new exact manifest/claim is added by the standard builder;
accepted rows and other campaigns are preserved. After claim, the selected
superseded rows must belong specifically to that new recovery ID. The same
strict parent prepare and single-dispatch/no-retry guard apply as for new waves.

Additional local verification:
`node scripts/lib/youtube-fast-lane-recovery.test.mjs` and
`node scripts/create-youtube-partial-recovery-campaign.test.mjs`. The old control,
partial generator and publication workflows remain unchanged as the fallback.
Cloud execution of this optional wrapper is still unverified; local preparation
does not authorize publishing the new code or starting a future batch.

## Exact Deck12 final SR synthesis budget — 2026-10-22

Owner explicitly renewed the remaining full SR `slavic_core` recovery after the
previous pre-upload TTS429 failure. Only `home_office_desk_a1_a2` / SR /
RU,PL,CS,SK / unlimited full scope caps `EDGE_TTS_RETRIES` at3 per phrase (a
smaller configured budget is preserved). Existing429cooldowns30/60seconds plus
jitter remain unchanged; no voice, provider, endpoint or upload-init retries are
added. Other decks/supports/scopes retain their configured/default budgets.
Both previously failing phrases (`kancelarijska stolica`/sr-RS-SophieNeural and
`stolní počítač`/cs-CZ-VlastaNeural) passed fresh local MP3 probes on22October.
This proves those probes only, not future runner/provider availability. Fresh
complete control, exact missing-only claim and durable accepted-ID exclusion
remain mandatory; the2903accepted Deck12 videos must never be replayed.

## Explicit mixed ordinary counts

One new campaign may use owner-approved per-support ordinary counts without a
recovery source or permissive partial-tail mode. Set `--ordinary-per-channel` to
the maximum and `--ordinary-count-overrides=FR:9,ID:9,...` for exact smaller
counts. The read-only control workflow exposes the same CSV as
`campaign_ordinary_count_overrides`. Only selected canonical supports, unique
keys and integer counts in `1..ordinary_per_channel` are accepted. An empty map
preserves the existing uniform-wave behavior and immutable manifest shape.

The normalized `inputs.ordinaryPerChannelOverrides` map is hashed into the
immutable manifest. Selection, exact total counts and parent worker preflight
validate these counts. Missing workers, count drift and unknown supports fail
closed; this is not permission to silently publish fewer videos. Claim, routes,
quota, covers, public playlists, fresh live truth and accepted-ID exclusion
remain mandatory. Apply uses the merged immutable manifest, not a new override
passed at dispatch. Neither phone verification nor an upload-limit exemption is
inferred from custom-thumbnail capability.

Owner-approved Deck12 wave (2026-10-19): 16 custom-thumbnail-enabled physical
channels get 12 ordinary + 1 Polyglot; the other 35 get 9 + 1, total
558 = 507 ordinary + 51 Polyglot. Explicit support mapping is reviewed before
claim; full/short follows `longVideoUploadAllowed`, not the ordinary count.
One night attempt is planned for 2026-10-21 00:15 Asia/Bangkok; a time buffer is
not evidence that YouTube's per-channel upload limit has cleared.

Polyglot campaign metadata applies the same pricing-copy policy as the final metadata checker before rendering. If generated description copy contains forbidden pricing/free/paid wording, use the existing localized template description instead; if that template also violates the policy, fail before TTS/render/upload. The final checker remains strict. This covers the Deck12 NL `oefen gratis` failure without changing voices or accepted publications.

## Exact Polyglot worker metadata isolation

Campaign metadata copying supports paired `--bundle` and `--content-scope` selectors for a single Polyglot worker. Both are required together and must resolve exactly one durable assignment. The Polyglot workflow passes its matrix bundle/effective scope, so a channel with multiple bundles does not copy unrelated metadata into `outputs/video-generator`. Ordinary copying and legacy unfiltered per-support copying remain unchanged. Missing/ambiguous assignments fail before copying/render/upload; checksums, campaign hash, publishAt and playlist identity gates remain mandatory. Regression test: `npm run test:youtube-campaign-metadata-copy`.

2026-10-11 Deck11 parent38060130727 accepted/observed492of512;20no-ID rows are exact DA9 + TH9 + LV2Polyglot. TR/east_asia_core/full already has ID `KpD0-YIWaD0` and is excluded from video recovery; it needs thumbnail-only repair via exact committed manifest `config/youtube-thumbnail-repairs/deck11-tr-eastasia-20261011.json`, no generation/video upload. Two receipt errors refer to this one existing TR video (required thumbnail absent + post-upload403). A successful custom-thumbnail write must be reconciled into campaign receipts, not followed by a new videos.insert.

## Read-only OAuth authentication recovery

The live-publication audit handles a YouTube GET `401` with one forced OAuth
access-token refresh and one replay of that same read. The refreshed token is
shared with subsequent channel, pagination and video-status reads. A rejected
refresh or a second `401` fails closed; normal transient-read retry bounds remain
unchanged. This applies only to `audit-youtube-live-publications.mjs`, not upload
initialization or any YouTube mutation. Refresh-token validity must be proved by
an authenticated readback, not inferred from token expiry or this local repair.

Read-only audits emit a safe authentication diagnostic with support code,
endpoint path, upload page number, continuation-present boolean, HTTP status,
refresh generation and elapsed time since refresh. They never emit bearer tokens,
refresh tokens, page-token values, OAuth client values or raw OAuth responses.
Refresh failure reports only HTTP status and an allowlisted OAuth error code;
a refresh response missing an access token is rejected before saving credentials.
Diagnostics do not introduce retries, token inspection APIs or YouTube writes.

## Durable ledger size and receipt-only persistence recovery

### Ready-MP4 exact recovery through the parent

A second exact recovery may reuse the original media via optional
`mediaSourceCampaignId` / `mediaSourceManifestHash` in its tracked spec. The
direct claim source remains `sourceCampaignId` / `sourceManifestHash`. Exactly
one extra lineage hop is allowed: the direct source must be a partial recovery
of the media source, the original missing row must be superseded to that direct
source, and the direct missing row must be superseded to the new claimed target.
Neither ancestor may have an accepted YouTube ID for a selected row. Assignment,
voice, channel, playlist, content-scope and offline-deck contracts must match at
both hops. Original metadata is bound to the media-source ID/hash, while the
existing artifact-ID/head-SHA/file-checksum gates remain unchanged. This is not
permission to replay accepted rows or follow an arbitrary recovery chain.

`youtube-publication-campaign.yml` may opt in with a Git-tracked
`ready_media_spec=config/youtube-ready-media/<approved-spec>.json` and
`confirm_ready_media=REUSE_APPROVED_READY_MEDIA`. Default production is unchanged.
This bounded path handles at most four reviewed missing assignments; it is not
a new bulk-generation mechanism. Metadata and normal render/TTS routes are
skipped completely. Source artifacts are fetched by exact ID from a completed
source parent with the approved head SHA; only the selected MP4/metadata are
extracted. The spec pins source campaign/hash, media/metadata SHA256, measured
durations and production-code/localization/voice contracts.

Before any write, the path verifies exact claimed partial-recovery ownership,
unaccepted source rows superseded only by this claim, unchanged deck/voices/
target sets/channel/playlist identities, audio/video streams and horizontal16:9
geometry. Unverified Polyglot remains <=895s. Existing approved metadata copy is
preserved; only campaign identity, local path and future claimed slots are
rebound. Each assignment obtains fresh complete live-publication and owned
playlist readback, then uses the existing `youtube-publish-video.mjs` uploader
without republish or playlist creation. Separate assignments continue independently
after a failed row; that row is never retried. Receipts remain artifacts even on
failure and the ordinary parent finalizer persists accepted/missing truth once.
No direct child dispatch, paid metadata, TTS or render generation is allowed in
this mode. This mode cannot prove a channel's upload limit has unlocked; a fresh
channel `uploadLimitExceeded` may still reject the existing media upload.

The campaign ledger retains its existing JSON schema, every campaign and every
historical receipt. The shared serializer writes the campaign ledger and
publication calendar as compact JSON, preserving every reservation and field.
The publication state merge uses the same calendar serializer. Manifests and
reports retain their existing formatting. The serializer refuses output above
95 MiB to stay below GitHub's 100 MiB single-blob limit. This is not permission to
drop history or weaken manifest hashes, source fingerprints or receipt gates.

### Content-addressed campaign history (owner approved 2026-10-26)

When the ledger reaches the safe blob budget, run the no-spend local migration
`node scripts/archive-youtube-publication-campaign-history.mjs` first as a dry-run,
then with `--apply --confirm=ARCHIVE_FINALIZED_YOUTUBE_CAMPAIGNS`. It moves only
complete `finalized` campaign payloads into an immutable SHA-256-named JSON under
`config/youtube-publication-campaign-history/`. No receipt, assignment, YouTube ID,
campaign status or calendar reservation is removed or changed. Active and
reconciliation-required campaigns remain inline. An explicitly approved storage
migration may also use `--include-superseded` with
`--confirm=ARCHIVE_TERMINAL_YOUTUBE_CAMPAIGNS`. It moves only the four recognized
superseded campaign states whose every assignment has the matching superseded
status. Both paths must round-trip the entire logical campaign list. The root ledger keeps
`campaignArchives` (path, checksum and count) plus `campaignOrder` (all IDs in
original order); every campaign consumer uses `readYoutubeDurableJson` to hydrate
the complete logical registry, including historical recovery references.

Missing/tampered history, unsafe paths, duplicate IDs across archives or invalid
ordering fail closed. Writers retain the same 95MiB guard for each Git blob;
unchanged historical payloads stay in history. An explicitly edited historical
campaign becomes a newer inline override, never a second active publication;
the immutable old payload is preserved. Scratch previews may resolve the same
hash-pinned canonical history; downloaded final-state artifacts include adjacent
history files and are self-contained. The parent finalizer and state-recovery
artifact uploads include the history directory. Commit the reader/writer changes,
the root index and immutable history together before dispatching publication.
Migration is storage-only: it does not authorize uploads, thumbnail repair,
provider calls, dropping old data or increasing the safe blob limit.

If uploads succeeded but the finalizer push failed, never retry the parent or
workers. The separately approved `youtube-publication-state-recovery.yml` reads
the completed source parent's final report and worker artifacts, runs only the
existing state merger/finalizer, and compares exact expected/accepted/observed/
missing counts, artifact count and zero duplicate/receipt errors before pushing
only durable state to a clean review branch. It has no OAuth/provider secrets,
TTS/render/upload jobs or YouTube mutation calls. Review and merge this state
before planning a missing-only upload recovery. Future final artifacts include
the non-secret durable ledgers as well as the report so accepted state remains
recoverable after a push failure.

Cross-run receipt recovery enumerates every GitHub artifact page with
`gh api --paginate --slurp`, checks total/unique IDs and exact source artifact
count, and downloads each selected receipt archive by ID. It extracts only
config JSON and live-audit JSON, not video/audio media. Do not use cross-run
pattern downloads that silently enumerate only the first100 artifacts: Deck11
had108 total artifacts, and that truncated read omitted4ordinary worker bundles
(ET/FR/HR/KK) containing36already accepted receipts. Rebuilt counts must still
match the source report; incomplete evidence is never permission to reupload.

Source of truth для повторяемых смешанных волн публикации: несколько следующих ordinary-видео плюс Polyglot на каждый из 51 физического support-канала, без повторного выбора уже опубликованного контента и без независимой гонки календарей.

## Перенос уже загруженного видео в канонический плейлист

Перенос membership не является новой видеопубликацией. Для точного Deck 1 scope `config/youtube-playlist-membership-migration-deck1-20260925.json` содержит 20 существующих YouTube ID (19 ordinary, 1 Polyglot), исходные и целевые playlist ID, канал, маршрут, заголовок и durable identity. `.github/workflows/youtube-playlist-membership-migration.yml` допускает только exact ID и confirmation текущего recovery scope; он не вызывает `videos.insert`, `playlists.insert/delete` или `playlistItems.delete`.

Перед первым write на маршруте сценарий проверяет все строки этого маршрута по локальным реестрам и свежему YouTube readback: OAuth-канал, `videos.list` (ID, владелец, точный заголовок, public/processed), существование видео хотя бы в одном указанном исходном плейлисте, принадлежность и public-статус целевого плейлиста, полную пагинацию membership и отсутствие повторов. Для 16 legacy-видео без durable `playlist_key` обязательны совпадение точных set/support/target/video ID, live title/channel и целевого ключа из playlist registry; не угадывать цель по одному заголовку. Уже существующее членство в цели подтверждается без записи. Только отсутствующее членство добавляется одним `playlistItems.insert` без retry после неоднозначного ответа. Старые плейлисты и их membership сохраняются.

Каждая подтверждённая вставка сохраняет receipt до следующей строки; finalizer добавляет только эти подтверждённые записи в ordinary/Polyglot durable registry и сохраняет прежние playlist ID в `playlistMembershipMigration.previousPlaylistIds`. Отсутствие receipt не означает отсутствие записи на YouTube: после ошибки нужен отдельный read-only контроль, а не повторный запуск всей миграции. Успешный GitHub dispatch сам по себе не доказывает 20 переносов; смотреть receipt/readback и finalizer.

Первый apply `36135383035` получил успешный ответ на первые три `playlistItems.insert`, но немедленный `playlistItems.list` ещё не увидел их, поэтому route jobs остановились без receipts. Полный read-only control `36157849874` подтвердил canonical membership для `kagAu_6Ry9E` и `0kgDTI2hTdg`; отдельный полный authenticated KK snapshot подтвердил `r6qSzH_CXy4`. Recovery-манифест сохраняет эти три ID как already accepted и разрешает максимум 17 новых inserts. На повторном apply эти три обязаны находиться в канонических плейлистах до любого write и никогда не вставляются снова. После остальных inserts выполняется ограниченное ожидание только через GET (до 18 проверок за ~170 секунд) без повторного POST; finalizer получает receipts как для уже подтверждённых трёх, так и для новых подтверждённых membership.

## Видимость дополнительных плейлистов после переноса

После подтверждённого переноса 20 видео полный read-only контроль `36171775738` проверил 51 канал, 3 740 плейлистов и полное членство без blockers. Точный `config/youtube-redundant-playlists-unlist-20260926.json` содержит 61 дополнительный публичный плейлист (28 пустых, 33 с видео, уже находящимися в зарегистрированном основном). Остальные совпадения названий, особенно разные региональные варианты и неясные Polyglot, не входят в это действие. Цель — `unlisted`, не `private`: старые ссылки продолжают работать, но дополнительные плейлисты не показываются на канале и в поиске. Основные плейлисты и видео остаются публичными; удаления и переноса видео нет.

Один `.github/workflows/youtube-redundant-playlists-unlist.yml` требует exact manifest ID и `UNLIST_EXACT_REDUNDANT_PLAYLISTS_61`. Перед любым PUT все четыре OAuth-маршрута отдельно подтверждают владельцев и полный состав; общий gate запрещает apply при провале хотя бы одного маршрута. Apply повторяет проверки прямо перед записью: extra ID не зарегистрирован как основной, владелец/название совпадают, source membership точно соответствует manifest, каждое его видео есть в public canonical playlist. На playlist вызывается максимум один `playlists.update` с `part=snippet,status`: прежние title, description, defaultLanguage и podcastStatus передаются без изменений и проверяются GET; playlist с legacy tags блокируется для ручного разбора. Первый запуск `36225672576` завершился до любой записи: YouTube отверг `part=status` с присутствующим `snippet` как `400 unexpectedPart`, все четыре маршрута остановились на первом PUT, receipts не возникли. Исправление не повторяет PUT после неоднозначной ошибки. Все успешные изменения подтверждаются GET, сохраняются как receipts и затем в `config/youtube-playlist-visibility-migrations.json`; partial failure не даёт права повторять весь список вслепую. Для отката конкретного playlist ID требуется отдельная явная операция `unlisted -> public` после свежей проверки; исходное состояние и ID сохраняются в ledger.

## Пользовательский контракт

Запрос вида «для Deck #2 опубликуй по 5 следующих ordinary и по 1 следующему full Polyglot на каждый канал» означает одну кампанию:

- support-слой: ровно 51 физический канал; `EN-GB -> EN`, `ES -> ES-419`, `PT -> PT-BR` как support/native, но региональные варианты сохраняются как target;
- ordinary: первые 5 незанятых tail assignment на каждый канал;
- Polyglot: первый незанятый full bundle tail на каждый канал;
- календарь: только shared allocator из `config/youtube-publish-schedule-policy.json`, самая ранняя безопасная свободная ячейка, без пропуска более ранней пустой даты;
- publication mode: `scheduled`, upload privacy `private`, публичность наступает в `publishAt`;
- runtime image generation: запрещена;
- `customThumbnailUploadAllowed=false` или неизвестное значение: видео разрешено, используется YouTube automatic thumbnail, custom cover не создается и `thumbnails.set` не вызывается;
- `customThumbnailUploadAllowed=true`: apply требует точный approved Git-tracked JPG с совпадающим checksum;
- `longVideoUploadAllowed` независим от custom-thumbnail capability. Только явное `true` разрешает full Polyglot дольше 15 минут; это не следует выводить из отсутствия/наличия JPG. Если значение `false` или неизвестно, planner до claim детерминированно меняет requested `full` на `short_unverified`, записывает `requestedContentScope=full` и `autoFallbackReason=long_video_upload_not_confirmed`, и ставит измеряемый потолок `895s` (`14:55`). Значение `shortUnverifiedPolyglotCardLimit=0` означает динамический максимум: renderer один раз измеряет cached TTS для candidate deck + intro/outro, берёт максимальный непрерывный префикс, который укладывается, и использует те же дорожки для render. Такой short является рабочим fallback для этого Polyglot product slot: control не показывает его как новый actionable full tail, а выносит в `fallbackCoveredPolyglotTails` с активным YouTube ID. Будущий full upgrade остаётся отдельной явной операцией только после подтверждения `longVideoUploadAllowed=true`; если кампания фактически предлагает full поверх active short, dispatch preflight блокирует её до explicit scope-upgrade решения.
- Для каждого support planner выполняет no-spend `videoProductionReadiness` gate: проверяет tracked voice mapping и статус в `config/youtube-channels.json`. Edge voice с валидной map считается configured; другой provider требует явного `status=ready` и `checkedAt` после отдельной проверенной production-проверки. `status=blocked`/`unavailable` не делает общую волну ошибочной и не создаёт claim: подходящие строки поддержки записываются в `evidence.productionDeferredAssignments` как отдельный tail, без calendar slot, metadata, TTS или render. Exact partial recovery для заблокированной поддержки fail-closed и требует сначала восстановить readiness. Текущий `HY` имеет явный `status=ready`, reason `user_confirmed_ai33_generation`, `checkedAt=2026-07-26`; прежний smoke `30200194901` с transient `HTTP 503` не является ни подтверждением, ни запретом для этой отдельной user-confirmed readiness, а любая новая provider failure всё равно останавливает lane без retry.
- До metadata/TTS/render scheduled apply требует complete playlist discovery: уже существующий playlist обязан быть `public`, а complete no-match остаётся create-eligible (новый playlist создаётся public).
- никакого watch, автоматического retry или повторного dispatch.

Для полного стандартного запроса без production-deferred supports размер волны равен `51 * (5 + 1) = 306`: 255 ordinary и 51 Polyglot. Если readiness известной поддержки заблокирован, manifest явно показывает меньший фактический count и отдельный deferred tail; это не является молчаливой потерей строк. Текущая активная маршрутизация — четыре проекта: `youtube-1` обслуживает 12 каналов, `youtube-2`–`youtube-4` по 13; проекты 5–8 не выбираются новыми кампаниями.

## Route queues

Не сужать кампанию до первых пяти каналов проекта. Immutable manifest включает весь явно запрошенный scope колоды (ordinary, Polyglot или оба типа). Parent запускает четыре активные route queues (`youtube-1`…`youtube-4`); внутри каждой очереди одновременно работают не более `5` физических support-каналов. Когда один channel worker завершился, GitHub автоматически запускает следующий support из того же route, пока не будет обработан весь manifest этого проекта. Для смешанной кампании Polyglot-очередь конкретного route стартует после ordinary-очереди этого route. Это execution cap, а не лимит scope кампании.

Каждый support сохраняет свой lock. Если на одном физическом канале осталось несколько Polyglot bundle rows, его один worker выполняет их строго последовательно; другой support этого же route может идти параллельно в пределах пяти каналов. Metadata по routes использует ограниченную параллельность: до четырёх проектов одновременно, при сохранении единого распределённого campaign token budget. Меньшая доступная capacity GitHub только ставит worker в очередь и не меняет immutable manifest.

Metadata title gate остаётся fail-closed: AI-заголовок обязан пройти языковой/search-intent policy, иначе используется локализованный deterministic template. Если сам локализованный template короче минимальных `25` Unicode-символов (`15` для `ZH/JA/KO`), генератор дополняет его стабильным брендом `FlashcardsLuna`, а при необходимости уже имеющимися локализованными именами target-языка и колоды. Дополнение не переводит текст заново, не меняет voice/render и никогда не разрешает заголовок длиннее YouTube-предела `100` символов; если безопасной длины всё равно нет, metadata route останавливается до TTS/render/upload.

Единственное автоматическое деление кампании — реальный дневной лимит `videos.insert` конкретного API project. По предоставленному пользователем шестимесячному разрешению проекты 1–4 ограничены `1,100` inserts и `510,000` general units каждый в день; planner читает эти пределы из routing config. Если route превышает лимит, он сохраняет защищённые recovery rows и записывает остальные identities как `routeQuotaDeferredAssignments`. Это не замена и не ручное урезание до 40/10/5.

Campaign-owned ordinary и Polyglot workers обязаны использовать ровно закреплённый в immutable manifest `publishAt`. Их локальный schedule planner не имеет права применять `--reschedule-past-reservations`: если claimed slot перестал быть достаточно будущим, worker останавливается до YouTube write, а перенос выполняется отдельным exact rollover/recovery. Legacy standalone workers без campaign claim по-прежнему могут переносить собственные старые reservations.

## Почему старый bulk-контур давал дубли и пропуски

Старые ordinary и Polyglot dispatchers выбирали «следующие» элементы и писали календарь независимо в каждом child run. Между планированием и durable merge не было единой транзакции:

1. несколько workers могли прочитать одинаковое старое состояние;
2. каждый вычислял следующий target/slot самостоятельно;
3. видео могло успешно загрузиться, а child persist-job не успевал записать registry;
4. следующий запуск видел старый ledger и снова выбирал уже загруженное видео;
5. отдельные ordinary/Polyglot allocator passes могли занять календарь в разном порядке и оставить дату пустой;
6. 51 ordinary плюс 51 Polyglot worker делали около 102 мелких Gemini-запросов вместо крупных batch.
7. пустой `youtube_playlist_id` поздно трактовался как разрешение на `playlists.insert`, хотя это мог быть уже существующий, но не записанный локально плейлист.

Количество видео или строк registry никогда не является доказательством полноты. Apply разрешается только после authenticated live audit всех активных маршрутов 1–4.

## Durable state

- `config/youtube-publication-snapshot.json`: свежий API readback, не apply token;
- `config/youtube-playlist-discovery-snapshot.json`: свежая полная route-authenticated инвентаризация owned playlists и их video IDs; не apply token;
- `config/youtube-publication-campaigns.json`: campaign state и receipts;
- `config/youtube-publication-campaign-plans/<campaignId>.json`: неизменяемый manifest;
- `config/youtube-publish-calendar.json`: shared physical-channel slots и campaign claims;
- `config/youtube-published-videos.json`: ordinary publications;
- `config/youtube-polyglot-published-videos.json`: Polyglot publications;
- `config/youtube-polyglot-progress.json`: Polyglot progress;
- `config/youtube-cover-assets.json`: approved cover manifests.

Campaign cover review для Deck #1 и Deck #2 строится детерминированно через `scripts/build-youtube-campaign-cover-review.mjs`: Deck #1 использует Git-tracked основу `assets/youtube-cover-templates/deck1-polyglot-approved-base.png`, Deck #2 — `assets/youtube-cover-templates/deck2-universal-approved-base.png`. Одобрение записывает exact campaign manifest в `config/youtube-cover-assets.json`, но apply остаётся заблокирован, пока manifest, JPG и sidecar не отслеживаются Git. Отсутствующие исторические manifest paths нельзя сохранять как active approved declarations: planner проверяет каждую такую запись fail-closed, даже если для assignment уже существует более новая точная обложка.

Campaign source deck тоже неизменяем: plan фиксирует SHA-256 локального Deck JSON. Apply допускает Git-tracked JSON, настроенный Drive file ID с той же локально проверенной копией либо подтвержденный исторический Git blob, чей object ID совпадает с локальным файлом. Read-only control preflight и apply сначала разрешают `data/deck-sources.json` и скачивают exact Drive JSON; только если Drive source отсутствует или не дал файл, они используют Git-tracked/historical fallback. GitHub runner делает full-history checkout, проверяет exact blob object, передаёт его parent metadata phase и обоим reusable workers, восстанавливает через `git cat-file blob` и затем сверяет фактический SHA. Commit-based `git show commit:path` остаётся legacy fallback; если commit указан вместе с blob, preflight требует точного `commit:path -> blobId` и блокирует mismatch. Deck #2 `home_kitchen_cooking_actions_a1_a2` сейчас подтвержден как historical blob `144f997ab79e4e99efaf18c0d7592fb904609dd1`; повторно коммитить игнорируемый 37 MB JSON не требуется.

Ordinary identity: `setId + canonical supportLang + targetLang`. Polyglot product identity: `setId + canonical supportLang + bundleKey`; `contentScope` и target hash являются атрибутами единственного продукта, не разрешением создать второй active video. Active `short_unverified` закрывает операционный fallback этого product slot и поэтому не попадает в actionable `tails`; control сохраняет его отдельно как `fallbackCoveredPolyglotTails`. Он не превращается в full-видео: upgrade в full остаётся отдельным exact-key решением. Любая фактическая попытка предложить full поверх active short является cross-scope blocker.

### Fallback coverage in publication control

Контроль различает три состояния Polyglot product slot:

- `tails` — действительно отсутствующая и допустимая к планированию публикация;
- `fallbackCoveredPolyglotTails` — full scope отсутствует, но уже есть активный `short_unverified`, поэтому новый upload не нужен и duplicate-safe planner не выбирает этот slot;
- фактический full upgrade — отдельная подтверждаемая операция после live/readback подтверждения `longVideoUploadAllowed=true` и отсутствия активного short либо после явного supersede/upgrade workflow.

Aggregate report показывает `polyglotFallbackCoveredCount` отдельно от `tailCount`. Это предотвращает ситуацию, когда уже загруженный короткий fallback выглядит как потерянное видео, сохраняя при этом полную историю и возможность будущего upgrade.

Legacy per-video planners may still emit a compatibility `polyglotKey` without the trailing `contentScope`. Campaign ownership detects product conflicts by the canonical unscoped `polyglotProductSlotKey` (`set + support + bundle`), while the scoped `polyglotSlotKey` remains the calendar-reservation identity. Exact ownership still requires the exact scope, canonical target set, campaign ID and manifest hash. A matching product with target or scope drift remains visible but does not satisfy campaign ownership.

Активная campaign claim блокирует повторный выбор assignment и физического `channelKey + publishAt` slot до `finalized` или отдельной подтвержденной reconciliation-процедуры.

## Integrated recovery wave

2026-10-10 пользователь разрешил для additive512 повторную сборку только двух no-receipt LV rows вместо reuse готовых MP4. Поэтому эта кампания использует обычный parent production путь без `ready_media_spec`; дополнительные изменения mixed-media execution не требуются. Согласование не распространяется на повтор уже accepted видео.

Явный режим `--add-recovery-on-top` сохраняет полную новую per-channel норму и добавляет точные no-receipt source rows сверх неё. Базовый план строится с действующими source claims (они не освобождаются для выбора новых уроков). Source rows получают отдельные будущие свободные slots. Manifest хранит `newAssignmentKeys`, `recoveryAssignmentKeys`, исходную новую норму и фактические максимумы; consolidator повторно проверяет точное соответствие source claims и полной новой матрицы. Это не разрешение на повтор accepted rows и не обход live, calendar, playlist, scope или quota gates. Режим несовместим с `--complete-deck-tails`; прежний режим включения хвостов внутрь нормы остаётся по умолчанию.

По отдельно согласованному channel budget разрешён `--ordinary-count-overrides=LV:8` вместе с `--add-recovery-on-top`: при общей новой норме 9 обычных LV получает ровно 8 новых обычных плюс точные source recovery rows. Override обязан быть целым в диапазоне 0..общая норма и принадлежать выбранному support. Он сохраняется в `newOrdinaryPerChannelOverrides`; consolidator повторно проверяет всю exact per-channel матрицу, а не только её максимумы. Это не автоматическое уменьшение нормы при ошибке и не разрешение добавлять новый Polyglot сверх согласованных двух старых LV.

Для Deck 11 локальная проверка 2026-10-10 дала additive plan `512 = 510 новых (459 ordinary + 51 Polyglot) + 2 LV recovery (1 ordinary + 1 Polyglot)`, routes `120/130/132/130`, existing playlists `512`, blockers `0`. Claim consolidation проверен только dry-run, без durable writes или publication. Это план, не доказательство запуска. Текущий `ready_media_spec` parent workflow является отдельным whole-campaign режимом и не поддерживает смешивание двух готовых MP4 с новой массовой сборкой: перед dispatch необходима отдельная проверенная интеграция mixed execution, либо явно согласованная повторная сборка только двух no-receipt LV rows. Accepted видео не пересобираются и не повторяются.

Если полная wave не стартовала либо частично принята YouTube, а точные missing rows остаются `claimed` без receipt/artifact/YouTube ID, новая полная волна может включить их в свой лимит, но не может молча заменить их другими tail. Источник может быть полностью не запущенной `claimed` campaign либо точным no-receipt подмножеством `reconciliation_required` campaign; уже accepted/observed assignments во втором случае остаются неизменными. `scripts/plan-youtube-integrated-recovery-wave.mjs` создаёт только no-spend manifest: фиксирует каждый source assignment, выбирает complement до строгих `ordinaryPerChannel + polyglotPerChannel` на каждом из 51 support-каналов и переносит source rows на будущие свободные slots. Scope Polyglot, включая `short_unverified`, сохраняется точно; source full/short нельзя подменять новым bundle.

Для финального закрытия колоды тот же planner имеет явный `--complete-deck-tails` режим. Он временно освобождает в preview все active `claimed` rows этой колоды без receipt, выбирает весь exact ordinary tail из свежего control и только те Polyglot product slots, которые принадлежат этим source claims. Неравномерная матрица фиксируется через `allowPartialOrdinaryTail` / `allowPartialPolyglotTail` с объявленными максимумами на канал; каждый source assignment обязан войти в новый manifest с тем же exact key, Polyglot scope и targets. Режим запрещает добавлять full-upgrade tail поверх уже live short product и блокируется, если любой route превышает `100` uploads.
Live control в этом режиме остаётся полным по всем active routes и каналам. Playlist discovery требуется только для support-каналов, у которых есть ordinary tail или active source claim в итоговой кампании: уже закрытые каналы без назначений не заставляют повторять их playlist audit. Exact equality со всем ordinary tail из полного control report остаётся обязательной, поэтому сужение playlist scope не скрывает недостающие видео.

Перед durable claim обязательны: свежий complete/healthy all-route control с pagination/status readback, отсутствие live collision для каждой конечной assignment identity, exact inclusion всех source keys, лимит каждого route `<=100` video inserts, aggregate limit и успешный dry-run `scripts/consolidate-youtube-unlaunched-claims.mjs`. Для частичной campaign consolidator получает exact `--source-campaign-id`, освобождает только её выбранные no-receipt detailed claims/calendar reservations и не меняет accepted rows либо top-level `reconciliation_required`. Только затем он создаёт один новый claimed manifest. Planner, consolidator и этот переход делают `0` provider calls и `0` YouTube writes; parent apply остаётся отдельным явным действием.

Если fresh playlist discovery находит несколько public playlists с одной stable identity, выбор не делается по пустому ID или случайному порядку API. После явного пользовательского решения canonical ID сохраняется в `config/youtube-playlists.json`; discovery затем требует, чтобы именно этот ID принадлежал тому же channel. Для 13 исторических Deck #3 ordinary pairs `ET→KN`, `ET→LO`, `IS→KN`, `KA→HY/KK/KM/KN/LO`, `KK→HY`, `LO→KM`, `TL→HY/KK`, `UZ→HY` пользователь утвердил playlist с уже существующим видео Deck #2. Вторые legacy playlists не удаляются и видео между ними не перемещаются этой операцией.

## Safe publish sequence

For a standard apply explicitly requiring the batch to stop at the first
provider HTTP 429, set `stop_on_429=true` on the parent dispatch. To stop on
HTTP 403 as well, also set `stop_on_403=true`. Fast Lane enables both with
`fast_stop_on_403_or_429=true` on approved apply. One campaign
still owns the complete manifest. Metadata routes, publish routes, channel
workers, TTS calls, and YouTube writes are serialized in this mode. Ordinary
workers prepare all audio for their assigned targets serially before starting
up to three render processes. Those processes use cached audio and fail on a
missing clip without starting a new synthesis call. A 429
from guarded fetch calls or the Edge TTS handshake stops before another
provider request. Guarded HTTP 403 responses stop in the same way when enabled.
With the explicit `edge_tts_retry_429=true` input, an Edge TTS handshake 429
uses the existing 30, 60, and 120 second backoff plus jitter, within the
configured synthesis attempt budget. Subsequent attempts use the same voice
and clip. On exhaustion the campaign stops. Other providers and YouTube
retain their configured stop behavior. In the upload step the failure goes through the existing error handler
to preserve any already accepted video ID, and the finalizer can persist partial
results. The evidence artifact records the HTTP status and provider host only,
with a time stamp. The remaining jobs do not start after a worker failure. A mixed campaign
starts each route’s Polyglot queue only after that route’s ordinary queue
completes successfully. Ready-media apply is rejected in this mode. The
normal parallel topology remains the default. For scoped stops, explicitly
select `fast_stop_on_403_or_429=channel` (parent `channel_local_stop=true`
with both HTTP flags). Four routes can each run five channels, with up to
three ordinary renders per channel. Uploads within each channel are sequential.
A failed ordinary channel does not get its Polyglot worker. Successful and
Polyglot-only channels remain eligible, and independent routes continue.
This mode retains the approved Edge TTS cooldown when explicitly selected.

Если source recovery содержит только ordinary-хвосты, integrated per-channel wave сохраняет новые Polyglot assignments базового плана на всех каналах. Она не требует старого Polyglot хвоста для каждого support; per-channel count и live product-slot collision gates остаются обязательными.

При объединении частичного recovery с новой per-channel волной исторический `finalizeSummary.missingCount` не переписывается. Он обязан равняться сумме ещё активных no-receipt claims и source rows `superseded_partial_recovery`, уже принятых завершённой recovery-кампанией. Каждая исключаемая восстановленная строка требует exact successor campaign ID, same set/assignment key, `finalized` с нулевым missing/receipt/duplicate/unexpected count и `upload_accepted` с YouTube ID; source claim для неё должен быть неактивен. Unfinished или неподтверждённый successor блокирует объединение. Это позволяет включить восемь оставшихся HY/LV в следующую волну Deck 10 после завершённого NL4 без повторной загрузки NL и без увеличения per-channel объёма.

Текущий маршрутный и квотный source of truth — `docs/youtube-api-project-routing.md`: для новых кампаний используются только активные `youtube-1`–`youtube-4`. Упоминания восьми активных маршрутов, обязательного участия `youtube-5`–`youtube-8` и лимитов `100/800` ниже относятся к историческим run-ам и не являются текущими пределами.

1. Один read-only `.github/workflows/youtube-publication-control.yml`, без watch и без публикации. По умолчанию `audit_routes=ALL` сохраняет строгий аудит всех active routes. Дополнительный opt-in режим принимает явный subset, например `audit_routes=youtube-6,youtube-7,youtube-8`; он разрешён только для campaign, чьи explicit `campaign_supports` целиком принадлежат выбранным routes. `ALL` в `campaign_supports` при route-scoped планировании запрещён. Для exact recovery допускается ещё более узкий read-only evidence mode: явные `audit_routes` вместе с `audit_supports=HY` читают только названный support в этих route и не могут использовать `audit_routes=ALL`, persist snapshot или строить новый campaign plan. Он доказывает только live state выбранного assignment scope и не заменяет normal all-route audit. Aggregate обязан доказать exact set выбранных route keys, а snapshot — наличие каждого выбранного support; отсутствие, лишний route или support вне scope блокируют plan. Полный свежий playlist-discovery snapshot может безопасно использоваться как superset для scoped campaign, если в нём есть каждый selected support, нет duplicate discovery и его complete/blocker/freshness gates проходят; planner использует только playlist rows selected support. Имена route artifacts принимаются в форме `youtube-N`, без жёсткого диапазона номеров; признак `all_routes` передаётся из selector workflow, а не выводится из случайного числа скачанных файлов. Этот вариант не заменяет и не ослабляет default all-route режим и не позволяет переносить канал на чужой OAuth/API project. Без campaign-плана workflow читает uploads pagination и `videos.list(status)` для выбранных routes, строит свежий live snapshot и не обходит плейлисты. Для no-spend campaign-плана передать точные `campaign_supports`, `campaign_ordinary_per_channel` и `campaign_polyglot_per_channel`: workflow дополнительно читает только owned playlists этих support-каналов. State drift сохраняется как evidence/snapshot with blockers instead of aborting audit job; campaign planning/apply remains blocked until selected-scope duplicates, registry and calendar blockers are zero. Live snapshot и выбранный playlist-discovery snapshot должны быть не старше 3 часов (180 минут).

Upload-playlist audit по умолчанию читает до 100 страниц (до 5 000 uploads) на канал. Тот же предел обязателен во внутренних pre-upload audit обычных и Polyglot worker-ов: неполная pagination является blocker, а не доказательством отсутствия видео.

Owned-playlist discovery повторяет только GET при HTTP `500/502/503/504`: максимум три попытки на ту же страницу с паузами `500/1000 ms`. Page token не меняется до успешного ответа. Persistent failure остаётся blocker; `403`, `404`, `429`, OAuth refresh и любые YouTube writes этим механизмом не повторяются. Ошибка `playlistItems` включает exact playlist ID для диагностики. Это устраняет немедленное падение NL discovery на одиночном `503 backendError`, не объявляя неуспешное чтение пустым или полным.

Если `playlists.list(mine=true)` вернул public playlist, а `playlistItems.list` отвечает `404 playlistNotFound`, один этот ответ больше не считается доказательством удаления. Для playlist с authenticated `contentDetails.itemCount <= 15` read-only audit может подтвердить членство через публичную YouTube Atom feed: exact playlist ID, channel ID, число и уникальность video IDs обязаны совпасть. Такой playlist остаётся в live discovery с `membershipSource=verified_public_feed_after_api_404`; ни playlist, ни видео повторно не создаются. Если feed недоступна, неполна или не совпала, ID сохраняется в `disappearedPlaylistIds` как недоступный для подтверждения и остаётся blocker для durable assignment. Другие ошибки playlist API, неполная pagination или duplicate identity по-прежнему fail-closed. Это исправляет ложную классификацию HU→HY и NO→KA в Deck #10: оба старых ID публично существуют и их feed содержит соответственно 8 и 8 известных видео; отдельный HU Deck #1 video находится в другом live playlist и не переносится автоматически.

Если `channels.list(mine=true)` возвращает uploads playlist канала, но `playlistItems.list` для него отвечает `404 playlistNotFound`, live-publication audit не завершается необъяснимым падением: он сохраняет partial readback, exact `uploadsPlaylistId` и причину в support report. Такой support остаётся неполным и получает отдельный `live_upload_playlist_not_found` blocker в publication control; это не считается пустым каналом и не разрешает публикацию. После восстановления доступа/playlist нужен новый полный all-route control.

Owned-playlist discovery reads up to 1,000 `playlistItems.list` pages (up to 50,000 items) per playlist. This covers very large established playlists while retaining a hard fail-closed bound: a remaining `nextPageToken` is still an incomplete-pagination blocker, never permission to publish. Repeated page tokens remain a blocker except for one explicitly recorded terminal case: every read page must return the same `pageInfo.totalResults`, and both the total read rows and unique `playlistItem.id` count must exactly equal it. Only then does the report record `terminalRepeatedTokenRecovered=true`. A separately approved `terminalEmptyPageRecovered=true` is narrower: a non-empty page must be followed by a request for its own cursor that returns zero rows and repeats that same cursor. It records `itemMembershipComplete=false`; the playlist may resolve only by its durable ID, stable marker or exact title, never by source-video membership, and it can never prove a playlist absent or authorize `playlists.insert`. Any repeat outside these two exact proofs fails closed instead of spending the whole cap on an API pagination loop.

Exact zero-upload recovery may use `playlist_preflight_mode=target_playlist_only` only when the claimed assignment already has one durable playlist ID, `createAllowed=false`, and the apply input contains `ALLOW_TARGET_PLAYLIST_ONLY_PREFLIGHT`. The worker reads that ID from the immutable campaign assignment (not from a mutable child plan), then performs authenticated owned-playlist discovery for the target channel and validates that one selected playlist is complete, public, channel-owned and resolves through the immutable plan; it does not reinterpret the selected result as a full channel inventory and it cannot create a playlist. The normal `owned_complete` mode remains mandatory for new or multi-assignment campaigns, and a target-only report is never a substitute for the all-route control required for ordinary planning.

Финальная ordinary-волна исчерпываемой колоды может явно передать `campaign_allow_partial_ordinary_tail=true`. Этот режим сохраняет `campaign_ordinary_per_channel` как верхнюю границу, но допускает меньше назначений только там, где после исключения live publications и active claims больше нет unclaimed ordinary tails. Без явного флага exact-count gate остаётся строгим. Режим не разрешает дубли, замену set ID или автоматическое дополнение из следующей колоды.
2. Локальный planner ниже остается эквивалентным fallback для уже скачанных exact snapshots; не запускать второй независимый selector поверх GitHub plan:

```bash
npm run plan:youtube-publication-campaign -- \
  --set=home_kitchen_cooking_actions_a1_a2 \
  --supports=ALL \
  --ordinary-per-channel=5 \
  --polyglot-per-channel=1 \
  --min-future-minutes=90 \
  --max-snapshot-age-minutes=180 \
  --require-apply-ready \
  --output=outputs/youtube-publication-campaign-plan.json
```

3. Показать exact assignments, явный список `productionDeferredAssignments`, schedule range, route counts, cover readiness, playlist readiness и cost/quota estimate. Для каждого assignment playlist может быть только `resolved_existing` с проверенным live ID либо `verified_absent` после полной channel inventory. Blank registry ID без discovery остается blocker. Остановиться до explicit approval.

Quota estimate разделяет `estimatedVideoUploadCalls` и general quota, включая `byRoute`. Для general quota план показывает `playlistItems.insert=50` на видео, `playlists.insert=50` только для `verified_absent`, и `thumbnails.set=50` только для разрешённой custom cover. Пока playlist discovery отсутствует, cost preflight fail-closed считает maximum create для всех assignments. Историческая оценка `100 units` за `videos.insert` здесь не используется. Стандартные route shards `36/42/42/42/36/36/36/36` остаются ниже 100 upload calls на route; вся кампания обязана укладываться в единый предел 800 upload calls per America/Los_Angeles quota day. Standby route не используется для обхода этого предела.

4. После approval записать одну атомарную claim и immutable manifest:

```bash
npm run claim:youtube-publication-campaign -- \
  --manifest=outputs/youtube-publication-campaign-plan.json \
  --apply \
  --confirm=CLAIM_YOUTUBE_PUBLICATION_CAMPAIGN
```

5. Commit/push только exact code/config/manifest/assets по проектным Git-правилам. Apply из незапушенной ветки запрещен.
   Для крупных claim-файлов, когда локальный Git transport ограничен таймаутом, разрешённый эквивалент — `.github/workflows/youtube-publication-campaign-claim.yml`: он принимает только `source_run_id`, `set_id`, exact `campaign_id`/`manifest_hash` и `CLAIM_YOUTUBE_PUBLICATION_CAMPAIGN`, скачивает aggregate preflight artifact на runner, запускает тот же claim script и коммитит только registry/calendar/immutable manifest. Если между отдельными workflow может истечь 3-часовая freshness-проверка, `youtube-publication-control.yml` допускает явный atomic режим `claim_campaign=true` с `claim_target_branch` и тем же confirmation: claim берёт только plan, построенный его собственным завершённым aggregate job, и остаётся без provider/YouTube writes. Target branch обязан существовать, быть чистым и совпадать с SHA control-run; после него по-прежнему нужен обычный PR/merge до parent apply.
   Для deck source с `deckSource.mode=verified_drive_with_local_fingerprint` claim-ветка может не содержать `data/decks/<set_id>.json`: claim сверяет конфигурацию Drive и сохраняет fingerprint из read-only плана, а apply preflight обязан скачать этот же файл и проверить exact SHA-256 до запуска metadata/render/TTS.
6. Один fire-and-forget `.github/workflows/youtube-publication-campaign.yml` в `mode=apply` с exact `campaign_id`, `campaign_manifest_hash` и `confirm_campaign_apply=APPLY_YOUTUBE_PUBLICATION_CAMPAIGN`. Apply preflight заново сверяет channel production readiness и запрещает legacy `full` Polyglot без `longVideoUploadAllowed=true` до metadata/TTS/render. Затем он строит worker matrix только для video type, который запрошен в claimed campaign: ordinary-only и Polyglot-only recovery campaigns валидны; отсутствующий другой type не является blocker. Polyglot-фаза сохраняет зависимость от завершения ordinary-фазы, чтобы два типа видео одного support-канала не рендерились и не загружались одновременно, но частичный ordinary failure больше не блокирует независимые Polyglot workers. Polyglot всё ещё не стартует при failed preflight/metadata или ручной отмене. Finalizer объединяет receipts обеих фаз, сохраняет успешные uploads и оставляет только exact missing assignments в `reconciliation_required`; полный повтор исходной кампании запрещён. Parent передаёт reusable ordinary/Polyglot workers внутренний boolean `campaign_owned_apply=true`, объявленный только в `workflow_call`; ручная `workflow_dispatch` форма его не экспонирует. Защита не использует `github.event_name`, потому что reusable worker наследует событие parent. Каждый worker строит strict authenticated report до render и ещё раз непосредственно перед upload: ordinary report scoped to `ordinary` и привязан к exact worker targets, Polyglot report scoped to `polyglot` и привязан к exact bundle candidate. Scope исключает только ожидаемый другой video type из live/registry completeness текущего worker; общие calendar collisions и свежие unclassified uploads остаются блокерами. Uploader сверяет, что report разрешает именно тип загружаемого metadata.
7. Не смотреть child runs непрерывно. Один bounded readback позже. На failure после metadata/render/TTS/image остановиться и сообщить artifact/stage; не retry и не reupload.

Для exact partial recovery route report может содержать уже известные blockers других support-каналов, если эти blockers появились после parent upload и не относятся к выбранному recovery. Такой recovery допускается только когда complete/status/pagination evidence остаётся свежим, у выбранных support-каналов и у global-слоя blockers ровно ноль, а validator явно сохраняет число проигнорированных unrelated blockers. Он не разрешает обходить blocker выбранного канала, global blocker, duplicate или product-slot collision.

Source assignment со статусом `upload_accepted_schedule_reconciled` после проверенной локальной сверки расписания считается уже принятой публикацией только при наличии YouTube video ID. Exact partial recovery обязана подтвердить этот ID в свежем live control и не включает такую строку в missing/reupload; строка с этим статусом без ID остаётся blocker. Это сохраняет принятые видео при восстановлении остальных `claimed` хвостов той же кампании.

`youtube-video-publish.yml` и `youtube-polyglot-video-publish.yml` являются только внутренними reusable workers: их ручной `workflow_dispatch mode=apply` намеренно запрещён. Это исключает независимые calendar claims, per-child live control и competing state commits; новые волны запускаются только через уже claimed campaign.

## Точный repair scheduled даты

`youtube-repair-scheduled-publish-at.yml` обслуживает только committed plan `config/youtube-schedule-repair-plans/deck1-polyglot-calendar-conflicts-20260715.json`. Он не создаёт новую публикацию: перед единственным `videos.update(status)` сверяет владельца канала, `private` и прежний `publishAt`. После write workflow делает bounded propagation readback: ждёт 15 секунд, затем читает тот же ID максимум три раза с двумя дополнительными паузами по 10 секунд. Он никогда не повторяет `videos.update`; в failure evidence сохраняет `before`, ответ update и все post-update readback. В workflow нет render, TTS, metadata, thumbnails, playlist operations, uploads или deletes. Если первый ID даёт mismatch или API error, второй не пытается менять. Уже перенесённый на точную целевую дату ID остаётся read-only.

## Metadata batching

Campaign apply сначала выполняет отдельную metadata matrix по всем `publicationReady=true` routes. Route jobs используют `max-parallel: 4`: до четырёх проектов одновременно обращаются к Terra/Luna, остальные ждут освобождения слота; GitHub runner queue сама по себе не считается ограничителем provider concurrency. Единый campaign token budget по-прежнему делится между route jobs и не умножается на число параллельных проектов. Внутри route ordinary и Polyglot tasks смешиваются в synchronous batches до 5 независимых `requestId` на один запрос. После GitHub activation четырёх активных маршрутов стандартная волна 306 видео потребует 63 route-batched requests (`15 + 16 + 16 + 16`), а не 102 child-worker requests. Теоретический global minimum равен 62, но route split сохраняется, потому что route artifacts/checkpoints и GitHub Environments разделены. Batch size `5` является production maximum: run `29323860280` доказал, что batch `10` может трижды превысить output capacity (`MAX_TOKENS` на обоих direct keys, затем truncated VectorEngine JSON) до render/TTS/upload.

После metadata parent одновременно вызывает восемь combined route-workflows (`max-parallel: 8`). Каждый route-workflow сначала запускает не больше пяти ordinary support-каналов (`max-parallel: 5`) и автоматически подхватывает следующий канал после освобождения места, а затем сразу запускает свою Polyglot-очередь с тем же пределом `5`. Поэтому быстрый проект больше не ждёт ordinary-хвост медленного проекта. Частичный ordinary failure внутри route не подавляет независимые Polyglot rows: exact receipts оставляют только фактический хвост для recovery. Пока routes 5–8 blocked, кампания с ними останавливается в preflight; она не заменяет их тихо маршрутами 1–4. Per-channel lock в reusable workflow защищает только один channel, а не общий route/project quota. Внутри ordinary worker используется `concurrency=3`: одновременно собираются максимум три target-видео одного support-канала; voice mapping, TTS rate/pitch, render arguments и QA gates не меняются. Ожидаемое ускорение ordinary-фазы составляет примерно `15–30%`, но зависит от runner CPU, FFmpeg и TTS latency. Запуск шестого канала того же проекта не разрешён, пока не завершится один из предыдущих пяти. Вложенный route-workflow обязан сохранить `actions: read` и `contents: write`, потому что GitHub статически проверяет permissions вызываемых publication-workflows до создания jobs. Это не возвращает множественные state writers: при `campaign_id` дочернее persistence отключено, а durable receipts по-прежнему записывает один parent finalizer.

Ordinary и Polyglot workers используют GitHub cache только для неизменяющих результат runner-зависимостей: npm download cache, pip download cache и Playwright Chromium browser cache. `edge-tts`, voice mapping, rate/pitch, текст, TTS hash identity, render arguments и все post-render gates остаются прежними. FFmpeg не переустанавливается, если совместимый executable уже присутствует в hosted runner; при отсутствии workflow выполняет прежнюю установку через apt. Cache miss всегда возвращает полный прежний install path, поэтому кэш ускоряет подготовку runner, но не является источником видео, аудио или campaign state.

Edge TTS пишет каждую новую реплику сначала в уникальный process-scoped временный MP3 и публикует в общий deterministic cache только полностью записанный файл с валидной MP3-сигнатурой. Параллельные video builds не удаляют canonical cache path во время retry, поэтому одинаковые support phrases больше не могут удалить аудио друг у друга. Основной Lao voice остаётся `lo-LA-KeomanyNeural`; только после исчерпания его bounded retry применяется официальный deterministic fallback `lo-LA-ChanthavongNeural`. Аналогичный ранее принятый German fallback остаётся `de-DE-KatjaNeural` -> `de-DE-ConradNeural`. Fallback меняет только проблемную реплику и её voice-bound cache key; темп, pitch, текст, остальные голоса и audio QA не меняются.

Production chain после отдельного `confirm_openai_metadata=USE_OPENAI_METADATA` состоит только из OpenAI Responses API: `gpt-5.6-terra` и `gpt-5.6-luna`. Direct Gemini и VectorEngine намеренно отключены для campaign metadata; непустой `confirm_vectorengine_metadata` fail-closed останавливает run до provider call. Основная OpenAI-модель зафиксирована в workflow как `gpt-5.6-terra`; GitHub variable не может переопределить её на flagship-модель. Для кампании меньше `100` assignments batch начинает с Terra; для кампании от `100` assignments либо после успешного Terra batch дороже `6000` input+output tokens на assignment batch начинает с Luna. В обоих случаях вторая модель является единственным alternate: Terra -> Luna для обычного batch и Luna -> Terra для крупной кампании; GitHub workflow input help обязан показывать оба направления, а не устаревший фиксированный порядок. Обе модели используют Structured Outputs, `store=false`, explicit low reasoning/verbosity, до `5` задач и `max_output_tokens=12000`. `OPENAI_SERVICE_TIER` принимает только `auto`, `default` или `flex`; production default — `auto`. Чужой, отсутствующий или дублированный `requestId`, incomplete/refused response, invalid JSON и recoverable provider failure (`HTTP 429`, `HTTP 5xx`, timeout или fetch failure) не принимаются: тот же запрос не повторяется на той же модели, generator делает не более одного перехода на alternate, а после второй невалидной попытки останавливает route fail-closed без стороннего AI fallback.

Операционный ориентир расхода — около `2,000,000` OpenAI input+output tokens на стандартную восьмимаршрутную кампанию. Parent пропорционально распределяет единый campaign budget между route jobs по числу assignments; сумма всех route budgets всегда равна `2,000,000`, а не `500,000 * 8`. Перед каждым request generator резервирует консервативный верхний предел `UTF-8 bytes полного structured request + max_output_tokens`; если следующий request превысит route budget, OpenAI не вызывается и route fail-closed останавливается без Gemini/VectorEngine fallback. Exact actual input/output usage сохраняется в route checkpoint. Это приблизительный campaign guard, а не organization-wide daily hard cap: несколько отдельных campaign runs и другие приложения с тем же key учитываются независимо.

Если OpenAI и оба direct Google key не дали полный валидный ответ, только VectorEngine fallback делит этот логический batch на подбатчи максимум по `2` (`2+2+1` для пяти задач). Каждый подбатч отдельно обязан вернуть complete JSON с exact request-id set; затем результаты объединяются в исходном порядке и повторно валидируются целиком. Для `gemini-3.5-flash` каждый provider request передает `maxOutputTokens=60000` при модельном output limit `65536`; prompt ограничивает description 3-5 короткими предложениями / 900 Unicode characters и Polyglot playlist description 600 characters. Length gates count Unicode code points with `Array.from`; `ZH`, `JA` and `KO` require at least `150`, not the Latin-script minimum. Exact request-id set и language/SEO gates обязательны. Если metadata phase падает, TTS, render и YouTube upload jobs не стартуют.

OpenAI Batch API не используется в этом synchronous campaign workflow: он даёт 50% price reduction, но имеет completion window до 24 часов и требует upload JSONL -> create batch -> bounded completion readback -> output merge. Без отдельного двухфазного planner он может оставить уже claimed календарные слоты без готовых metadata. Flex можно включить через `OPENAI_SERVICE_TIER=flex`, но он предназначен для менее срочных задач и может быть медленнее/временно недоступен; при действующей бесплатной data-sharing квоте преимущество Flex не доказано, поэтому default остаётся `auto`.

Metadata generator пишет атомарный `index.json` checkpoint до provider call и после каждого полностью завершенного batch. Metadata artifact загружается с `if: always()` даже при последующем падении route. Автоматического retry нет. Только отдельно подтвержденный recovery dispatch может передать `metadata_resume_run_id=<prior-run-id>`: workflow скачивает exact route artifact, а generator повторно использует лишь batch, у которого совпадают campaign id, manifest hash, route, batch size, assignment count, destination, artifact SHA-256 и metadata ownership. Отсутствующий artifact означает обычную генерацию в рамках подтвержденного recovery; несовместимый, поврежденный или частичный checkpoint блокирует provider calls. Для отмененного или упавшего metadata-only run без render/TTS/YouTube write допускается один явно подтвержденный recovery той же immutable campaign без нового all-route audit: только с теми же ID/hash и compatible checkpoint, после исправления точной причины сбоя. Это не разрешение повторно запускать campaign без safe publish protocol.

## One finalizer

Campaign child workflows получают `campaign_id`, поэтому их standalone persist jobs автоматически отключены. Campaign-поля доступны только через внутренний `workflow_call` и не занимают ограниченный 25 inputs ручной формы. После всех workers один parent finalizer последовательно объединяет artifacts, сопоставляет publications с `campaignId + manifestHash`, обновляет registry/calendar/receipts и делает один exact state commit.

Если один support-канал имеет несколько Polyglot bundles, route metadata artifact хранит их раздельно: destination включает `set + support + bundle`. Reusable worker после копирования обязан видеть ровно один `youtube_metadata.json`; перезапись одного bundle метаданными другого является blocker, а не допустимым fallback.

Отключать `--strict` для campaign-owned worker запрещено. Исторический обход скрывал расхождение контракта: checker записывал `evidence.strict=false`, а uploader всё равно требовал `strict=true`, поэтому будущий campaign upload мог дойти до uploader только чтобы остановиться до `videos.insert`. Type-scoped strict control устраняет ложный cross-type drift внутри одной незавершённой кампании без ослабления duplicate, status, registry, unclassified-upload и shared-calendar gates.

Перед `playlists.insert` campaign uploader повторно перечисляет все owned playlists и ищет stable key marker или exact deterministic title. Найденный один playlist используется без создания; несколько совпадений блокируют write; только complete no-match разрешает один create. Новый playlist получает marker `LunaCards playlist key: <stable-key>` в description.

Инициализация resumable `videos.insert` выполняет ровно один POST. Инцидент MS→SV в parent `37126301046` показал, что первый init с HTTP409 уже создал запись `Dol8GLzDtt0`, а прежний автоматический повтор создал второй ID `QPfNgPnUTbY`. Поэтому любая ошибка init, network failure или отсутствие session URI останавливает assignment для exact live reconciliation, даже если media bytes ещё не отправлялись. `YOUTUBE_UPLOAD_INIT_ATTEMPTS` больше не управляет созданием новых сессий. Полученный upload URL используется для единственного media PUT; ответ с video ID и post-upload операции этим механизмом не повторяются. Это не влияет на голоса, качество рендера или отдельные безопасные GET/playlist readback retries.

Если historical playlist duplicates уже существуют, их не удаляют и не меняют в ходе publication recovery. Сначала фиксируют один durable `youtube_playlist_id` только при доказуемом live readback: тот же channel, complete playlist-items pagination и membership актуального published video для данной stable identity. В registry сохраняют ID, timestamp и evidence; после этого fresh control может использовать ID как authoritative. Совпадение только по title/description или наличие старого Deck #1 video недостаточно.

Если duplicate playlist блокирует только выбранный ordinary target, planner может явно передать `--exclude-ordinary-targets=<codes>` и выбрать следующий unclaimed ordinary tail. Исключение записывается в immutable manifest, действует для всех support channels этой волны и не удаляет, не объединяет и не переиспользует ambiguous playlist. Оно не ослабляет strict `ordinaryPerChannel` и не разрешает обходить blocker для уже выбранной пары.

`finalized` допустим только когда присутствуют все expected receipts, один YouTube ID не назначен двум assignments, `publishAt` совпадает с claimed slot, обязательная custom cover реально установлена, есть `youtubePlaylistId` и `playlistItemId`, resolved playlist ID совпадает с manifest и нет `postUploadError`. Любая неполнота или mismatch дает `reconciliation_required`; claims сохраняются, а автоматический повтор запрещен. Сначала нужен новый read-only live audit и exact reconciliation plan.

### Post-upload schedule reconciliation

Если причиной `reconciliation_required` для уже принятых upload receipts являются сдвинутые фактические `publishAt`, допустима отдельная локальная сверка через `npm run reconcile:youtube-campaign-schedule`. Она всегда начинается с dry-run и требует complete all-route control report с полной pagination/status readback вместе с publication snapshot из того же audit artifact. Допускаются только точные blockers `live_schedule_missing_calendar` для тех же campaign video IDs; каждый такой ID обязан быть private scheduled в snapshot, совпадать по полной assignment identity с durable receipt и не иметь конфликта в фактическом `channelKey + publishAt` slot. Для legacy Polyglot snapshot без `targetLangsHash` или `polyglotKey` полная identity доказывается теми же canonical `setId`, support language, `bundleKey`, `contentScope` и order-independent canonical target set; отсутствие хеша само по себе не ослабляет проверку. Сумма observed и missing receipts должна точно покрывать immutable manifest; каждая missing assignment остаётся без YouTube ID, с активной claim и не участвует в сверке расписания. Duplicate/unexpected publications, другие blockers, playlist/thumbnail/post-upload errors или public/unknown live state блокируют операцию.

`--apply --confirm=RECONCILE_YOUTUBE_CAMPAIGN_SCHEDULE` меняет только local durable state: calendar получает фактический live `publishAt`, campaign receipt получает `actualPublishAt` и evidence path. При `missingCount=0` top-level campaign становится `finalized`; при ненулевом хвосте остаётся `reconciliation_required`, все missing assignments и calendar claims сохраняются для отдельного exact recovery, а `completedCount` равен только числу наблюдённых receipts. Для durable evidence передают `--report-evidence=<GitHub run URL или tracked path>`: локальный путь `--report` служит только для чтения и не становится частью durable state. Immutable manifest, его SHA и исходные claimed slots не переписываются. Команда не вызывает provider, render, TTS, GitHub workflow или YouTube API и не переносит публикацию на YouTube.

## Zero-upload re-arm

Если finalizer доказал `completedCount=0`, `observedCount=0`, `artifactCount=0`, а два complete all-route control reports до и после failure имеют идентичный YouTube video-ID set, допускается отдельный zero-upload re-arm. Planner получает `--replacement-campaign-id=<old-id>` и виртуально исключает только эту `reconciliation_required` campaign из assignment/slot claims; исходные registry/calendar остаются неизменными до apply. Обычный новый manifest обязан содержать ровно тот же assignment-key set, новый campaign ID/hash и безопасные будущие слоты.

`npm run rearm:youtube-publication-campaign` по умолчанию является dry-run. Apply требует `--confirm=REARM_ZERO_UPLOAD_YOUTUBE_PUBLICATION_CAMPAIGN`; он fail-closed проверяет оба control reports, exact live-ID equality, zero campaign receipts/artifacts, exact assignment identity, old claim integrity, other-campaign conflicts, slot collisions, canonical identities и минимальный future buffer. GitHub recovery workflow перед планированием восстанавливает immutable Deck JSON из настроенного Drive source, с историческим Git blob только как fallback. Только после этого старые campaign/calendar rows становятся `superseded_zero_upload_recovery`, а новый immutable manifest и claims записываются вместе. Это локальная durable-state операция: provider calls и YouTube writes равны нулю, publication dispatch остаётся отдельным подтверждением.

Для объединения proven zero-upload campaign с более широким уже подтверждённым хвостом допускается только явный expansion mode: `--allow-expanded-zero-upload-recovery --confirm=EXPAND_ZERO_UPLOAD_YOUTUBE_PUBLICATION_CAMPAIGN`. Он не заменяет обычный re-arm: каждый старый assignment key обязан войти в новый manifest, новый manifest обязан добавить хотя бы один exact tail, и сохраняются те же checks live-ID equality, zero receipts, active-claim и slot conflicts. Старые rows получают `superseded_zero_upload_expansion`; новый claimed manifest содержит все прежние identities плюс только свободный свежий tail. Расширение не вызывает provider/YouTube calls и не разрешает dispatch без отдельного user-approved apply.

Если exact before/after control reports уже доказывают zero-upload и равенство live-ID set, replacement planner может читать только snapshot и playlist-discovery artifact из этого after report с ограниченным evidence window до `300` минут. Это расширенное окно разрешено исключительно для zero-upload recovery с `--replacement-campaign-id`: manifest обязан сохранить exact assignment set, а `rearm` повторно валидирует оба reports. Оно не является свежим общим разрешением на обычный publish plan и не отменяет строгий `30`-минутный pre-upload readback для реальной публикации.

## Unlaunched claimed-campaign rollover

Если immutable campaign была `claimed`, но parent workflow ни разу не dispatch-ился и её слоты успели устареть, запрещено запускать её с прошедшими датами или вручную менять статус/календарь. `npm run rollover:youtube-claimed-campaign` создаёт новый immutable manifest с тем же exact assignment-key set и безопасными будущими слотами. Старые campaign/calendar claims становятся `superseded_unlaunched_claim_rollover`; новая campaign получает собственные ID/hash и `rolloverOfCampaignId`.

Rollover является fail-closed локальной durable-state операцией. Он требует source status `claimed`, отсутствие campaign/assignment/calendar dispatch, finalizer, artifact и YouTube receipt evidence, exact integrity старого manifest и claims, отсутствие конфликтов с другими active campaigns, а также свежий complete control report с полной pagination/status readback, без recent unclassified uploads, selected blockers и live video IDs для переносимых assignments. Dry-run является default; apply требует `--confirm=ROLLOVER_UNLAUNCHED_CLAIMED_YOUTUBE_CAMPAIGN`. Provider calls и YouTube writes равны нулю. Commit/push нового manifest/registry/calendar и последующий publication dispatch остаются отдельными действиями.

## Integrated unlaunched-claim consolidation

Когда несколько активных `claimed` хвостов одной колоды нужно безопасно собрать в единую строгую волну, применяется `scripts/consolidate-youtube-unlaunched-claims.mjs`. Это не retry, не reconciliation accepted uploads и не изменение immutable source manifests: новый manifest получает собственные ID/hash и только заранее подготовленные назначения. Default — dry-run; локальный apply требует `--confirm=CONSOLIDATE_UNLAUNCHED_YOUTUBE_CLAIMS`.

Операция fail-closed требует complete/healthy all-route control report не старше заданного окна, полной pagination и `videos.list(status)` readback, `0` selected blockers/duplicates/calendar collisions/recent unclassified uploads, а также exact one-to-one source assignment ↔ active calendar reservation. Каждый переносимый source row обязан быть `claimed`, без YouTube ID/URL, upload receipt, artifact, playlist item или finalizer evidence; полный live assignment/product-slot check и проверка будущих slot collisions повторяются для нового manifest. Он обязан быть apply-ready и block-free. Обычная strict wave сохраняет точный размер support × (ordinary + Polyglot); документированный completion-tail manifest может иметь неравномерное число строк, но для каждого представленного support обязан оставаться в диапазоне `1..ordinaryPerChannel` / `1..polyglotPerChannel`, совпадать с объявленными support counts и включать все переносимые source keys без исключений. Для exact-key partial recovery допустимы несколько разных Polyglot products на одном support: manifest обязан иметь одинаковые отсортированные ключи в `inputs.assignmentKeys`, верхнеуровневом `assignmentKeys` и `assignments`; `polyglotPerChannel` фиксирует максимум, а `allowPartialPolyglotTail=true` сохраняет неравномерный хвост. Worker одного канала выполняет его Polyglot rows последовательно.

При apply source assignment и calendar reservation получают `superseded_integrated_plan`, ссылку на новый campaign ID и причину; top-level campaign становится `superseded_unlaunched_claim_consolidation` только если в ней не осталось иных active rows. Эти статусы освобождают лишь точные перенесённые assignment/slot/product claims, не меняют accepted receipts и сохраняют исторические manifests как evidence. Команда не вызывает provider, render, TTS, GitHub workflow или YouTube API; commit/merge и последующий parent apply остаются отдельными подтверждаемыми действиями.

Standalone ordinary/Polyglot workflows сохраняют собственный persist-job для одиночных legacy-запусков. Они не являются основным путем для смешанной 51-channel campaign. Parent campaign preflight выводит отдельные worker counts; если ordinary или Polyglot matrix пуста, соответствующий job пропускается до GitHub matrix evaluation. Это сохраняет valid ordinary-only и Polyglot-only campaigns без ложного workflow failure.

## Partial recovery after accepted uploads

### AI33 interrupted-render recovery

Временный `429`/`5xx`/network error при опросе статуса AI33 не является доказательством потери задачи. Для HY renderer делает bounded retry status-readback (по умолчанию шесть попыток с exponential backoff) и сохраняет до первого poll non-secret JSONL ledger `outputs/video-generator/cache/*/ai33-task-ledger.jsonl`: exact task ID, hash-addressed cache filename, voice ID и хеш текста. В ledger не записываются исходный текст, ключи или временный `audio_url`. При перезапуске exact cache file сначала возобновляет этот task ID, а не создаёт новый TTS task; server-side failed/cancelled task и исчерпанный polling остаются fail-closed.

Campaign apply может принять `video_cache_resume_run_id` только вместе с `video_cache_resume_support`. Перед копированием из failed child artifact workflow сравнивает `setId`, support и shard targets старого `youtube-generation-targets-github.json`: текущий worker обязан быть тем же exact set/support и содержать только targets, уже входившие в source worker. Это безопасно для hash-addressed audio cache: несовпадающий текст или voice ID всё равно даёт cache miss. MP4, metadata, calendar, receipts и YouTube state из source artifact не переиспользуются. Отдельный publication control/preflight и явное apply-подтверждение остаются обязательными.

Для `playlists.insert` и `playlistItems.insert` campaign apply не отключает API retry. Особенно для `playlistItems.insert` каждый transient failure сначала получает fresh paginated readback exact `playlistId + videoId`: уже вставленный item принимается как idempotent success, а подтверждённо отсутствующий item повторяется bounded backoff. Только после исчерпания retry запись становится `needsPlaylistInsert`; это исключает повторную загрузку видео при временном ответе YouTube `409 SERVICE_UNAVAILABLE` / `ABORTED`.

Read-only YouTube preflight выполняет до трёх попыток GET с bounded exponential backoff только для сетевого сбоя до ответа и HTTP `408/409/425/429/5xx`. HTTP `4xx`, не входящие в этот список, duplicate/calendar/product blockers и исчерпавшийся retry window остаются fail-closed. Такой retry не повторяет `videos.insert`, не ослабляет live/durable gates и предотвращает потерю целого support-batch из-за одиночного runner `fetch failed`.

An active `short_unverified` Polyglot is operationally covered by the fallback and is removed from actionable `full` tails. The control keeps a separate `fallbackCoveredPolyglotTails` record and advisory so the future full upgrade remains visible without suggesting a duplicate upload. The same product slot still fails closed if a campaign actually proposes the full assignment while the short remains active, and simultaneous active short/full publications remain duplicate cross-scope blockers. Upgrading therefore still requires an exact replacement/upgrade decision; unrelated ordinary or next-bundle campaign work is not blocked merely because the future full upgrade is not yet possible.

Если finalizer уже зафиксировал часть YouTube IDs, zero-upload re-arm запрещён. Точный partial recovery использует `npm run recover-partial:youtube-publication-campaign`: только выбранные отсутствующие assignments без YouTube ID получают статус `superseded_partial_recovery`, их старые календарные claims освобождаются, а остальные completed/missing строки исходной campaign не меняются. Строка `upload_accepted_reconciliation_required` с YouTube ID также считается принятой и никогда не попадает в missing/reupload scope, если fresh complete live control подтверждает тот же ID, durable registry и live readback; её post-upload thumbnail/playlist repair выполняется отдельно. Число таких строк обязано точно совпадать с `observedCount - completedCount`. Сырой `receiptErrorCount` может быть больше числа строк, потому что одна post-upload проблема получает несколько кодов (например, `required_custom_thumbnail_not_set` и `post_upload_error`); он обязан быть не меньше числа repair-строк, а при отсутствии repair-строк равен нулю. Новый immutable manifest строится только из свежих здоровых route-control reports и повторно назначает следующие свободные shared-calendar slots. Advisory `polyglot_full_tail_deferred_by_active_short_unverified` блокирует recovery только при точном совпадении выбранного `support + bundle + expected full scope`; advisory другого bundle/scope на том же support не относится к selected assignment и не блокирует ordinary или другую Polyglot-строку. Все остальные advisories выбранного support остаются fail-closed. Если исходная campaign была создана до пересмотра active route assignment, explicit recovery заново разрешает для каждого support текущие canonical `routeKey` и GitHub environment, сохраняет source route в evidence и никогда не использует устаревший OAuth bundle; это не является automatic quota failover. Polyglot сохраняет исходный scope, если это `short_unverified` либо если `full` имеет `longVideoUploadAllowed=true`; иначе selected unaccepted `full` автоматически становится measured `short_unverified` и записывает fallback reason до claim. Явный `--polyglot-scope-downgrades-file` по-прежнему допускает только `full -> short_unverified` для выбранного исходного `claimed` full assignment без YouTube ID/URL и после fresh control без live video в том же product slot. Это обычный видеоурок `<=895s`, а не вертикальный YouTube Short; он не закрывает будущий full tail. Blocked `videoProductionReadiness` никогда не получает recovery claim и остаётся отдельным tail до восстановления provider readiness. Для ordinary partial recovery число строк может различаться между support-языками: новые manifest обязаны зафиксировать `allowPartialOrdinaryTail=true`, а dispatch preflight принимает от `1` до максимума `ordinaryPerChannel` для каждого выбранного support. Ранее созданные immutable manifest с `partialRecoveryOfCampaignId` получают ту же обработку для обратной совместимости. Для Polyglot применяются те же partial-правила только после exact-key проверки всех трёх durable списков; это сохраняет старые immutable manifest без изменения их hash и блокирует любой key drift. После exact commit/merge запускается одна новая campaign; direct child dispatch и полный повтор исходной campaign запрещены.

Для смешанного хвоста exact selection задаётся через `--assignment-keys-file`: каждый ключ должен существовать в исходной campaign, оставаться без принятого YouTube ID/receipt/upload artifact и пройти текущую live collision-проверку по полной assignment identity. Ordinary и Polyglot разрешены в одном recovery manifest, но preflight проверяет их матрицы отдельно через `ordinarySupportCount` и `polyglotSupportCount`; общий `supportCount` сохраняется только как legacy fallback. Polyglot сохраняет исходный bundle; full сохраняет scope только при подтверждённом long-video capability, иначе recovery до claim создаёт short fallback. Ordinary сохраняет точный target-язык. Параметр `--generated-at` фиксирует время построения, поэтому dry-run и apply при неизменных inputs дают один campaign ID/hash. Уже принятые assignments, несопоставимые live uploads и посторонние claims остаются fail-closed blockers.

Если после исходного claim изменился Git-tracked offline deck JSON, partial recovery не наследует старый SHA молча. Для проверенной правки того же `data/decks/<setId>.json` оператор должен явно передать новый точный SHA-256 через `--expected-offline-deck-sha256` (в GitHub workflow — `expected_offline_deck_sha256`). Planner сверяет новый файл, canonical path, source mode `git_offline_json`, `setId` и покрытие всех выбранных missing assignments, записывает старый и новый SHA в evidence и связывает новый manifest с новым fingerprint. Без opt-in, при неверном SHA или неподходящем source mode claim останавливается. Это не меняет исходный immutable manifest, не переигрывает уже принятые YouTube IDs и не заменяет свежий live control; публикация остаётся отдельным parent apply после проверки и merge claim.

Если finalizer записал YouTube IDs, но не смог отправить durable registry из-за сбоя push, применяйте `node scripts/reconcile-youtube-publication-campaign-receipts.mjs` сначала без `--apply`, а затем с ним только после сверки вывода. Скрипт требует complete control report с полной pagination/status readback и finalizer artifact той же campaign/hash; он сопоставляет только live rows по полной assignment identity, проверяет точные `observedCount`/`missingCount` и не трогает assignments без подтверждённого ID. `--apply` меняет только campaign registry, publish calendar и ordinary/Polyglot registries, добавляя evidence parent run и оставляя campaign в `reconciliation_required`; provider, render, TTS и YouTube API не вызываются. Оставшиеся missing rows получают отдельную fresh partial-recovery campaign, а исходный parent не повторяется.

Если worker потерял ответ после успешного `videos.insert`, fresh complete control может показать ровно один дополнительный live ID сверх finalizer `observedCount` и точное непустое подмножество blockers `live_schedule_missing_calendar` / `live_video_missing_durable_registry`. Это покрывает как полную потерю обоих receipts, так и промежуточное состояние, когда registry уже записан, а calendar ещё не связан с YouTube ID (или наоборот). Такой ID нельзя reupload. Тот же reconciler принимает его только с явными `--lost-receipt-assignment-key`, `--lost-receipt-video-id` и apply-confirmation `RECONCILE_LOST_YOUTUBE_UPLOAD_RECEIPT`; blocker-set обязан точно совпадать с фактическим наличием registry/calendar receipt, а любые другие blockers, несколько matches или identity/count drift останавливают операцию. Если registry и calendar уже были отдельно reconciled из полного live readback, допускается также чистый control без blockers — но только когда оба содержат ровно один совпадающий assignment и тот же YouTube ID. Восстановленная строка получает `upload_accepted_reconciliation_required`, `needsPlaylistInsert=true` и, для custom-cover assignment, `needsThumbnailPermission=true`; она считается observed, но не completed, и остаётся в отдельной playlist/thumbnail repair lane. Только оставшиеся claimed/no-ID строки входят в partial recovery.

При повторной сборке German ordinary-видео локальный `edge-tts` сначала использует утверждённый `de-DE-KatjaNeural`; если сервис возвращает пустой audio-файл после bounded retries, применяется только детерминированный fallback `de-DE-ConradNeural` с отдельным hash-кэшем. Это предотвращает повторение сбоя рендера и не меняет assignment, metadata или расписание.

После Deck #4 incident со стабильными пустыми файлами `sk-SK-ViktoriaNeural` словацкий support снова использует единственный tracked voice `sk-SK-LukasNeural`. Смена voice ID меняет hash-кэш, поэтому несовместимое audio не переиспользуется и разные голоса не смешиваются внутри одного ролика. Campaign metadata до worker dispatch также подменяет AI-title точным локализованным template-title, если AI-title короче SEO-минимума (`25` Unicode символов, либо `15` для `ZH`/`JA`/`KO`), длиннее YouTube maximum либо для ordinary-видео не содержит точные локализованные target/deck anchors. Причины fallback сохраняются в metadata evidence; поэтому неверный Korean TR-title из Deck #4 incident больше не доходит до позднего SEO gate после TTS/render подготовки.

Для `short_unverified` Polyglot measured-selection evidence создаётся renderer-ом рядом с фактическим видео, а bundle metadata может находиться в отдельном каталоге. Duration checker сначала ищет `polyglot-duration-selection.json` рядом с metadata, затем в каталоге `metadata.videoPath`; это сохраняет обязательный measured-selection gate и не превращает рассчитанный безопасный short в ложный blocker.

При live upload загрузчик использует `metadata.videoPath` (а также совместимые `videoFile`/`renderedVideoPath`) как источник фактического media-файла, если bundle metadata находится отдельно от каталога рендера. Только при отсутствии доступного явного пути применяется legacy-поиск media рядом с metadata.

Текущий tail selector может не вернуть exact source key, пока этот же key ещё удерживается исходной `reconciliation_required` campaign. Такое отсутствие в `tails` не является blocker для partial recovery: immutable source identity и complete fresh live collision check остаются обязательными, а повторный selector не вправе заменить source assignment на следующий bundle/target.

Явно подтверждённая замена пустого `short_unverified` claim на full оформляется только через exact partial recovery с `--polyglot-scope-upgrades-file`: ключом служит исходный `assignmentKey`, значением — только `full`. Recovery принимает исключительно выбранный short без YouTube ID/receipt/artifact, требует свежий control report без live-видео в том же Polyglot product slot и `longVideoUploadAllowed=true`; создаётся новый full claim. Источник может быть `reconciliation_required` либо строго unlaunched `claimed` без dispatch/finalizer evidence и без принятого source assignment. Нельзя менять scope у full, у невыбранной строки или у уже принятой публикации; автоматического upgrade не существует.

Claim selection обязан читать статус каждой подробной campaign assignment. Строка `superseded_partial_recovery` больше не принадлежит исходной campaign и не может повторно блокироваться её stale top-level `assignmentKeys` или `slotKeys`; claim переносится на exact recovery campaign. Верхнеуровневые массивы остаются fail-closed fallback только для legacy campaign без соответствующей подробной строки. Все остальные статусы активной campaign продолжают блокировать assignment, календарный slot и Polyglot product slot до live reconciliation/finalization.

Для обычной campaign с `allowPartialOrdinaryTail=true` общий `supportCount` описывает audited/selected support scope, а worker matrix содержит только supports с фактическими ordinary assignments. Если immutable manifest не содержит отдельный `ordinarySupportCount`, dispatch preflight выводит его из canonical ordinary assignments и по-прежнему требует от `1` до `ordinaryPerChannel` строк на каждый такой support. Пустые workers для supports без ordinary-хвоста не создаются; в строгом режиме без partial flag matrix обязана совпадать с общим support count.

Параметр `polyglotPerChannel=N` является строгим равномерным контрактом: выбран каждый support и каждый из них обязан дать ровно `N` доступных Polyglot tails. Он не означает «до N» и не подходит для позднего неравномерного хвоста по всем `51` каналам. Такой хвост разбивается на отдельные no-spend планы по supports с одинаковым доступным количеством либо на exact-key recovery, когда assignment уже принадлежит незавершённой campaign. Нельзя ослаблять строгий счётчик только ради получения большого mixed batch.

Если scheduled recovery блокируется существующим `unlisted` playlist, `.github/workflows/youtube-video-visibility.yml` запускается с `playlist_only=true`, пустым `video_id` и exact `playlist_id`. Этот режим проверяет OAuth channel ownership, меняет и читает обратно только playlist; использовать произвольное существующее video ID как технический носитель запрещено. Операция идемпотентна: уже совпадающая visibility не вызывает повторный PUT, а после изменения workflow делает bounded delayed readback, потому что немедленный `playlists.list` может кратковременно вернуть предыдущее состояние.

## Current implementation state

2026-08-03 DA Deck #4 recovery: the original one-row campaign `yt-home_kitchen_small_tools_supplies_a2-2026-08-03-6889d95fa7ca` stopped before metadata/render/TTS/upload because owned-playlist pagination on unrelated ordinary playlist `PLBJP8efJ2p_w` returned an unbounded continuation anomaly. Fresh exact live control [`30783375356`](https://github.com/webpot-ru/luna/actions/runs/30783375356) for `youtube-6`/DA completed healthy with `9` scheduled videos, complete pagination/status readback and `0` selected blockers or duplicates; it intentionally did not read playlists. The first claimed recovery `yt-home_kitchen_small_tools_supplies_a2-2026-08-03-a01d5735683b` / manifest `e661249b88694bfca9841a25d6e0b1b3383085f92ce7fea7d8e76d4415a73f3d` was applied once in parent [`30783768535`](https://github.com/webpot-ru/luna/actions/runs/30783768535), but its target-only child stopped before render/TTS/upload because it looked for the playlist on the short child candidate instead of the immutable manifest; finalizer evidence remains `0/1` and no YouTube write occurred. PR #184 fixed the lookup. A second fresh control [`30784455761`](https://github.com/webpot-ru/luna/actions/runs/30784455761) is healthy, and the first recovery was superseded locally, with zero provider and YouTube writes, by claimed recovery `yt-home_kitchen_small_tools_supplies_a2-2026-08-03-4cda118ebecd`, manifest `40fb92a765b97873786b19174bb39653b214cd08b07749344898453099ebb6f1`: exactly one `short_unverified` DA video, existing public playlist `PLXCx8ZEX83RQ`, `createAllowed=false`, no playlist creation and one upload estimate. Parent apply [`30784958048`](https://github.com/webpot-ru/luna/actions/runs/30784958048) completed successfully with `1/1` finalized, `0` missing, `0` duplicate IDs and `0` receipt errors; video `cIYzZbrHWuQ` ([watch link](https://www.youtube.com/watch?v=cIYzZbrHWuQ)) is scheduled private for `2026-08-04T21:30:00Z` in `PLXCx8ZEX83RQ` using the automatic first-frame thumbnail. The target-only mode is now validated for this exact recovery; normal full owned-playlist audit remains unchanged for all other campaigns.

На 2026-07-14 run `29317134907` финализирован как zero-upload failure из-за малого local output cap. Следующий run `29320229328` использовал исправленный cap, но также завершился zero-upload failure: 4/4 route metadata jobs упали на жестком `120000 ms` provider timeout и последующем VectorEngine timeout/invalid JSON; ordinary/Polyglot были пропущены. Finalizer commit `94cbf801` записал `reconciliation_required`, `0` completed/observed/artifacts/receipt errors и `306` missing. Локальное исправление timeout/key rotation/checkpoint recovery проверено тестами.

Atomic zero-upload re-arm затем заменил campaign `yt-home_kitchen_cooking_actions_a1_a2-2026-07-14-51321f6fa942` на `yt-home_kitchen_cooking_actions_a1_a2-2026-07-14-4e154baec3a1`, manifest `20aa4f6773995b9895deca8ff075e058b4836039e4bc3c9a6073c00e7759bd5e`. Доказательство: complete all-route reports `29310491576` и `29313476327`, одинаковые `1230` live video IDs, added/removed `0`, finalizer `completed=0`, `observed=0`, `artifacts=0`. Старые `306` claims стали `superseded_zero_upload_recovery`, новые `306` claims имеют `campaign_claimed`, assignment sets совпадают точно, active channel/time collisions равны `0`; schedule `2026-07-14T15:00:00Z..2026-07-17T18:30:00Z`. Операция не вызвала providers и не писала в YouTube. Publication dispatch не запускался и остаётся отдельным подтверждаемым действием после commit/merge durable state.

Recovery run `29323860280` для этого campaign был остановлен после route-1 metadata failure: batch `10` трижды не поместился в provider output (`MAX_TOKENS` на обоих direct keys, затем truncated VectorEngine JSON). Ordinary/Polyglot upload jobs были skipped; finalizer `cf820e84` зафиксировал `0/306` uploads. Production batch теперь равен `5`, а новый zero-upload re-arm campaign — `yt-home_kitchen_cooking_actions_a1_a2-2026-07-14-e5e3790343d8`, manifest `744e5c5aefb8586cc29df7edcb2202bfec8eac190d5641524ebfa6aa5e4e8619`, schedule `2026-07-14T15:30:00Z..2026-07-17T18:30:00Z`. Он сохраняет exact `306` assignments и не переиспользует checkpoint старого campaign ID/hash.

Provider repair после run `29325505411` merged в `main` через PR `#20`, merge `2ba9aad7`: direct batch остаётся `5`, metadata routes идут с `max-parallel: 1`, а VectorEngine fallback ограничен двумя задачами на provider call. Production-shaped canary `2026-07-14T11:05:57Z..11:10:03Z` вернул обе тестовые metadata-задачи одним complete JSON, exact request IDs и `providerCallCount=1`; GitHub publication dispatch, render, TTS и YouTube writes в PR не выполнялись. Это доказывает рабочий размер `2`, но также показывает high latency около четырех минут, поэтому VectorEngine остается последним fallback, а не primary backend.

Post-failure all-route audit `29330360665` после run `29325505411` завершился healthy: complete pagination/status/playlist evidence, `0` blockers/duplicates/calendar gaps и exact live-ID equality с audit `29313476327` (`1230 -> 1230`, added/removed `0`). Subsequent run `29338018443` stopped at claimed-state preflight, so metadata, render, TTS and every YouTube operation remained skipped; finalization did not run. Its durable campaign `yt-home_kitchen_cooking_actions_a1_a2-2026-07-14-43a79edc0a68` was then zero-upload re-armed from the exact post-failure snapshot/playlist-discovery artifacts into claimed campaign `yt-home_kitchen_cooking_actions_a1_a2-2026-07-14-653a61b587f9`, manifest `13f458579b940446f0d960c78b087ac81aafe5ea7f60629372d1a040928663f4`. The scope remains exact `306` (`255` ordinary + `51` Polyglot), route split `72/78/78/78`, `90` custom + `216` automatic covers; schedule `2026-07-14T19:30:00Z..2026-07-17T18:30:00Z`. `231` playlists resolve to existing IDs and `75` are verified absent/create-eligible. Re-arm made `0` provider calls and `0` YouTube writes; publication dispatch remains separate.

Актуальный durable finalizer supersedes последнее предложение выше: campaign `yt-home_kitchen_cooking_actions_a1_a2-2026-07-14-653a61b587f9` имеет `status=reconciliation_required`, `expected=306`, `completed=286`, `observed=296`, `missing=10`, `receiptErrorCount=14`. Все `255/255` ordinary assignments имеют YouTube ID; Polyglot имеет `41/51`. Без YouTube ID остались только Polyglot supports `BG, HR, HY, IS, IT, JA, KO, LV, RU, ZH`. Десять observed assignments помечены `upload_accepted_reconciliation_required`: восемь ordinary rows были live-readback reconciled на слот на сутки позже claim, а `TH/HOSCxDk8V_o` и `SW/Po5QuUbkOdc` имеют отдельные post-upload thumbnail/playlist repairs. Нельзя повторно запускать полный campaign или считать старый claimed manifest новым tail-plan; сначала нужен fresh audit и exact reconciliation/recovery для десяти missing Polyglot и двух repair rows.

На 2026-07-16 code fix для type-scoped strict worker evidence проверен локальными regression-тестами, но post-fix GitHub campaign не запускался. Отдельная single-type orchestration repair (`ordinary_worker_count=0` разрешает Polyglot-only worker) также присутствует в актуальном коде, но run `29464456886` был последним pre-fix zero-upload доказательством, а не post-fix canary.

2026-07-24 свежий four-route preflight `30091516755` для Deck #3 `home_kitchen_storage_cleaning_a2` прошёл healthy: complete pagination/status/playlist discovery, `0` blockers и `0` duplicate/calendar conflicts. Им зафиксирована claimed campaign `yt-home_kitchen_storage_cleaning_a2-2026-07-24-0db8d4ef5ca6`, manifest `fea91ac7d87266e51393753f0699fabb0e4f9a4ffce96fbd1327df366020f597`: `306` assignments (`255` ordinary + `51` full Polyglot), route split `72/78/78/78`, schedule `2026-07-25T10:30:00Z..2026-07-27T09:30:00Z`, `96` custom and `210` automatic thumbnails, `297` existing and maximum `9` create-eligible playlists. Claim and its `306` calendar reservations are local durable state only; provider calls и YouTube writes ещё не выполнялись. Parent apply остаётся отдельным следующим шагом после exact commit/push/merge.

2026-07-27 полный eight-route preflight [`30259396122`](https://github.com/webpot-ru/luna/actions/runs/30259396122) для Deck #3 `home_kitchen_storage_cleaning_a2` завершился healthy: `8/8` complete routes, `0` blockers, `0` duplicate groups и calendar collisions, complete `videos.list(status)`/pagination и complete playlist discovery для всех 51 physical support channels. Его immutable Deck #3 snapshot — `config/youtube-publication-snapshot-deck3-30259396122.json`; человекочитаемая карта — `docs/youtube-publication-map-deck3-30259396122.md`. На этом exact evidence зафиксированы четыре claimed manifest: partial recovery `yt-home_kitchen_storage_cleaning_a2-2026-07-27-ea039d42c9f0` для 9 вчерашних ordinary tails, ordinary `11×9` `yt-home_kitchen_storage_cleaning_a2-2026-07-27-5274436370ea`, ordinary `12×42` `yt-home_kitchen_storage_cleaning_a2-2026-07-27-6dcdb9d03fe8` и Polyglot `1×31` `yt-home_kitchen_storage_cleaning_a2-2026-07-27-1cbcda58a1fb`. Вместе это ровно `643` upload assignments: `612` ordinary (12 на каждый физический channel, включая 9 recovery rows) и `31` Polyglot (`11` full, `20` measured horizontal `short_unverified <=14:55`, не YouTube Shorts). Route totals `78/84/84/85/78/78/78/78` остаются не выше 100 на каждом `youtube-1`…`youtube-8` и не выше owner-approved общего лимита 800. Для ordinary исключены ambiguous target playlist identities `HY,KK,KM,KN,LO`; planner выбрал следующие безопасные tails, не переиспользуя ambiguous playlist. Все четыре кампании до parent apply остаются только claimed: providers, render/TTS и YouTube writes ещё не выполнялись.

2026-07-31 parent apply [`30458980057`](https://github.com/webpot-ru/luna/actions/runs/30458980057) для integrated Deck #3 campaign `yt-home_kitchen_storage_cleaning_a2-2026-07-29-ef1d969590ce` завершился `failure` после per-channel YouTube `uploadLimitExceeded`, но durable finalizer безопасно зафиксировал результат: `expected=612`, `completed=549`, `observed=549`, `missing=63`, `duplicateAssignments=0`, `duplicateVideoIds=0`, `unexpected=0`, `receiptErrors=0`. Повторять parent целиком запрещено. Fresh eight-route control [`30595299174`](https://github.com/webpot-ru/luna/actions/runs/30595299174) завершился complete/healthy без selected-scope blocker или live collision. Точный partial recovery `yt-home_kitchen_storage_cleaning_a2-2026-07-31-9b914ee3c5ec` / manifest `bd1cb356e6e5e8e4fb7571cf429e76acd1f219faebb161bd2c8d721317bcf980` supersedes только `12` missing ordinary и `51` missing Polyglot source assignments. Он сохраняет `16` full + `35` horizontal `short_unverified` Polyglot scopes, имеет route split `6/13/9/7/6/6/9/7`, `21` custom + `42` automatic thumbnails, 62 existing и максимум один create-eligible public playlist. Claim не вызывал provider, render, TTS или YouTube write; отдельный parent apply может публиковать только этот 63-row manifest.

2026-07-31 fresh eight-route control [`30602398627`](https://github.com/webpot-ru/luna/actions/runs/30602398627) completed with `0` blockers, duplicate groups and calendar collisions, plus complete selected-playlist discovery for 40 supports. Exact two-row recovery `yt-home_kitchen_storage_cleaning_a2-2026-07-31-66ac56b7e906` / manifest `1332da682f8616c3002b2de84efe7041ec573d3e1ef7b1aed3cf7a7015907a6d` supersedes only the unaccepted `HY/global_europe_core/short_unverified` and `SW/global_europe_core/full` rows of that 63-row source claim. It uses current route `youtube-8`, existing playlists, one custom plus one automatic thumbnail and slots `2026-08-02T13:30:00Z..14:30:00Z`; estimate is two video uploads and at most 150 general quota units. Its user-authorized parent [`30603074597`](https://github.com/webpot-ru/luna/actions/runs/30603074597) completed successfully: both rows are accepted, scheduled and durably finalized, so this exact recovery has no retry.

2026-07-31 fresh eight-route control [`30607664859`](https://github.com/webpot-ru/luna/actions/runs/30607664859) is the complete, healthy immutable evidence for the next ordinary-only Deck #3 tail: `0` selected blockers, duplicate groups or calendar collisions, complete pagination/status and full selected-playlist discovery. Claimed campaign `yt-home_kitchen_storage_cleaning_a2-2026-07-31-7d98bcd2c3c3` / manifest `e27c7a57c34682a1a631794e3a40e3e2e9c734b7c2f7394d8d630f530230b63a` has exactly `183` ordinary assignments on `33` channels from the 40-support audited scope. It explicitly uses `allowPartialOrdinaryTail=true`: ten is a maximum per channel, and no worker is emitted for the seven audited supports with no ordinary tail. Route counts are `youtube-1=44`, `youtube-2=8`, `youtube-3=8`, `youtube-4=22`, `youtube-5=48`, `youtube-6=11`, `youtube-7=20`, `youtube-8=22`; schedule `2026-07-31T19:30:00Z..2026-08-04T12:30:00Z`; `71` custom covers, `112` automatic thumbnails, `180` existing playlists and at most `3` creates. Claiming made zero provider/render/TTS/YouTube writes; one explicitly authorized parent apply is permitted.


## November2 approved one-time Deck14 batch324

Owner chose2November2026 18:00Asia/Bangkok=11:00UTC. Exact324 ordinary=36canonical channels x9 includingSR9, zeroPolyglots. After success290 ordinary remain;614 is not one authorized batch. Fresh all4route control, complete owned public playlists, accepted-ID exclusion, immutable exact claim and standard strict parent preflight required beforeONEparent. Existing videos, Deck15 and old workflows unchanged.

Newstarter youtube-once-20261102.yml primarycron0 11 2 11*, deliverybackups17,37,57 11-16 2 11*. Harddate/year/window11:00..17:00UTC. Anyearliercoordinator(failed/cancelled/missingreceipt too)blocks every later tick. No automatic retries/workflow_run/Codexproductiontimer. Manualdefaultpreview. Write receipt beforeONEfastlanePOST, matchchildexacthead; ambiguitySTOP. Count/scopechangeSTOP. Futurecalendarpublication slots unchanged;18:00isproductionstart,notpublishAt.

GitHubcron delivery can delay or be absent; preview does not prove futurecron delivery. Missingstart requiresreportandrenewedmanualauthority; noautomaticreplay. FreshcapabilitychecksretainfullonlylongVideoUploadAllowedtrue/otherwise measuredshort<=895s policy, although this exactbatchhaszeroPolyglots.


2026-11-02 exact324 subset fast-lane fix: original4route audit and36support playlist discovery were complete/healthy with0blockers; exact324 planner applyReadytrue. Wrapper incorrectly required51playlist supports, failing36!=51 beforeclaim/provider/upload. Verification now checks actual unique canonical channel rows, selected-support inclusion, summary/count consistency, completeness and exact channel owner/route; full51 discovery may cover a selected subset. Missing/wrong/duplicate/incomplete channel evidence remains fatal.

Existing-control reuse keeps original timestamps and180min freshness. A failed aggregate may be imported only after the original immutable exact requested regular plan independently passes all current evidence checks, its sole failed step is the no-spend plan/verification step, all4audits succeeded, claim+parentdispatch were skipped, all source artifacts are complete and data/core has not changed; no later or active parent is allowed. Recovery failed-aggregate reuse remains blocked. Regression tests cover36subset/51full, same-countwrong-support, owners/routes/completeness, and invalidfailedsource cases. No workflow, provider, voice, route, calendar or accepted-video mutation in this fix. One renewed owner-authorized324 attempt may use source41442537137 while fresh; no newaudit or timestamp refresh.


## November3 21:00 source-only recovery191

Owner renewed one recovery attempt for November3 2026 21:00Asia/Bangkok=14:00UTC. Source parent41630498764 finalized99/290accepted,191missing,0duplicate/receipt/unexpected errors. All six artifact config blobs matched durablemain5057a8da18c79a1a6f1c74c16efaebe6039d79d2; all29120prior unique assignment/videoID pairs preserved. Verified remaining191 ordinary=26supports7each+SR9. Failed upload samples on all4routes/SR show videos.insert init400uploadLimitExceeded; timing is not an unlock guarantee.

New youtube-once-20261103-2100.yml pins sourcecampaign yt-home_apartment_common_areas_a2-2026-11-03-445b9d5789c9 and hash5db84f510a650ee43f5441707dfc5c75bf6e2d58894122c8155619ea903871de plus191explicit missing assignment keys. No newwave/Polyglots/accepted99replay. All other existing IDs are excluded. ordinary1/poly0 inputs activate read-only playlist discovery only; standard partial-recovery manifest is authoritative. Fresh all4route control, complete public owned playlists for27selected supports, individual99acceptedlive matching, selectedkeysabsentlive, exact191claim and strictstandardparentpreflight required. Alloriginal voices/covers/routes/scopes retained. No timestamp reuse or fake refresh. Count/scope/blocker changes stop.

Cron0 14 3 11*; delivery-only backups17,37,57 14-16 3 11*. Hardyear/date/window14Z..17Z; manualdefaultpreview. Anyearliercoordinator includingfailure/cancellation/missingreceipt consumes attempt; later ticks no-op. Receipt saved beforeONEfastlanePOST. No workflow_run dependency, pollingloop, automaticretry, Codexproductiontimer or manual dispatchnow. Cron can be delayed or absent; preview is not deliveryproof. No further retry without renewed owner authority.21:00 is productionstart,notpublishAt; existingfuturecalendarpolicy unchanged.


2026-11-03 Deck14 AZ→TE exact lost-receipt restoration: failedsource290parent41630498764 had99observed/191missing. Complete fresh control41652480247 found exactlyone additional live scheduled upload pehY63Cev7A, assignment ordinary|home_apartment_common_areas_a2|AZ|TE, publishAt2026-11-09T13:30Z; both blockers were its missing durable registry/calendar receipt. Owner explicitly approved restoring existing receipt only and one recovery of remaining190. Standard reconcile-youtube-publication-campaign-receipts dryrun/apply RECONCILE_LOST_YOUTUBE_UPLOAD_RECEIPT passed100live matches/190missing/oneassignment+onecalendar+oneregistry update; no provider or YouTube API. Allothercampaigns/sourceassignments/calendarrows/ordinaryrows preserved and Polyglotregistry byte-identical.

Recovered AZTE counts as upload_accepted_reconciliation_required and is NEVEReligibleforreupload. Playlist-item insertion and custom-thumbnail outcome are conservatively unconfirmed; AZ uses automaticthumbnail, no claim of completed postupload repair. No new video insertion is permitted for pehY63Cev7A. Source summary becomes100observed/99completed/190missing withonepostuploadrepair row. Immutable source plan/hash untouched. Remaining190explicitkeys=AZ6+25supports7+SR9,0Polyglots; one newly authorized standardfastlane may run freshALL4route/publicplaylistcontrol thenexact190claim/oneparent, all100acceptedexcluded. Failed191wasbeforeclaim/dispatch and hasnoautomaticretryauthority.


2026-11-04 Deck15 course binding: control41834661350 stopped on all4routes before audit reports because home_outdoor_garden_a2 lacked a published course slug. Verified https://flashcardsluna.com/en/courses/outdoor-home-garden HTTP200 (Garden); added only this set mapping. Ordinary EN/ES-419 and SR Polyglot URL regressions pass. Owner approved this config/test/docs fix commit/push and a fresh read-only control/600plan (15supports15+1,36supports9+1 includingSR); claim/provider/upload/publication remain NOTauthorized. Existing publication/calendar/accepted video data untouched.

## Pinned render runners and exact metadata recovery

Ordinary and Polyglot publication workflows pin Ubuntu 24.04. The repository's
Playwright 1.60.0 cannot install Chromium on Ubuntu 26.04, which GitHub began
assigning through ubuntu-latest in November 2026.

An explicitly approved direct source-only recovery may set both
metadata_resume_run_id and metadata_resume_campaign_id. The source must be a proven ancestor through immutable partialRecoveryOfCampaignId
links. Every intermediate plan must preserve the entire assignment set, source
deck fingerprint and metadata identities. Cycles, missing links and scope drift
are rejected. The CLI entry point is covered by a child-process regression.
A direct recovery can select a missing-only subset if every selected key
has the same product, channel, route and content scope in the source and the
offline deck checksum matches. Fast Lane accepts the source run via
`recovery_metadata_run_id` with `REUSE_VERIFIED_YOUTUBE_METADATA`. The
parent skips metadata generation when rebinding from a source campaign.
Each route requires a complete source
checkpoint with valid ownership, destinations and file checksums.

scripts/rebind-youtube-campaign-metadata.mjs preserves generated text and
records source campaign/hash provenance. It updates only metadata ownership
and the recovery schedule, recalculates checksums and commits the index last.
Every source document is validated before any replacement. Missing, partial
or corrupt cross-campaign checkpoints fail before provider calls. The existing
same-campaign metadata_resume_run_id behavior remains available.


### Explicitly approved historical archive of superseded zero-acceptance sources

A separately owner-approved archive may preserve the two Deck16 failed sources
9952f425f192 and a23b44bb3a2c after exact600 recovery supersedes every remaining
claim. This is a narrow exception to automatic selection of finalized campaigns.
Both sources must have zero accepted/observed IDs, no active assignment/slot
indexes, and only superseded_partial_recovery rows. Statuses, failure summaries,
assignment rows and lineage links remain byte-equivalent after hydration.

Use the existing content-addressed campaignArchives format and immutable SHA-256
history file. Require an exact full-registry roundtrip, unchanged accepted rows
and a strict95MiB writer budget. This does not authorize arbitrary archival of
active or unresolved reconciliation claims.


### Signed APT mirror selection for render runners

Before FFmpeg or Playwright system packages, Ubuntu24.04 workers run
scripts/prepare-youtube-render-apt.mjs. It requests the current Ubuntu mirror
index, selects up to two reachable HTTPS mirrors and verifies every Noble pocket
(noble, updates, backports, security) with gpgv and the installed Ubuntu archive
keyring. If the index is unavailable it probes documented MIT, Princeton and
kernel.org mirrors. Unreachable or invalidly signed candidates are rejected.

Only the ephemeral runner Ubuntu source URIs and APT transport settings change.
Signed-By, suites and components are preserved. IPv4,15-second network timeouts
and one package-fetch retry bound Azure-mirror DNS stalls. No TLS/signature
bypass, added signing key, provider retry or video-upload retry is introduced.

The manual youtube-render-runner-preflight.yml runs the real package/browser
installation and a small FFmpeg/Chromium smoke check without OAuth, metadata
providers or YouTube writes. Use it to validate this infrastructure before
resuming a publication wave after a runner setup failure.


The owner's2026-11-11 authorization to finish the exact Deck16 batch also covers
archival of its cancelled pre-render source540ff6bb0fda after its600claims are
superseded to the next exact recovery. Require the same zero-accepted/observed
proof, empty active indexes, complete superseded rows and exact history
roundtrip. The older history files remain immutable and every accepted row
outside this batch is unchanged.

### Exact missing-only metadata checkpoint extraction

Recovery metadata reuse may select a nonempty unique subset of its immutable source assignment keys. The exact source ancestry, deck SHA, route/channel/content identity and no-accepted-ID gate remain mandatory. The complete original route checkpoint is authenticated (ownership, count, destinations, file checksums) before selecting entries. The resulting checkpoint contains only the selected missing assignments and updates assignmentCount; unrelated metadata and accepted videos are excluded. Deck16 parent43051686117 requires only12 missing ordinary rows, while its two accepted thumbnail403 rows use the separate exact thumbnail repair manifest.


2026-11-13 Deck16 next600 preparation: owner renewed execution after first600 completed. Standard history archive moved finalized12 recovery. A narrow terminal-history exception also snapshots unchanged source f66e9f537dbf:588 accepted IDs preserved, all12 unaccepted source rows already superseded into successful12/12 recovery, both thumbnail403 receipts resolved by exact successful repair runs43127465175/43127491677. Thus no unaccepted active source rows remain. Historical source status/finalizeSummary are preserved, not relabelled finalized. All239 logical campaigns roundtrip-identical, IDs/calendar unchanged; no YouTube/provider writes. This exact storage snapshot does not extend eligibility to other reconciliation campaigns.


2026-11-15 Bangkok: owner approved publishing the reviewed Deck16 next600 storage package and starting one next600 campaign. Standard archive moves finalized recovery9. An exact terminal-history exception snapshots unchanged source yt-core_numbers_counting_a1-2026-11-13-afeb2fc73e7d:591 accepted IDs preserved; all9 unaccepted rows already superseded into successful finalized9/9 recovery yt-core_numbers_counting_a1-2026-11-14-8f984115dc94. Historical source status/reconciliation_required and finalizeSummary remain unchanged; no fictional finalization. Immutable checksum history plus canonical index restores all241 logical campaigns/order exactly and preserves all1200 Deck16 accepted identities. Calendar unchanged. Index92.21MiB; projected next600 claim+finalization93.61MiB under the95MiB guard. This exact storage exception does not extend eligibility to other reconciliation campaigns. Only the new600=549ordinary+51Polyglot may enter the separately verified standard fast-lane; no accepted replay, provider/voice/workflow/dependency changes, new images or YouTube mutation is part of this storage commit.


2026-11-15 owner approved AZ/KK cover publication and installation on existing videos without reuploads. Package1824=1696ordinary+128Polyglot across16decks,342reused/1482rendered; allJPEG1280x720/<2MB/SHA256 verified and representative images reviewed. Only AZ/KK capabilities enabled on owner-confirmed Advanced features. Exact approved1640videoIDs (AZ816,KK824) pin existing videos and JPG checksums; no videos.insert/update/delete, metadata/TTS/render, image provider or playlist operations. Of these904legacy records have unknown thumbnail state, so this operation does not pretend they are proven missing. New youtube-thumbnail-exact-replace.yml is a separate explicit replacement lane with immutable ID-set digest, hard channel/count/asset-path/SHA guards, standard strict exact-ID/Git-tracked image planning, fresh per-video OAuth/owner GET before thumbnails.set and post-write GET. The old missing-only workflow and its gates are unchanged. Two single-channel runs share the existing serialized thumbnail concurrency group; each row is attempted once, with failure receipts and durable thumbnail-only state merge, no blanket retry. This is exact approved existing-ID replacement, not video recovery. Local HY renderer fix, all accepted IDs/schedules and other49channels are excluded.

2026-11-15 AZ/KK thumbnail installation readback: exact runs43721344816 (AZ) and43721372934 (KK) accepted99 and100 thumbnails before HTTP429 uploadRateLimitExceeded stopped each channel. All199 receipts prove authenticated ownership, exact existing video ID and approved image, API thumbnail response and post-write video readback. No videos were reuploaded. Remaining1441=AZ717+KK724. Reset time is not returned; no retry or new dispatch is scheduled. Persistence defect: the legacy missing-only merger skipped88 unknown-state records and retained stale first_frame_auto metadata on111 others. The separate exact replacement lane now reconciles successful per-ID receipts into current registries, accepting unknown/false/true previous states, forcing receipt-backed custom state and retaining unrelated rows, IDs, schedules and all non-thumbnail fields. Approved manifest/channel/path/size/hash checks and newer-operation guard fail closed; replay is idempotent. The old missing-only workflow/merger are unchanged. This correction reconciles199 existing receipts only, with zero YouTube/API/provider writes.


## Owner-approved AZ/KK old-cover chain — 2026-11-17

The owner explicitly authorized the remaining old-video cover cohort: first up to100AZ and100KK after2hours, then another pair of batches every2hours only if the preceding batch succeeded; stop the whole chain on any error. This is recurring publication work, not a recurring run-status monitor. The native Codex heartbeat in this chat owns scheduling; do not add a second GitHub cron, shell sleep, polling loop or duplicate timer. The earliest write time is2026-11-17T17:32:53Z (November18 00:32:53Asia/Bangkok); the native scheduler receipt is the authority for its actual next wake.

The immutable cohort is `config/youtube-thumbnail-repairs/az-kk-chain-20261117/cohort.json`:1061 existing IDs (AZ527,KK534),16 existing deck templates, approved tracked JPGs with SHA256/size/Git verification.579 already confirmed old covers are excluded. Never add future videos, other channels, new images, video uploads, schedule, playlist, metadata or provider writes. Each batch contains at most100 current proven-missing covers per support, with a smaller final batch allowed. First manifest `config/youtube-thumbnail-repairs/az-kk-chain-20261117/batch-001.json` is100AZ+100KK and passed strict200ready/0blocked.

Before every batch, fetch currentmain, ensure no overlapping unrelated publication/control/thumbnail lane, reconcile the preceding batch from exact per-ID success receipts and durablemain, and filter out all currently confirmed covers. Unknown is not missing:816 legacy rows lack an explicit boolean; they require positive source/live evidence before any missing-state reconciliation. Never set false merely because a flag or receipt is absent, and never force-reupload an unknown/custom thumbnail. One old AZ row also lacks a stored channel ID and needs ownership proof before selection. If a required identity/status cannot be safely established, record the blocker and halt the chain rather than overwrite or claim completion.

Use only one unchanged standard thumbnail-batch workflow per scheduled batch, support=AZ,KK, youtube-api-youtube-4, exact_missing_only=true and force_reupload=false. The shared route permits the combined support list. The single apply loop stops all remaining rows on the first helper error, so one channel failure cannot leave a separately queued peer starting later. The existing45-minute apply timeout remains unchanged; timeout also halts the chain. Write one consumed intent before the single POST, bind the exact IDs/head/ref/manifest and both supports, and retain the one run ID. A failed/partial/ambiguous dispatch,429, other API/provider/validation/persistence error or mismatch halts future batches without retries. A still-running owned batch means no new batch; it is not success.

The heartbeat performs recurring batch actions and one bounded predecessor readback per wake; it does not create a separate watcher automation. Preserve runtime in `scratch/az-kk-cover-chain-20261117/chain-state.json` and per-batch evidence. Set next_due to the preceding batch start plus2hours; missed wakes never cause a catch-up burst. At error, persist stopped before pausing the native automation so a later wake cannot mutate. At verified completion(all1061cohort IDs true with receipts), persist completed and disable the heartbeat. Pausing/disabling this native heartbeat is authorized on failure or completion. Only explicit renewed owner instructions may resume a stopped chain.

Baseline first batch:200thumbnails.set/10000general units plus channel/video readbacks; total remaining maximum1061thumbnail writes/53050general units before reads, excluding already installed covers. Existing per-thumbnail helper makes one upload POST, no orchestration retry. No YouTube writes occur during setup. Rollback is to pause the heartbeat first; preserve installed covers and reconcile accepted receipts, never reupload or revert YouTube media.

### Approved Deck 16 history storage for the next 312 videos

The existing publication ledger has 99,549,966 bytes against the 99,614,720 byte safety limit. Ordinary archival leaves only 120,337 bytes available. The owner approved a narrow exception on 2026-11-18. It moves the unchanged payload of yt-core_numbers_counting_a1-2026-11-16-c1ec2e21d218 into immutable, SHA-256-addressed history. This source still records its original reconciliation_required result. Its 472 original receipts and the 32 exact successor receipts account for 504 unique videos in the durable registries. The standard archive also moves the finalized 19-video recovery.

The full ledger round trip preserves all 246 campaigns in their original order and all 2,295 accepted Deck 16 video IDs. Calendar reservations and video registries are untouched. The compact ledger is 98,296,494 bytes and the estimated upper size after claiming and recording the new campaign is 99,400,494 bytes. The existing serializer still enforces the actual limit at runtime. The exception applies to this recovered source alone.
