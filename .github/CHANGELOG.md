## v1.57.0 — Recovery Transaction Persistence & Crash Consistency

- Added an atomic, lock-guarded persistent store for OMEGA recovery transaction metadata.
- Added store schema validation, per-transaction journal verification, corruption quarantine, and stale temporary-file cleanup.
- Exposed safe read/save IPC methods through Electron's trusted preload bridge.
- Added focused persistence, tampering, quarantine and lock-contention regression checks.
- No restore, import, prune, deletion or rollback operation is executed by this milestone.

## v1.52.0 — Recovery Governance & Approval Controls

- Added a bounded recovery-plan lifecycle with proposed, approved, executed, blocked and cancelled states.
- Snapshot restore plans are blocked unless integrity is explicitly verified; execution metadata requires prior approval.
- Added bounded, sanitized local audit-ledger helpers and retention previews that protect current and bookmarked revisions.
- Added a recovery governance JSON export to the revision intelligence dashboard; it is preview-only and does not execute cleanup or restore operations.
- Added focused regression checks for approval gates, integrity blocks, audit validation and retention protection.

# v1.38.0 — Audio Preset Sync Intelligence

- Sync conflicts now include deterministic recommendations based on revision timestamps: keep the newer local revision, or request manual review when timestamps are equal.
- Conflict diagnostics identify changed preset fields (name, category, values, automation), explain why the local revision was retained, and show local/incoming revision timestamps.
- Sync preview surfaces conflict recommendations before the user applies a merge; the existing merge policy and local-retain safety behavior are unchanged.
- Sync history records conflict explanations, and exported recovery diagnostics include those summaries without exporting preset payloads.
- Added a dedicated regression check for conflict intelligence and policy preservation.

# v1.34.0 — Safe Audio Preset Sync Preview

- Added a non-mutating sync merge planner and a pre-apply preview for additions, updates, duplicates, and conflicts.
- Sync import now requires explicit confirmation before writing changes; cancelling leaves the local preset library unchanged.
- Preserved deterministic timestamp conflict resolution, same-profile protection, schema validation, 1 MB import limit, and 100-preset capacity.
- Added regression checks for preview wiring and non-mutating planning.

# v1.26.0 — Advanced Audio Effects Automation

- Added per-clip effects automation keyframes for Reverb, Delay time/feedback, and Compressor threshold/ratio.
- Added add-at-playhead, numeric keyframe editing, duplicate-time prevention, range clamping, sorting, and removal.
- Synchronized Web Audio preview automation for reverb wet level, delay time/feedback, and compressor threshold/ratio.
- Added final-export FFmpeg `asendcmd` automation for compressor threshold and ratio.
- Reverb and delay export remain based on their static clip settings because the current FFmpeg echo filter does not expose runtime commands for those parameters.
- Added regression coverage for normalization, interpolation, preview/UI wiring, export commands, and a synthetic FFmpeg render.

# v1.25.0 — Professional Audio Effects Rack

- Added per-clip Reverb wet, Delay time/feedback, and Compressor threshold/ratio controls.
- Added Web Audio preview routing for convolver reverb, feedback delay, and dynamics compression.
- Added FFmpeg final-export filters using `aecho` and `acompressor`.
- Effect settings persist through the existing audio timeline save/edit-history workflow.
- Added regression checks for parameter bounds, export filter construction, renderer UI/preview wiring, and a synthetic FFmpeg render.

# v1.24.0 — Professional EQ Automation Engine

- Added per-clip three-band EQ controls for bass (120 Hz), mid (1 kHz), and treble (8 kHz), each bounded to −12…+12 dB.
- Added clip-relative EQ keyframes that capture all three bands, with add-at-playhead, numeric editing, removal, sorting, and persistence through the existing edit history.
- Added synchronized Web Audio preview using low-shelf, peaking, and high-shelf biquad filters with linear gain ramps.
- Added final-export EQ using FFmpeg equalizer filters and scheduled `asendcmd` gain updates sampled along keyframe segments.
- Added normalization, interpolation, renderer integration, and synthetic FFmpeg runtime regression coverage.

# v1.23.0 — Professional Pan Automation Engine

- Added per-clip stereo pan control with a normalized left-to-right range of −1.0 to +1.0.
- Added up to 100 clip-relative pan automation keyframes with clamping, sorting and duplicate-time normalization.
- Added numeric pan keyframe add-at-playhead, edit and remove controls with existing project history and persistence.
- Synchronized Web Audio preview panning using StereoPannerNode and linear automation scheduling.
- Added final-export stereo pan automation using FFmpeg `aformat` and `aeval` expressions; static centered clips retain the previous filter path.
- Added regression coverage including a synthetic FFmpeg stereo render when FFmpeg is available.

# v1.22.0 — Professional Audio Automation Visual Editor

- Added an interactive SVG volume automation graph for each audio clip.
- Added draggable keyframe handles with clip-relative time and 0–2.5 gain mapping.
- The automation curve updates live while dragging; release commits the edit through the existing history and persistence workflow.
- Retained the precise numeric keyframe time/gain inputs and keyframe add/remove controls.
- Added accessible graph labels and pointer-cancel handling.
- Existing preview and final export automation scheduling remain unchanged.

# v1.21.0 — Audio Automation Final Export Engine

- Extended normalized audio timeline clips to retain bounded, sorted volume automation keyframes.
- Added FFmpeg volume-expression generation with piecewise-linear interpolation between the base clip gain and keyframes.
- Applied volume automation in the final export audio clip filter chain before fade processing and track mixing.
- Preserved existing mute/solo filtering, source trim, clip delay, loop behavior, fades, ducking and mastering stages.
- Added regression and FFmpeg runtime validation for normalized keyframes and generated export filters.

# v1.20.0 — Advanced Audio Mixing & Volume Automation

- Added per-clip volume automation keyframes with editable timeline-relative time and gain values.
- Added a one-click keyframe action that places a volume point at the current audio timeline playhead position.
- Added keyframe deletion and persistent edit-history integration.
- Added linear interpolation between the clip's base gain and automation points.
- Wired gain automation into the existing Web Audio preview scheduler, preserving clip timing, mute/solo, fades and source in-points.
- Existing project audio clip fields and final export behavior remain unchanged; automation is currently a real-time preview feature.

# v1.19.0 — Synchronized Audio & Video Preview

- Added an opt-in audio-sync toggle to the continuous video timeline preview.
- When enabled, existing Voice, Music, and SFX timeline clips are scheduled through the existing Web Audio preview engine from the video's current playhead position.
- Video play, pause, seek, and end events now start, reschedule, or stop preview audio to follow the video timeline.
- Added a Stop action that resets both video and synchronized audio preview positions.
- Audio sync is off by default; native video playback and standalone audio timeline preview remain available.
- This remains an editorial preview, not a replacement for the final FFmpeg export or a claim of sample-accurate hardware synchronization.

# v1.18.0 — Professional Timeline Playback Engine

- Added a dedicated timeline transport seek control synchronized with the continuous preview video.
- Added a scene-marker ruler with proportional playhead and playback progress.
- Added live timecode and active-scene status updates for play, pause, seek, and end events.
- Added a one-click Stop control that pauses playback and returns the playhead to the timeline start.
- Preserved the native video controls, scene jump buttons, existing scene previews, and final export pipeline.
- Preview remains a low-resolution, silent editorial review render; audio timeline playback remains a separate existing workflow.

# v1.17.0 — Continuous Multi-Scene Preview & Cross-Scene Scrubbing

- Added an on-demand low-resolution continuous preview renderer that combines all project scenes into one H.264 MP4.
- Scene sources honor source in-points and edited durations; scenes without B-roll use generated background footage.
- Applied each incoming scene transition using FFmpeg xfade; zero-duration cuts are joined without an artificial overlap.
- Added a bounded 90-second preview duration, bounded output size, silent 640-pixel preview encoding and temporary-file cleanup.
- Added secure IPC and preload bridge for continuous timeline preview generation.
- Added a full-timeline video player with native play/pause/seek controls and scene-jump buttons.
- Preserved individual scene previews and final-resolution production rendering.
- Added integration contract checks for transition graph, trim mapping, IPC, preload and UI wiring.

# v1.16.0 — Playable Scene Preview & Timeline Scrubbing

- Added an on-demand FFmpeg scene-preview renderer that creates low-resolution H.264 MP4 previews from the edited scene source range and duration.
- Scene preview rendering honors source in-points, including trim edits, and uses the current smart-crop settings.
- Added a bounded preview transfer size and temporary-file cleanup to limit memory and disk usage.
- Added a dedicated secure IPC handler and preload bridge for rendering an individual scene preview.
- Added per-scene Play controls and native HTML video controls for playback, pause and seek/scrub within the selected scene.
- Preserved the existing all-scene still-frame preview and production render pipeline.
- Added deterministic integration contract checks for renderer, IPC, preload and UI wiring.

# v1.15.0 — Per-Scene Transition Timing & Preview Refinement

- Added per-scene incoming transition duration controls, quantized by the renderer's 30 FPS timebase.
- Render planning now applies each scene's requested transition duration independently, bounded by half the shorter adjacent scene and a 2-second maximum.
- Preserved the existing global transition duration as the default/fallback for scenes without a per-scene override.
- Added UI wiring to collect and persist per-scene transition duration alongside each scene's transition type.
- Added deterministic regression coverage for transition timing bounds and render-plan integration.

# v0.98.0 — Intelligent Auto Editing & Smart Reframing

- Added normalized AI subject-box crop settings to scene render plans.
- Applied subject-aware crop offsets in FFmpeg exports and scene previews.
- Added automatic top/bottom title placement based on the analyzed subject position.
- Added explicit Apply AI crop & title suggestions action that persists per-scene settings.
- Added AI-selected scene cover generation using a source-video frame and editable title/subtitle text.
- Preserved the prior manual crop-free pipeline when smart crop is not enabled.
- Added smart crop normalization, FFmpeg render and preview integration tests.

# v0.97.0 — Advanced AI Vision & Intelligent Editing

- Added optional OpenAI vision review for sampled scene frames in AI Video Director projects.
- Added visible-subject descriptions, normalized subject-box suggestions, crop guidance, continuity notes and thumbnail candidate ranking.
- Added an explicit AI Vision workflow control, IPC bridge and structured per-scene review panel.
- Requires an OpenAI API key; selected scene frames are sent to OpenAI and may incur API charges. Review results before applying; no automatic crop/timeline edits are made.
- Added bounded frame extraction and response normalization with regression tests.

# v0.96.0 — Visual Intelligence & Creative QA

- Added local scene-frame sampling and deterministic visual quality scoring for brightness, contrast, saturation, near-black/highlight regions and edge detail.
- Added per-scene recommendations for missing footage, dense narration, short scenes, aspect-ratio framing and thumbnail candidate review.
- Added a visual analysis panel to the video production workflow; footage is analyzed locally with FFmpeg and is not uploaded.
- Explicitly labels the engine as heuristic and does not claim semantic AI, face recognition or object recognition.
- Added visual intelligence regression tests.

# v0.95.0 — Creative Asset Studio & Branded Templates\n\n- Added local image-logo picker and transparent PNG/WebP/JPEG logo overlay controls.\n- Added logo size and corner placement settings integrated into FFmpeg export.\n- Added custom TTF/OTF font picker and file validation.\n- Added Creator Bold, Minimal Clean and Studio Blue brand templates.\n- Added export-cover title/subtitle controls and branded thumbnail generation.\n- Extended brand asset and cover workflow regression tests.\n\n# v0.94.0 — Brand Identity, Lower Thirds & Smart Composition\n\n- Added a reusable brand kit with brand name, accent palette and configurable text watermark.\n- Added watermark placement and opacity controls.\n- Added per-scene lower-third titles/subtitles with top/bottom placement and accent color.\n- Added composition suggestions for headline placement, caption safe zones and motion recommendations based on scene text and aspect ratio.\n- Integrated branding overlays into the existing FFmpeg render graph while retaining captions, motion graphics, transitions, audio and export profiles.\n- Added brand-design normalization and integration tests.\n\n# v0.93.0 — Advanced Motion Graphics & Scene Animation\n\n- Added per-scene camera motion presets: slow zoom, pan directions and cinematic push.\n- Added animated title entrances: fade, slide-up, slide-left, pop and static.\n- Added white, gold and blue title accents with configurable title scale.\n- Added configurable intro and outro cards with title, subtitle and duration.\n- Integrated motion and overlay filters into the existing FFmpeg scene pipeline without replacing captions, transitions, audio ducking or export profiles.\n- Added motion graphics engine normalization and render-plan tests.\n\n# v0.92.0 — Professional Preview, Export Profiles & Render Optimization\n\n- Added local FFmpeg scene preview frames for all scenes before export.\n- Added 720p, 1080p and 4K output resolutions for portrait, landscape and square projects.\n- Added Standard, Social, High-quality and Compact export profiles.\n- Added FFmpeg progress reporting, a serialized render queue and user cancellation.\n- Added export thumbnail generation and preview display in the production panel.\n- Strengthened FFprobe validation for video/audio streams and selected output dimensions.\n- Added workflow tests for preview, render queue, cancellation, progress and thumbnail UI/IPC wiring.\n\n# v0.91.0 — Advanced Timeline Editor & Precision Caption Engine\n\n- Added editable per-scene titles, caption text and transition selection to the AI Director scene plan.\n- Added scene transition presets and configurable transition duration.\n- Added phrase, sentence and word-by-word caption cue modes with top, middle or bottom placement and caption style/size controls.\n- Added optional Whisper word timestamp alignment. This is opt-in and explicitly uploads the selected voiceover audio to OpenAI; an API key is required.\n- When Whisper timing is not selected or unavailable, captions use deterministic duration-weighted word timing estimates.\n- Added voice/music gain controls and optional sidechain music ducking beneath voiceover.\n- Persisted normalized edit settings with the local video project during render.\n- Added caption engine tests for cue timing, word alignment, ASS subtitle generation and input validation.\n\n# v0.90.0 — Professional Multi-Scene Video Assembly & Rendering\n\n- Added a dedicated FFmpeg project renderer for AI Director scene plans.\n- Assembles up to 16 scenes, automatically using downloaded scene-mapped B-roll or a clean generated background when footage is missing.\n- Normalizes aspect ratio, resolution, frame rate and pixel format; applies scene-to-scene fade transitions.\n- Burns scene titles and narration captions into the video.\n- Supports optional voiceover and background music with controlled mixing and limiting.\n- Adds balanced, high-quality and compact H.264 export profiles.\n- Verifies the output file and, when FFprobe is available, checks the video stream and export metadata.\n- Saves render metadata to the local project and exports MP4 files to the user's Videos/SYNC GROW AI/Projects folder.\n- Added deterministic tests for scene planning, timing, B-roll mapping, aspect ratios and filter-path handling.\n\n# v0.89.0 — Intelligent B-roll & Media Acquisition Engine\n\n- Added scene-specific Pexels video discovery using the AI Director's B-roll search brief.\n- Ranked candidate footage using query relevance, requested aspect ratio and clip duration.\n- Added preview cards with creator, duration, dimensions, match score and Pexels source attribution.\n- Added verified selection/download flow: the main process re-fetches provider results, validates the Pexels CDN host, enforces a 150 MB cap and validates MP4 content before saving.\n- Downloaded footage is stored under the local project asset directory, attached to its scene block and B-roll timeline track, and recorded with creator/source/license-review metadata.\n- Existing projects and other production workflows remain unchanged; B-roll acquisition requires a configured Pexels API key and network access.\n\n## 0.88.0 — OMEGA Autonomous AI Video Director
- Added an OpenAI-powered AI Director that transforms a topic/script and creative brief into a validated scene-by-scene direction plan.
- Added per-scene narration, visual concept, shot type, camera movement, searchable B-roll brief, on-screen text, motion graphic, transition, sound design and edit pace.
- Normalized scene timing to the requested project duration and connected the plan to the existing seven-track project timeline.
- Added local project persistence for director rationale, narrative arc, visual style, color direction, soundscape, factual checks and quality risks.
- Added an in-app Video Production Lab form to create and save AI Director plans using the existing OpenAI credential.
- B-roll entries are explicitly search briefs only; no footage is claimed as downloaded or licensed by this milestone.
- Preserved existing FFmpeg render, voice, Whisper transcription, publishing, agents and social integrations; no new runtime dependencies.

## 0.87.0 — OMEGA Video Project Blueprint & Timeline Foundation
- Added a local-first video project model with validated project identifiers, project metadata, scene blueprint, editable timeline track structure, markers and scene blocks.
- Added content-aware blueprint scaffolding from user-supplied topic/script, target platform, duration, language, audience, emotion and style; it creates an editable starting plan and does not claim autonomous AI direction.
- Added local asset references for video, audio and image inputs without copying, moving or modifying originals; duplicate references are prevented.
- Added isolated project persistence under the app's user data directory and validated IPC operations exposed through the existing preload bridge.
- Added deterministic unit checks; no new runtime dependencies and existing FFmpeg/Whisper/voice integrations were preserved.
- This milestone is a project/blueprint foundation, not a finished multi-track editor or completed autonomous production engine.

# Changelog


## 0.86.0 — OMEGA Recovery Intelligence Dashboard & Interactive Certification Center 2.0
- Integrated the v0.85 reliability engine into the desktop application through validated local-renderer IPC handlers.
- Added an interactive dashboard with backup inventory, SHA-256 integrity pass rate, drill success rate, oldest/newest backup age, metadata issue counts, and per-backup 0–100 scorecards.
- Added per-backup status, latest drill evidence, metadata warnings, and recent recovery drill history.
- Added a user-selected JSON export destination for a freshly recalculated recovery certification report.
- Kept certification generation read-only: analysis verifies existing backups and does not restore, modify, delete, or upload workspace data.
- Explicitly states that application-level certification is not a packaged Electron boot test and does not verify excluded media availability.
- Added UI/IPC wiring regression checks; no new runtime dependencies.

## 0.85.0 — OMEGA Recovery Certification & Backup Reliability Intelligence 2.0
- Added comparative reliability analysis across local workspace backups using the existing SHA-256/size verification contract.
- Added recovery-drill success history and latest-drill status per backup.
- Added backup-age metrics, oldest/newest age trends, and configurable freshness scoring.
- Added missing/invalid manifest metadata detection, including required workspace metadata and per-file SHA-256/size fields.
- Added transparent 0–100 evidence scorecards and explicit states: certified, stale, not_drill_tested, needs_review, and failed.
- Added JSON recovery certification report export with summary, trend metrics, per-backup evidence, and drill history.
- Scores are deterministic evidence indicators, not guarantees of full Electron boot or media recoverability; excluded media availability remains unverified.
- No new runtime dependencies.

## 0.84.0 — OMEGA Disaster Recovery Drill & Workspace Consistency Auditor 2.0
- Added an isolated recovery drill that copies a selected local workspace backup into a dedicated staging area, re-checks every manifest-listed file size and SHA-256 hash, and parses the staged workspace JSON without restoring it into the production data directory.
- Added structural checks for recognized workspace collections/settings, summary counts, and a warning that media files are excluded from backups and their referenced paths are not existence-checked.
- Added production workspace SHA-256 before/after guard around the drill, persisted drill reports/history, and a dashboard action with explicit confirmation.
- Added deterministic tests for passing drills, corrupted backup rejection, source preservation, and staging/source path separation.
- No new runtime dependencies. This is a backup readability/consistency drill, not a full Electron boot test or proof that excluded media can be recovered.

## 0.79.0 — OMEGA Unified Cloud Backup Control Center 2.0
- Added a unified Google Drive, Dropbox and OneDrive status panel with connection-aware target selection.
- Added sequential multi-provider replication of a selected, already-created local workspace backup using existing provider upload handlers (each handler re-verifies the local backup before upload).
- Added per-provider success/failure results and explicit partial-success handling; one provider failure does not hide other provider outcomes.
- Added cross-provider cloud inventory comparison by backup ID, including single-provider and multi-provider presence counts.
- Clarified that inventory comparison is metadata/ID based and does not prove byte-for-byte equality; disconnected providers are not queried.
- No new runtime dependencies. Live cloud account and packaged Windows Electron tests remain environment-dependent.


## 0.78.0 - OneDrive Live Backup Integration
- Added Microsoft OAuth 2.0 authorization-code flow with PKCE and localhost callback.
- Added encrypted refresh-token persistence via Electron safeStorage.
- Added OneDrive App Folder backup upload, inventory, content verification, download, and guarded workspace restore.
- Added OneDrive controls to the backup UI and provider status.
- Added deterministic manifest, filename-safety, and provider capability checks.

## v0.68.0 — OMEGA Asset Lifecycle & Storage Intelligence 2.0

- Added local asset lifecycle inspection with original-to-derivative lineage, export profile metadata, and searchable dashboard rows.
- Added detection of missing files, orphaned calendar links, and shared filesystem paths.
- Added cleanup review candidates only; no file deletion, movement, overwrite, or unlink action is automated.
- Added automated lifecycle inspection tests.
- Limitations: orphan status is based on local calendar draft references; external uses and backups are not inspected.

## v0.63.0 — OMEGA Intelligent Profile-Level Retry & Recovery 2.0

- Added targeted retry controls for individual failed export profiles; successful profiles from the original job remain untouched.
- Added retry-job lineage (`parentJobId`), per-profile attempt numbers, and attempt history.
- Added startup recovery that marks an interrupted active profile as retryable while preserving previously successful profile checkpoints.
- Added quarantine handling for non-empty output files that fail integrity inspection.
- Added retry admission checks against the original asset/job and failed-profile list; normal resource and Emergency Stop guards still apply.
- Removed the generic whole-batch retry action from the queue UI to favor safer profile-level recovery.
- Retry is a new child job; it does not mutate or erase the original job's history.
- No new runtime dependencies.

## v0.62.0 — OMEGA Production Reliability & Automatic Failure Diagnostics 2.0

- Added per-profile export checkpoints so completed and failed profile outcomes are persisted as the batch runs.
- Added output-file integrity checks (regular file, non-empty content, readable header, size and SHA-256) before an export is accepted and linked.
- Added failure classification for disk-space, timeout/interruption, missing toolchain, unsupported/corrupt media, and permission failures, with retry guidance.
- Added retryability metadata and failed-profile summaries to export queue records and the queue UI.
- Recovery preserves profile checkpoints; existing Retry still restarts the batch, so targeted single-profile retry is not yet exposed as an action.
- Added isolated reliability tests; no new runtime dependencies.


## v0.61.0 — OMEGA Intelligent Workload Scheduler & Adaptive Concurrency 2.0

- Added persistent resource guard policy for minimum free disk, maximum system memory percentage, and queued-job limits.
- New export admission checks block batch exports when measured resources exceed configured safety limits.
- Added workload status to media diagnostics and editable thresholds in the Production Asset Manager.
- Kept export concurrency at one active batch; parallel FFmpeg execution remains disabled pending platform-specific stress benchmarks.
- Added policy normalization, persistence, threshold and admission tests.

## v0.51.0 — OMEGA Strategy-to-Execution Planner 2.0

- Added a local planner that creates a 7-day, three-idea content draft from the latest human-accepted experiment learning for a selected platform.
- Added source learning and experiment provenance, draft limitations, and explicit approve/reject review.
- Approval changes only the plan state; it does not schedule or publish content.
- Added IPC, preload, Analytics UI, and isolated planner tests.

## v0.46.0 — OMEGA Evidence Graph & Knowledge Intelligence 2.0

- Added a read-only relationship graph projection for saved research sources, claim-ledger records, and content packages.
- Added relationship edges for claim-to-source evidence links and content-package-to-source research inputs; package-to-claim links are included when present.
- Added isolated-record, unlinked-source, disputed-claim, and human-marked verified-claim summaries.
- Added a Research Lab graph panel with refresh and relationship attention list.
- Graph links represent stored associations only; they do not establish truth, reliability, or independent verification.
- No new dependencies; existing workflows and approval gates remain unchanged.

# Changelog

## 0.37.0 — OMEGA Security, Permissions & Autonomous Operations 2.0
- Added manual, supervised and bounded autonomy modes; public actions remain explicitly approval-gated.
- Added persistent approval request/review records, policy rollback checkpoints and audit events.
- Added AI Agents governance controls and Emergency Stop-aware policy enforcement for Instagram public replies and Metricool scheduling.
- Preserved existing agent, workflow, memory, publishing and social connector modules.

## 0.36.0 — Community Management & Engagement Intelligence 2.0
- Added community priority triage, manual-review holds, editable persistent reply drafts, and reply audit events.
- Enhanced Community Inbox with queue metrics and moderation rationale.
- Existing Instagram comment fetch and explicit human-approved reply flow retained.

## 0.35.0 — OMEGA Multi-Platform Content Adaptation 2.0
- Added separate derivative variants for Instagram Reels, YouTube Shorts, TikTok and LinkedIn.
- Added platform-specific editorial guidance for hook, pacing, caption, format and review requirements.
- Adaptations are stored alongside the source package; original scripts and source content remain unchanged.
- Added secure IPC and preload API plus Content QA Studio controls.
- Adaptation does not publish, schedule, call platform APIs, or claim AI-native rewrites; all variants require human review.
- Added regression tests and preserved all previous automated checks.

## 0.34.0 — OMEGA Creative Simulation & Video Production 2.0
- Added a production-plan engine for saved content packages: timed scene timeline, shot list, hook variants with transparent heuristic scoring, edit guidance, platform framing notes and human QA checklist.
- Added a saved production-plan IPC workflow and additive Content QA Studio controls.
- Explicitly labels hook scoring as editorial heuristic, not retention measurement or viral prediction.
- Does not alter existing local FFmpeg rendering, source-media handling, publishing approval gates or prior content packages.

## 0.31.0 — OMEGA Command Center & Visual Experience
- Added a unified command-center page with navigation to existing OMEGA and operational modules.
- Added conservative local-record summaries for drafts, approvals, memories, growth runs, decisions, marketplace entries and workflows.
- Added responsive luminous orbital visual treatment with reduced-motion support.
- Status labels explicitly distinguish stored records and registered agents from live execution.
- Preserved existing engines, workflows, integrations and approval gates.

## v0.30.0 — OMEGA Self-Inspection & Engineering 2.0

- Added read-only source inventory and static IPC/preload/UI wiring audit.
- Added persistent audit history and review-only patch-plan generation.
- No automatic code edits, dependency installation, or runtime command execution.
- Existing engineering diagnostics and all previous features retained.

## 0.29.0 — OMEGA Tool Discovery & Marketplace Foundation
- Added a governed local catalog of built-in tool capabilities and metadata-only candidate submissions.
- Added manual review decisions, audit history, and reference-only workflow attachments.
- User-submitted tools remain non-executable; catalog approval does not grant code execution or external-action permissions.
- Added Tool Discovery & Marketplace UI and secure IPC/preload APIs.
- Preserved existing agents, workflows, memory, publishing, analytics and social connectors.

## 0.28.0 — OMEGA Autonomous Growth Loop 2.0 (Human-Supervised)

- Added a persistent, stage-based growth loop: Research → Strategy → Creation → QA → Human approval → Publishing hand-off → Analytics → Learning.
- Added evidence-note requirements for operational stages and explicit human approval gates before publishing hand-off.
- Publishing remains a hand-off only: this increment does not call publishing APIs, send replies, or perform external actions.
- Emergency Stop blocks growth-loop creation and stage advancement.
- Added audit events, bounded run history, IPC/preload methods, OMEGA Lab controls and automated lifecycle tests.
- Existing Central Brain, agents, workflows, Memory 2.0, Metricool, analytics and publishing engines remain additive/unchanged.

## 0.27.0 — OMEGA Retention Intelligence & Evidence-Based Outcome Comparison

- Added weighted average-watch analysis when video duration and view metrics are supplied.
- Added platform-specific historical content comparison with explicit minimum sample and evidence limitations.
- No viral probability or fabricated retention curve is produced. Existing analytics records remain compatible.

## 0.26.0 — OMEGA Memory 2.0 Governance & Contextual Retrieval
- Added backward-compatible v2 memory migration; legacy IDs, text, timestamps and records are preserved.
- Added lifecycle states (active, needs_review, archived, superseded), review timestamps/notes, scope and optional outcome labels.
- Added explicit keep / needs-review / archive decisions and supersede links; no automatic destructive cleanup.
- Added memory maintenance report for active, expired, review-due, archived and superseded counts.
- Agent context retrieval now includes the actual task query, so all 17 agents can retrieve relevant shared semantic learnings instead of searching only their own recent notes.
- Added preload and IPC methods plus Central Brain memory-health UI.
- Added migration, governance, supersede and contextual-retrieval tests. No new dependencies.
- Memory remains local; no embedding provider or external memory service is used.

# Changelog

## 0.25.0 — OMEGA Live Agent Debate & Consensus
- Added additive live Central Brain debate orchestration using the existing Analyst, Fact Checking and Audience specialist agents, followed by an Analyst synthesis pass.
- Added independent reviewer reports, consensus synthesis, minority opinion, evidence gaps and next-action recommendations.
- Added Emergency Stop checks between agent calls; debate is private reasoning only and never publishes or sends messages.
- Persists completed debates in OMEGA decisions and records bounded summaries in specialist memory.
- Retained the existing quick rule-based structured review as a separate option.
- Added deterministic orchestration tests.
- Live API execution requires a configured OpenAI API key and has not been exercised against a live account in this build environment.


- Added versioned, inspectable contracts for all 17 existing specialist agents: role, bounded capabilities, task/output schema metadata, timeout and retry policy.
- Added task validation for registered agents, input size and Emergency Stop before single-agent execution. Existing agent IDs and roles remain intact.
- Extended semantic memories with source, confidence, relevance, expiry and review timestamps while retaining compatibility with older memory records.
- Expired memories are excluded from semantic retrieval.
- Added `agents:contracts` IPC and preload access for future UI/diagnostic use.
- Added automated contract, task-validation and memory-governance checks.
- No new dependencies; existing Central Brain, workflows, Metricool and social integrations remain in place.
- Scope note: this increment does not yet provide universal action middleware for every connector, live model-to-model debate, or trained retention/outcome prediction.

# Changelog

## 0.7.0
- Added persistent independent memory for all seven specialist agents and shared Central Brain memory.
- Wired real agent task execution through the secure Electron preload bridge and OpenAI API.
- Added HyperFrames as an app-local dependency.
- Expanded the Windows media installer to prepare yt-dlp, attempt WhisperX, and install OpenMontage as a separate AGPL-3.0 checkout.
- Added explicit OpenMontage AGPL notice and agent memory contract.
- Added smoke tests for seven-agent memory read/write and IPC.

## 0.6.0
- Added branded Windows application icon, Remotion starter and media stack installer.


## 0.8.0
- Added Central Brain end-to-end topic-to-script-to-scene-plan-to-MP4 workflow.
- Added 1080x1920 text-led animated MP4 rendering using FFmpeg.
- Added optional user-provided voiceover and background music mixing.
- Generated videos are saved locally and drafts enter Pending Approval; no automatic publishing.
- Added Autopilot Studio interface with seven-stage pipeline visibility.
- Added bounded memory updates for all seven specialist agents after a successful production run.

- Upgraded the production pipeline to seven sequential specialist AI calls, each receiving its own persisted memory and shared public-discovery context.
- Added real stage progress events from the Electron main process to the Autopilot Studio UI.
- Added a render validation check and local Linux development fallback for FFmpeg/font testing.


## 0.9.0
- Added AI-generated voiceover using the OpenAI Speech API.
- Added automatic speech transcription and timestamped SRT subtitle generation, then FFmpeg subtitle burn-in.
- Added optional Pexels API integration to retrieve portrait stock B-roll per scene and preserve contributor credit notes.
- Enhanced video renderer with sequential scene footage, animated text reveals, accent bars, dim overlays and soundtrack mixing.
- Added local source-video analysis: FFmpeg extracts audio and three sampled frames; AI reviews transcript, visual content, pacing, hook, claims and editing improvements.
- Added Community Inbox for recent Instagram media/comments, AI sentiment/intent/risk review and suggested replies.
- Added explicit approval gate before public Instagram comment replies.

## 0.9.1 - Foundation Hardening
- Added trusted local-renderer checks to every Electron IPC handler while preserving existing bridge methods.
- Added bounded workspace validation, schema version metadata, fsync-backed atomic writes and three rotating workspace backups with recovery fallback.
- Added draft/settings payload validation and media extension/size validation (2 GB maximum).
- Restricted media reveal actions to files generated in the SYNC GROW AI output folder.
- Tightened local secret-file permissions while retaining Electron safeStorage encryption.
- Added automated foundation security regression checks.

## 0.10.0 — Central Brain graph orchestration
- Added validated dependency-graph workflow engine with cycle detection and registered-agent enforcement.
- Added persistent workflow checkpoints, bounded retries, failed-run resume, node outputs and task-memory ledger.
- Added Central Brain UI workflow runner for research → analysis → script.
- Added tests for DAG ordering, invalid dependencies, cycle rejection, retry and resume.
- Preserved existing seven-agent, media production, inbox and approval workflows; no new dependencies added.

## 0.11.0 — Phase 3: Advanced Memory & Intelligence
- Added local dependency-free semantic-style memory retrieval using normalized token relevance and recency scoring.
- Agent observations are indexed into a bounded persistent memory store and retrieved into specialist context.
- Added Central Brain memory search, memory summary and explicit user insight capture IPC.
- Added Semantic Memory Search UI; search and stored memories remain local and are not sent to an embedding provider.
- Preserved the existing seven-agent workflow and public-action approval gates.

## 0.12.0 — Competitor Intelligence & Trend Radar
- Added a local competitor watchlist for user-supplied public profile URLs.
- Added auditable public-content observation records with views, likes, comments, shares, format and source URL.
- Added topic-pattern aggregation and observed engagement-rate comparisons.
- Added secure IPC handlers, input validation and explicit UI disclosure: no scraping, credential collection or live-metric claims.
- Existing agents, workflows, media production and approval gates are preserved.


## 0.13.0 — Autonomous Content Strategy & Opportunity Engine

- Added a local strategy engine that combines competitor observations, workspace drafts and audience memory signals.
- Added relative opportunity scoring, originality guidance and a seven-day content calendar.
- Added Strategy Lab navigation, generation UI, saved strategy history and secure IPC bridge.
- Added regression coverage for scoring, persistence, calendar output and UI wiring.
- No new runtime dependencies; no platform scraping or automatic publishing.


## 0.14.0 — Advanced AI Content Creation & Quality Assurance

- Added Content QA Studio for complete short-form content packages.
- Added AI generation for hooks, variations, scripts, storyboard scenes, captions, hashtags, thumbnail creative briefs and fact-check notes.
- Added a deterministic local starter-template fallback when no OpenAI key is configured.
- Added heuristic editorial quality checks for missing hooks/captions/scenes and exaggerated promises.
- Added explicit factual-claim verification status and human-review disclaimer.
- Added local package history and an explicit action to send a package to the existing approval queue.
- No automatic public publishing and no new runtime dependencies.


## 0.15.0 — Advanced Video Production & Verified Export

- Added selectable 9:16, 16:9 and 1:1 export formats.
- Added standard and Full HD resolution options with balanced, high-quality and compact H.264 presets.
- Added post-render FFprobe verification for H.264 codec, expected dimensions and positive duration.
- Added representative JPEG thumbnail-frame extraction beside each successful export.
- Added pure media-profile validation and automated checks; retained the existing FFmpeg editor and Remotion developer template without installing new packages.
- Public publishing remains behind the existing explicit approval workflow.

## 0.16.0 — Phase 8: Publishing & Social Management
- Expanded the existing Metricool scheduling workflow to support selectable Instagram, Facebook, TikTok, YouTube and LinkedIn destinations, subject to the connected Metricool brand's plan, permissions and platform support.
- Added platform/media-format allowlist validation, HTTPS media URL validation, future-time validation and server-side draft-state checks.
- Added duplicate scheduling protection and persistent per-post scheduling metadata with provider response identifiers where returned.
- Approval confirmation remains mandatory before any content is sent to the external scheduling provider. No unattended public publishing was introduced.
- Added publishing engine automated validation tests.
- Direct native OAuth integrations, live publishing status synchronization, platform-specific analytics and automatic retry/reconciliation remain future work; this release uses Metricool as the authorized publishing partner.

## 0.17.0 — Phase 9: Performance Intelligence
- Added a validated local analytics record store for post/platform performance snapshots.
- Added aggregate reach, views, interactions and engagement-rate calculations.
- Added per-platform and top-content summaries with rule-based recommendations.
- Added Central Brain learning-log entries when performance metrics are recorded.
- Analytics source is explicitly labelled manual; no unsupported live Insights API is claimed.

## 0.18.0 — Self-Improvement & System Engineering Lab
- Added System Health Center with local runtime, workspace, backup, dependency-installation and safety diagnostics.
- Added a bounded local JSON micro-benchmark; results are explicitly not presented as hardware benchmarks.
- Added metadata-only npm dependency intelligence (current declared range, registry latest version, license and release age).
- Added upgrade proposal review controls. Approval authorizes planning only; it does not install dependencies or modify production code.
- Preserved existing Learning Lab repository discovery as discovery-only. No untrusted repository is cloned or executed.
- Added engineering engine tests and retained all existing application workflows.

## 0.19.0 — Phase 11 Multi-Agent Operations
- Expanded the specialist registry to 17 agents with explicit mandates.
- Added bounded parallel DAG execution (maximum six, default three concurrent nodes).
- Added local operations policy checks and Emergency Stop / Resume controls.
- Emergency Stop pauses at safe checkpoints; it cannot retract an external request already sent.
- Public publishing, public replies, permission changes, installs and production modifications remain approval-gated.


## 0.20.0 — Visual Workflow Builder
- Added a Workflow Builder workspace with reusable content, research and video workflow templates.
- Added editable DAG JSON, dependency graph preview, cycle/ID/dependency validation and saved workflow execution history.
- Reuses the existing checkpointed Central Brain workflow engine; no new dependencies.
- Execution remains private AI reasoning only; public publishing and replies remain approval-gated.
- Conditional routing and drag-and-drop canvas are not included in this release.

## 0.21.0 — Native Social Connector Foundation

- Added a provider registry for YouTube, TikTok, Instagram, Facebook Pages and LinkedIn.
- Added desktop OAuth authorization-code flows with state validation and PKCE for YouTube and TikTok.
- Added encrypted local token persistence through Electron safeStorage and disconnect controls.
- Added Settings UI for OAuth app credentials and connection status.
- Instagram, Facebook Pages and LinkedIn remain broker-required; no client secret is embedded in the desktop OAuth flow.
- This phase does not activate native publishing or analytics endpoints; existing Metricool and Meta inbox paths remain unchanged.

## 0.22.0 — Native Social Analytics Sync
- Added authorized read-only analytics synchronization for connected YouTube channels and TikTok recent video lists.
- Added token-expiry-aware refresh helper for supported OAuth providers and persisted last-sync metadata.
- Added Settings actions to sync account analytics; no native public publishing was enabled.
- Kept Instagram, Facebook Pages and LinkedIn behind a confidential OAuth broker requirement.


## 0.23.0 — OMEGA X Intelligence Foundation
- Added an additive OMEGA X intelligence store without replacing the existing Central Brain, 17-agent registry, workflow engine, Metricool path or social connectors.
- Added aggregate, non-sensitive Audience Digital Twin segment profiles and transparent keyword-overlap matching.
- Added editorial Attention Intelligence scoring, distinct creative concept simulations, and bounded evidence-labelled decision reviews.
- Added experiment planning and descriptive result capture, a capacity-aware 30-day growth plan, and local operating-cycle reports.
- Added an OMEGA X Lab page and backend/preload IPC contracts.
- All estimates and heuristic scores are labelled; no fabricated analytics, continuous monitoring or autonomous publishing is claimed.
- No new runtime dependencies installed.

## 0.29.0 — OMEGA Tool Discovery & Marketplace Foundation
- Added a governed local catalog of built-in tool capabilities and metadata-only candidate submissions.
- Added manual review decisions, audit history, and reference-only workflow attachments.
- User-submitted tools remain non-executable; catalog approval does not grant code execution or external-action permissions.
- Added Tool Discovery & Marketplace UI and secure IPC/preload APIs.
- Preserved existing agents, workflows, memory, publishing, analytics and social connectors.

## v0.33.0 — Competitor Intelligence & Viral Opportunity Research 2.0
- Added evidence-bounded opportunity research from manually supplied public competitor observations.
- Added transparent lexical overlap review against supplied competitor titles; not plagiarism detection.
- Added UI panels, IPC and preload methods; no scraping, live trend claims, or external actions.
- Preserved existing competitor records and analytics.

## v0.36.0 — Community Management & Engagement Intelligence 2.0
- Added a local community operations engine with priority triage, explicit manual-review holds for high-risk and suspected-spam comments, editable persistent reply drafts, and sent-reply audit events.
- Extended Community Inbox with priority labels, moderation rationale, editable reply drafts, local draft saving, and queue summary metrics.
- Preserved the existing Instagram comment fetch and AI classification flow. Public replies still require an explicit confirmation and provider success before being recorded as sent.
- No new dependencies. Live webhooks, other-platform comment inboxes, and automated moderation actions are not included.


## 0.38.0 — OMEGA Unified Intelligence & Operations Dashboard 2.0
- Expanded the existing OMEGA Command Center with an on-demand operational snapshot sourced from existing local Operations, Social Connector and Central Brain status APIs.
- Added explicit display of Emergency Stop state/reason, autonomy mode, pending approvals, concurrency limit, registered agents, connected provider metadata, recorded agent runs and recent governance audit events.
- Added navigation shortcuts to governance controls and social connection settings.
- Snapshot is user-triggered, not continuous telemetry; registered agents and stored run metadata are not represented as live execution.
- No new dependencies, background polling, publishing actions or changes to existing approval gates.


## 0.39.0 — Scheduled Operations 2.0
- Added persistent local reminders and recurring review check-ins (once/daily/weekly/monthly).
- Added due-state calculation on page refresh, completion, snooze, cancellation and local audit events.
- Added Emergency Stop guard for creation, completion and snooze operations.
- Explicitly reminder-only: no background execution, automatic research, publishing or public replies.

## 0.40.0 — Background Scheduler & Desktop Notifications
- Added a 30-second background due-reminder watcher while the Electron app is running.
- Added native desktop notifications for due and overdue reminders, claimed once per due timestamp.
- Added notification click behavior to focus the app and open Scheduled Operations.
- Added notification support status through a narrow IPC/preload API.
- Added missed-reminder handling on app startup; reminders remain local and never trigger agents or external actions.
- Preserved all previous modules and reminder records.


## 0.41.0 - Supervised Agent Task Scheduler 2.0
- Added persistent scheduled private-agent task definitions with once/daily/weekly/monthly cadence.
- Due tasks enter a deduplicated approval queue; they never auto-execute.
- Added explicit approve/reject, manual execution, result history, cancellation and audit events.
- Manual execution requires an OpenAI API key and re-checks Emergency Stop and agent task validation.
- Public publishing, scheduling and community replies are explicitly excluded from this task runner.
- Existing reminder scheduler and all previous modules remain in place.


## v0.43.0 — OMEGA Live Evidence Engine 2.0
- Added public RSS/Atom evidence retrieval through Google News RSS search or a user-supplied HTTPS feed.
- Added publication-date/source metadata, persistent evidence records, deduplication, and manual review notes.
- Added HTTPS-only, public-DNS, private-IP, redirect, response-size, and timeout safeguards for feed retrieval.
- Evidence remains explicitly unverified until a human inspects the original source; no claim is auto-certified.
- Added Research Lab interface and IPC/preload methods. Existing research-to-content and social workflows remain unchanged.


## v0.44.0 — OMEGA Evidence-to-Content Intelligence 2.0
- Connected saved public RSS/Atom source leads to the six-stage research-to-content pipeline using topic-keyword matching (up to eight leads).
- Research and fact-check agents receive source titles, publisher, dates, links and feed snippets; prompts require source-ID references, conflict/recency checks and explicit uncertainty.
- Content packages now persist matched source records and an evidence caveat; the package view exposes original source links and their review states.
- Feed metadata and AI comparison do not certify factual claims. Human inspection of original sources remains required; no auto-publishing or new dependencies.

## v0.45.0 — OMEGA Multi-Source Verification & Claim Ledger 2.0
- Added a persistent factual-claim ledger with source-ID linking, supporting/conflicting notes, review decisions and an event history.
- Added explicit claim states: unverified, needs more evidence, disputed, rejected and verified.
- Verification requires at least one linked saved evidence record; no AI or RSS metadata can automatically verify a claim.
- Added Research Lab UI for recording claims and making human review decisions.
- Added secure IPC handlers and preload methods; Emergency Stop pauses ledger mutations.
- Preserved existing research, content, publishing and social workflows. No new dependencies.


## v0.47.0 — OMEGA Knowledge Memory & Cross-Project Intelligence 2.0
- Added a local, read-only cross-project knowledge index spanning active semantic memories, saved public evidence, claim ledger records and content packages.
- Added topic search across these record types, lexical-overlap relationship discovery, possible-duplicate candidates for claims/memories, and source freshness labels.
- Added Research Lab controls to refresh the index, search prior project knowledge, and open matched source URLs.
- Matching is lexical (not semantic); duplicate candidates and connections require human review. No records are merged, deleted, or automatically marked verified.
- Added secure read-only IPC/preload methods and regression checks. No new dependencies; existing workflows preserved.

## v0.48.0 — OMEGA Adaptive Learning & Outcome Intelligence 2.0
- Added an additive learning engine that derives exploratory, platform-specific keyword associations from distinct posts with recorded performance metrics.
- Requires at least three distinct measured posts per platform; labels evidence as limited or moderate and preserves limitations.
- Added human review decisions; only explicitly accepted insights are written into Central Brain performance memory.
- Added Analytics UI for analysis, review, approval, rejection and requests for more data.
- No automatic publishing, forecasting, causal claims or external analytics connection was added.


## v0.49.0 — OMEGA Adaptive Content Strategy & Experiment Intelligence 2.0
- Added local A/B content experiment records with hypothesis and two draft variants.
- Added manually supplied per-variant outcome observations and descriptive engagement comparison.
- Added explicit human decision (A, B, inconclusive) with review notes.
- No automatic winner declaration, publishing, or statistical-significance claim.


## v0.50.0 — OMEGA Experiment-to-Strategy Learning Loop 2.0

- Added a strategy learning engine that derives reviewable records from human-reviewed A/B experiments.
- Added pending review, accepted, rejected and needs-more-data decisions.
- Accepted learnings are saved to Central Brain memory with source experiment IDs and non-causal limitations.
- Added Analytics UI for refreshing and reviewing experiment learnings.
- No automatic publishing, experiment distribution, or strategy changes.

## v0.52.0 — OMEGA Content Calendar Integration & Approval Workflow 2.0
- Added an additive bridge from approved Strategy-to-Execution plans into the existing local Content Calendar.
- Calendar entries retain source plan, learning and experiment IDs, target date, platform and draft status.
- Calendar insertion is idempotent per plan idea day; repeated clicks do not create duplicate entries.
- Only `approved_draft` plans can be transferred. Entries are labeled `Calendar draft`; target dates do not schedule posts with platforms or publish content.
- Added IPC/preload/UI wiring and regression tests. Existing calendar, approval and publishing flows remain in place.

## v0.53.0 — OMEGA Calendar Intelligence & Content Readiness 2.0
- Added a local calendar intelligence engine for five-field production readiness scoring, weekly/monthly grouping, duplicate-title detection and same-platform/date conflict detection.
- Expanded Content Calendar with readiness summaries, per-entry missing-input checks, weekly and monthly views, and visible conflict warnings.
- Readiness is a checklist only; it does not predict performance or schedule/publish content.
- Added automated calendar intelligence checks. No new runtime dependencies.

## v0.54.0 — OMEGA Production Asset Manager & Creative Readiness 2.0
- Added a local production asset registry for image, thumbnail, video and audio references attached to calendar drafts.
- Added native file-picker attachment, duplicate-link protection, missing-file detection, reveal-in-folder and unlink actions.
- Calendar entries now expose per-post asset attachment controls; linked asset references feed the existing readiness checklist.
- Asset files remain in their original locations; only metadata and local paths are stored in the workspace. No uploads, copies, scheduling or publishing are performed.
- Added asset-manager validation tests. Existing project features and dependencies are preserved.

## v0.55.0 — OMEGA Creative Asset Intelligence & Auto-Validation 2.0
- Added local asset inspection for PNG, JPEG, GIF and WebP dimensions, plus optional FFprobe metadata for supported video/audio files.
- Added platform-placement aspect-ratio guidance for Instagram, Facebook, TikTok, YouTube and LinkedIn; guidance is advisory, not a platform compliance guarantee.
- Added per-asset Validate action in Content Calendar and persisted last validation report.
- No automatic cropping, transcoding, upload, scheduling or publishing.

## v0.56.0 — OMEGA Creative Auto-Repair & Asset Optimization 2.0
- Added safe derivative generation for supported image and video assets using the packaged FFmpeg binary when available.
- Images are converted to WebP with a 1920 px maximum edge; videos are transcoded to H.264/AAC MP4 within 1920×1080 while preserving aspect ratio.
- Optimized derivatives are saved under the app workspace and linked as separate calendar assets; originals are never overwritten.
- Added confirmation before optimization, Emergency Stop guard, output verification, and size-change reporting.
- Added optimizer engine tests. Optimization is unavailable when the packaged FFmpeg binary is missing; GIF and audio are not optimized.


## v0.57.0 — OMEGA Smart Creative Export Profiles 2.0
- Added platform/placement profile catalog and recommendation logic.
- Added IPC-backed export profile preview for linked production assets.
- Added UI action to inspect dimensions, aspect ratio, format, codec and advisory settings.
- Export preview only; no file conversion or platform publishing is performed.

## v0.58.0 — OMEGA Multi-Platform Batch Export Engine 2.0
- Added profile-aware batch export planning for compatible image, thumbnail and video assets.
- Added sequential FFmpeg export execution using each selected profile's target dimensions, aspect-preserving fit and padding; H.264/AAC for video and WebP for images.
- Added per-profile result reporting, local derivative linking to the source calendar draft, source asset lineage, and Emergency Stop checks between jobs.
- Added Content Calendar asset-library Batch export action. User selects profile IDs; originals are never overwritten and exports remain local drafts/assets.
- No new runtime dependencies.


## v0.59.0 — OMEGA Export Queue, Progress & Recovery Manager 2.0

- Added persistent export queue records, per-profile progress snapshots, pause/resume/cancel controls, retry for interrupted/failed jobs, and startup recovery marking in-flight jobs as interrupted.
- Added queue history and controls to Production Asset Manager.
- Retry restarts the batch from the beginning; previously completed outputs are not automatically reused. A currently executing FFmpeg profile is not interrupted mid-process; controls take effect between profiles.
- Export progress is profile-level, not byte-level FFmpeg progress.

## v0.60.0 — OMEGA Media Processing Monitor & Resource Manager 2.0
- Added read-only system/process memory, CPU load, workspace disk and export-queue snapshots.
- Added warnings for high system memory, low workspace disk space, failed exports and multiple active jobs.
- Added recent failed-export diagnostic summaries and a Content Calendar monitor panel.
- Monitoring is advisory only: no automatic throttling, process termination or scheduling changes.
- Added deterministic resource-monitor checks; no new runtime dependencies.


## v0.64.0 — OMEGA Export Audit Trail & Production History 2.0

- Added a separate append-only local audit event store for export lifecycle actions.
- Recorded job creation, profile success/failure, retries, controls, and job completion/failure with timestamps and lineage IDs.
- Captured verified output path, byte size, and SHA-256 digest when a profile succeeds.
- Added audit list and production report IPC endpoints plus a searchable-by-refresh audit history panel in the Production Asset Manager.
- Audit history is capped at 10,000 events; no publishing or external actions were added.

## v0.65.0 — OMEGA Production Analytics & Export Cost Intelligence 2.0
- Added local production analytics over export audit and queue history: measured job duration, verified output storage, profile-level success counts, failures, retries and output hash counts.
- Added a Production Analytics panel to the Production Asset Manager with refresh support.
- Added analytics unit checks and included them in the full validation command.
- Metrics are explicitly limited to recorded audit data; source-to-output savings and per-job costs are not inferred when source size or cost data is unavailable.

## v0.66.0 — OMEGA Smart Production Optimizer 2.0
- Added full SHA-256 duplicate detection across linked production assets.
- Added missing-asset and optimization-candidate recommendations.
- Added heuristic output-size estimates with explicit assumptions and limitations.
- Exposed a read-only smart optimization report through the desktop preload API.
- Cleanup remains suggestion-only: no asset or source file is automatically deleted.


## v0.67.0 — OMEGA Smart Production Dashboard 2.0
- Added a dedicated Smart Production Optimizer dashboard inside the Production Asset Manager.
- Displayed linked/missing asset counts, duplicate groups, potentially redundant bytes, and optimization recommendations.
- Added searchable recommendation rows and duplicate-group details with SHA-256 prefixes.
- Added a guarded action to create a separate optimized derivative from an eligible existing asset; original files remain untouched.
- Kept cleanup advisory-only; no automatic file deletion or asset-link removal.
- Added dashboard wiring checks; no new runtime dependencies.


## v0.69.0 — OMEGA Storage Governance & Safe Cleanup 2.0

- Added dependency-aware cleanup preview for orphaned asset links.
- Added explicit confirmation before reversible unlink-to-trash.
- Added local trash records and restore action; original files are never deleted or moved.
- Shared file paths are blocked from unlinking to avoid breaking other references.
- Added cleanup actions to the Asset Lifecycle dashboard and audit events.

## v0.70.0 — OMEGA Workspace Backup & Disaster Recovery 2.0
- Added manual local workspace backups with SHA-256 manifest verification.
- Backups include workspace JSON, rotating workspace snapshots, and export queue/audit metadata; secrets and source media are excluded.
- Added backup listing, integrity verification, and verified restore with an automatic pre-restore safety backup.
- Added Content Calendar backup controls and restore confirmation.
- Restore requires app restart to reload in-memory workspace state; external media files are not copied.

## v0.71.0 — OMEGA Automated Backup Scheduler & Recovery Monitor 2.0
- Added opt-in daily/weekly local workspace backup scheduling, evaluated on app startup and once per minute while the app is open.
- Added schedule health status, last result/error, next-run time, and configurable retention target (5–30 backups).
- Added retention preview only; no backup deletion is automated.
- Added scheduler tests for cadence, due-time handling, settings bounds, and disable behavior.
- Scheduler is local-device only; app must be running for due checks. No cloud backup or OS background service is included.

## v0.72.0 — Backup Notifications & Recovery Readiness
- Added desktop notifications for scheduled backup success/failure.
- Added local backup verification history and recovery-readiness heuristic.
- Added a manual retry action for backup failures and a readiness panel.
- Readiness explicitly distinguishes recent backups from integrity-verified backups; it is not a guarantee of recoverability.

## v0.73.0 — Offsite Backup & Recovery Foundation
- Added verified external-folder backup copies with staging and post-copy SHA-256 verification.
- Added idempotent copy handling and overwrite/conflict protection; existing destination backups are never overwritten.
- Added local-versus-external backup inventory comparison and verified external restore with the existing safety-backup flow.
- Added UI actions to copy a local backup to an external drive, inspect external backups, and restore from an external source.
- Cloud-provider sync is not included; this release provides local removable/network-folder foundation only.

## v0.74.0 — Cloud Backup Provider Integration Foundation
- Added provider registry metadata for Google Drive, Dropbox and OneDrive, including OAuth endpoints, requested scopes and upload protocol capability descriptors.
- Added OAuth 2.0 PKCE S256 verifier/challenge generation, authorization URL construction and state/code callback validation helpers.
- Added a Cloud Backup Provider Foundation panel in the workspace backup area showing provider readiness and required setup.
- Added IPC/preload provider status access and automated provider-foundation tests.
- Live provider authorization, token exchange, credential storage and cloud upload/download are not enabled; no provider is represented as connected.

## v0.75.0 — Google Drive Live Backup Integration
- Added Google OAuth 2.0 authorization using PKCE S256 and a temporary loopback callback server.
- Google refresh credentials are stored only through Electron safeStorage encryption.
- Added verified local-backup upload to a dedicated Google Drive app folder, cloud inventory listing, and disconnect control.
- Added filename/path safety checks, per-file SHA-256 metadata, and post-upload metadata verification.
- Dropbox and OneDrive remain provider foundations; cloud download/restore is not yet implemented.


## v0.76.0 — Google Drive Cloud Restore & Disaster Recovery

- Added Google Drive cloud backup download with safe staging and filename allow-listing.
- Validates cloud manifest identity, per-file SHA-256 and byte size before accepting downloaded content.
- Added a cloud restore action that verifies the downloaded workspace backup and creates a local pre-restore safety snapshot before restore.
- Added cloud restore audit history and UI confirmation showing backup ID, file count and size.
- Cloud restore requires a connected Google Drive account and a compatible backup created by SYNC GROW AI.
- Live Google account and packaged Windows runtime tests remain environment-dependent.

## v0.77.0 — OMEGA Dropbox Live Backup Integration 2.0
- Added Dropbox OAuth 2.0 authorization-code flow with PKCE and localhost callback validation.
- Stores Dropbox refresh credentials using Electron safeStorage; renderer receives connection status only.
- Added Dropbox token refresh, verified local backup upload, cloud inventory, download, SHA-256 workspace manifest verification and guarded restore.
- Added Dropbox connect/disconnect, upload, inventory and restore controls to Workspace Backup & Disaster Recovery.
- Added Dropbox integration checks. Live Dropbox account authorization and Windows packaged runtime remain untested in this environment.


## 0.80.0 — OMEGA Cloud Backup Automation & Intelligent Replication 2.0

- Added daily/weekly cloud replication scheduling for selected connected providers.
- Added sequential multi-provider replication with per-provider outcomes and bounded retries.
- Added failed-provider retry against the same verified local backup.
- Added replication health, next-run status and local history in the cloud control center.
- Scheduled jobs run only while the desktop app is open; no OS background service is installed.
- Added cloud replication scheduler tests; no new dependencies.

## 0.81.0 — OMEGA Cloud Replication Intelligence & Disaster Recovery Monitor 2.0

- Added point-in-time health probes for selected Google Drive, Dropbox and OneDrive providers using existing encrypted credentials and token refresh flows.
- Added provider reachability, cloud inventory count/size, latest-backup presence, last successful replication age and provider error reporting.
- Added a transparent heuristic recovery-readiness score, freshness window and actionable recommendations.
- Added a unified replication health panel to the cloud backup control center.
- Added deterministic tests for reachable/unreachable providers, missing latest backups, stale replication and empty configuration.
- Readiness is explicitly not a byte-for-byte remote integrity proof or recovery guarantee.


## v0.82.0 — OMEGA Intelligent Cloud Failover & Recovery Planner 2.0

- Added provider-aware recovery planning, missing-replica detection and restore-source ranking.
- Added no-side-effect recovery simulation.
- Added explicit approval gate for replication plan execution; uploads use existing verified local backup and provider upload paths.
- Added plan/probe freshness limits and recovery planner regression checks.
- Restore ranking remains advisory; actual restore continues through the existing provider-specific restore workflow.


## v0.83.0 — OMEGA Cloud Recovery Verification & Safe Restore 2.0
- Added full cloud backup download/staging verification for Google Drive, Dropbox and OneDrive, including manifest validation, per-file size/SHA-256 checks and workspace JSON validation through the existing backup verifier.
- Added 20-minute provider/backup-bound verification records, staging path containment checks and a separate explicit approval step for restore.
- Added a recovery planner UI to choose a reachable cloud source, verify and preview file fingerprints, then approve restore.
- Hardened workspace restore with pre-restore safety snapshots, atomic per-file replacement and rollback attempts after replacement errors.
- Added recovery verification and rollback regression tests. No automatic restore or cloud failover occurs without user approval.

## v0.99.0 — Professional AI Video Director 2.0
- Added a scene-by-scene edit-decision proposal using sampled AI Vision subject boxes plus local deterministic editing heuristics.
- Added shot-framing labels, camera-motion suggestions, transition suggestions and pacing review flags for each scene.
- Added a pending-approval proposal state and a separate explicit approval action before project edit settings are changed.
- Approved proposals apply confidence-gated smart crop, camera motion and supported transitions while preserving existing captions and other scene settings.
- Added project history audit entries for approved edit proposals and regression tests for approval gates and settings preservation.
- This is not continuous subject tracking: the proposal relies on one sampled frame per scene and does not follow subject movement within a scene. Motion, pacing and transition choices are heuristic suggestions.


## v1.00.0 — AI Video Production Automation
- Added a local production preflight report for project structure, scene plan, referenced media availability, scene footage coverage, optional audio selections and FFmpeg readiness.
- Added explicit blocking issues and non-blocking warnings before export; missing scene footage remains a warning because the renderer supports generated background fallbacks.
- Added a renderer UI to run and inspect production readiness without starting a render or modifying project content.
- Added a server-side preflight gate to prevent rendering with invalid project references or inaccessible selected audio files.
- Added deterministic regression checks for valid projects, missing assets, fallback scenes, invalid scenes, missing audio and Whisper prerequisites.
- Preflight is a static readiness check: it does not estimate free disk space, inspect every frame, validate final playback, or guarantee export success.


## v1.01.0 — Smart Render Optimization
- Added heuristic render-duration and output-size estimates based on scene durations and requested resolution.
- Added local hardware summary (logical CPU count and system memory) with conservative H.264 software-encoding recommendations.
- Added output-drive free-space inspection and a conservative export-size safety margin; insufficient measured space blocks export.
- Added optimization summary to the production preflight UI. Recommendations are advisory and never silently alter render settings.
- Extended deterministic checks for low/high resolution estimates, hardware profiles, unknown disk-space state and insufficient-space blocking.
- Estimates are not benchmark measurements; actual time and output size depend on footage, effects, codecs, storage and thermal conditions.


## v1.02.0 — AI Video Quality Assurance
- Added post-render ffprobe inspection for video/audio streams, duration, resolution, codec metadata and output file size.
- Added FFmpeg blackdetect scan for significant black segments and silencedetect scan for long silence events.
- Added structured QA status: passed, review, failed or unavailable; warnings distinguish possible intentional black/silence from blocking technical failures.
- QA results are attached to render metadata and persisted in project render history.
- Added deterministic tests for valid exports, missing streams, zero duration/size, black frames, silence and duration/resolution mismatch.
- Automated QA is technical and heuristic; it does not replace human review of visual content, captions, music licensing or editorial intent.


## v1.03.0 — AI Review of Final Video Export
- Added an explicit post-render AI review action that samples up to eight representative frames from the actual exported MP4.
- Added feedback for storytelling impression, visual consistency, caption visibility, composition, strengths and priority improvements.
- Added a dedicated IPC/preload bridge; selected frames are sent to OpenAI only after the user clicks the review action and has configured an API key.
- Added bounded output normalization and deterministic offline tests for scores, frame timestamps, confidence values and empty responses.
- AI feedback is advisory and never changes the project automatically. It reviews still-frame samples, not continuous motion, complete narrative semantics, factual accuracy or audio quality.


## v1.04.0 — AI Caption & Storytelling Optimization
- Added an opt-in, text-only OpenAI review of up to 16 project scenes, covering opening hook, narrative flow, ending, caption clarity and scene purpose.
- Added bounded per-scene caption and on-screen title proposals with reasons, confidence and reading-pace labels.
- Added a dedicated IPC/preload bridge and an in-editor proposal panel; original project content is not changed automatically.
- Added deterministic offline normalization and IPC/UI wiring regression checks.
- Scene text is sent to OpenAI only after the user clicks the feature. No video frames are uploaded by this text-only workflow; API usage may incur charges. Suggestions require human review and do not guarantee factual correctness or ideal reading speed.


## v1.05.0 — Voice & Audio Intelligence
- Added post-export FFmpeg volume analysis using `volumedetect` and `astats` alongside the existing silence scan.
- Added mean-volume, peak-volume, peak-to-RMS and clipped-sample reporting when the FFmpeg build exposes those measurements.
- Added heuristic review recommendations for possible clipping, low/high average level and unusually large peak-to-RMS differences.
- Added an Audio Intelligence panel to the final render result; analysis is local and does not upload audio to an AI service.
- Added deterministic parser, edge-case, recommendation and integration checks.
- Measurements are not EBU R128 integrated LUFS, true-peak certification, speech intelligibility scoring or subjective listening. Intentional quiet passages and dynamics may be flagged.


## v1.06.0 — Voice Enhancement & Noise Reduction
- Added three local FFmpeg voice-processing presets: Light cleanup, Balanced voice and Studio presence.
- Added rumble filtering, FFT denoising, speech-presence EQ (balanced/studio), dynamic compression and EBU R128 loudness normalization targeting -16 LUFS / -1.5 dBTP.
- Added a dedicated secure IPC handler and preload bridge; enhanced output is saved as a separate AAC/M4A file and never overwrites the original.
- Added in-editor preset selection and explicit confirmation before the enhanced file replaces the selected voiceover for the current render workflow.
- Added deterministic preset, safety, IPC and UI wiring checks.
- Processing is local; no audio is uploaded. Results can contain denoising artifacts and should be auditioned before publishing.


## v1.07.0 — Advanced Audio Mixing & Mastering
- Added optional final-bus mastering controls for balanced creator, podcast voice, social video, cinematic dynamic and custom profiles.
- Added configurable integrated loudness targets (-24 to -9 LUFS), true-peak ceiling and optional light/medium dynamics compression.
- Integrated mastering after voice/music mix and optional sidechain ducking, retaining the existing limiter-only chain when mastering is disabled.
- Added in-editor mastering enablement and controls; existing voice/music gain and ducking controls remain available.
- Added deterministic normalization, bounds, UI wiring and real FFmpeg filter smoke tests.
- Loudness and peak controls are FFmpeg single-pass processing targets, not a certified two-pass EBU R128 delivery report; always audition exports and verify platform requirements.


## v1.08.0 — Professional Audio Timeline & Multi-Track Editor
- Added a dedicated three-lane audio timeline for voice, background music and sound effects, supporting up to 32 clips per export.
- Added clip start position, source trim, duration, gain, mute, solo and remove controls.
- Added FFmpeg clip trimming, timeline delay, fades, music looping and multi-bus mixing; voice can sidechain-duck music and all tracks feed the existing mastering stage.
- Added main-process media validation for every audio clip before FFmpeg receives its path.
- Preserved legacy single voiceover/music render behavior when no multi-track clip list is supplied.
- Added deterministic clip normalization, solo/mute, bounds and filter tests plus renderer/UI wiring checks.
- Audio clip layout is saved into the local project timeline; main-process media validation runs before persistence and again before render.

## v1.09.0 — Visual Waveform Timeline & Precision Editing
- Added locally generated FFmpeg waveform previews for audio clips in the project timeline.
- Added zoomable timeline ruler and visual clip blocks across Voice, Music and SFX lanes.
- Added precise numeric timeline start, clip duration and source in-point controls with persistence.
- Added a validated, size-limited waveform IPC endpoint and temporary-file cleanup.
- Preserved existing multi-track rendering, mute/solo, mastering and voice/music ducking behavior.
- Added deterministic UI/IPC checks and a real local FFmpeg `showwavespic` fixture test.


## v1.10.0 — Real-Time Audio Preview & Playback Engine
- Added an in-editor Web Audio preview player for Voice, Music and SFX timeline clips.
- Added play, stop and seek controls; preview scheduling honors clip start, source in-point, duration, looping, gain, fade values, mute and solo state.
- Added local-only audio preview data IPC with media-path validation and a 20 MB per-file limit.
- Limited unique source audio loaded for one preview session to 40 MB; decoded audio buffers are cached locally for repeat auditioning.
- Preview playback is non-destructive and does not change project timing or render assets.
- Existing FFmpeg render and export mixing remain unchanged.
- Added deterministic IPC, size-limit, Web Audio scheduling and UI wiring checks.
- Browser codec support varies by source format; files that Chromium cannot decode will return a preview error.


## v1.11.0 — Drag-and-Drop Audio Editing & Timeline Interaction
- Added pointer-based clip repositioning across Voice, Music and SFX lanes.
- Added left/right edge trimming; left trim adjusts source in-point while preserving the clip end.
- Added configurable 0.1-second snapping with a one-click snap toggle.
- Added local undo/redo history (up to 60 timeline states) and Ctrl/Cmd+Z, Ctrl/Cmd+Y keyboard shortcuts.
- Added accessible clip focus labels, trim handles and drag/resize affordances.
- Persisted completed edits to the existing local project timeline; cancellation restores the pre-gesture clip state.
- Added deterministic move, cross-track, snap and trim tests.


## v1.12.0 — Frame-Accurate Video & Audio Timeline Synchronization
- Added 30 FPS frame-accurate audio clip snapping and scene-boundary snap mode.
- Added visible scene boundary markers on the audio timeline ruler.
- Added one-click alignment of audio clips to their nearest scene boundary.
- Added sync validation for frame alignment, project duration and stale scene references.
- Preserved existing audio drag/trim, preview, multi-track rendering, mastering and legacy project behavior.

## [1.13.0] - 2026-12-17
### Added
- Advanced video scene timeline editing with frame-grid normalization at the current 30 FPS export rate.
- Ripple-aware scene reorder controls (move earlier/later) that update the actual project blueprint consumed by export.
- Frame-step scene duration editing (1/30 second increments), contiguous timeline recalculation and timeline validation.
- Deterministic video timeline edit engine tests and preload bridge methods.
### Notes
- Scene duration edits are quantized to whole frames; export remains 30 FPS.
- No split-at-playhead or arbitrary overlapping video layers are claimed in this release.


## [1.14.0] - 2026-12-17
### Added
- Split a scene at a frame-quantized offset; both resulting segments retain scene direction and use separate source in-points during export.
- Source-aware head/tail trimming with frame-grid precision; trims advance the source in-point and shorten the scene duration.
- Preload bridge methods and deterministic coverage for split boundaries, trim bounds and export source offsets.
### Notes
- Split point and trim values are quantized to the current 30 FPS export frame grid.
- Scene split duplicates the scene's direction/caption metadata; review captions and titles on each segment after splitting.
- No arbitrary multi-layer compositing or keyframe editing is included in this release.


## v1.27.0 — Professional Visual Effects Automation Editor
- Added five visual automation graphs for Reverb wet, Delay time, Delay feedback, Compressor threshold and Compressor ratio.
- Added pointer-drag editing of effect keyframes; dragging updates clip-relative time and the selected parameter while preserving the other values on that keyframe.
- Kept numeric keyframe controls, add-at-playhead, remove, persistence and edit-history behavior.
- Compressor threshold/ratio automation remains supported in preview and final export; Reverb/Delay automation remains preview-only in final rendering.


## v1.28.0 — Direct Graph Keyframe Editing
- Added click-on-graph keyframe creation for all five effect automation graphs.
- New keyframes snap to the configured audio frame grid and initialize the other effect parameters from their interpolated values.
- Added duplicate-frame protection, keyboard focus and arrow-key time/value adjustments for effect keyframes.
- Preserved numeric controls, drag editing, undo history and project persistence.
- Reverb/Delay remain preview automation; Compressor threshold/ratio remain preview + export automation.


## v1.29.0 — Effects Automation Clipboard & Batch Transfer
- Added per-clip Copy points and Paste points controls for complete Effects Automation keyframe sets.
- Paste aligns the first copied keyframe to the target clip's current playhead-relative position.
- Pasted points are clipped to destination duration, snapped to the configured frame grid and merged without overwriting existing keyframes.
- Preserved all five parameter values per copied point, including zero-valued delay feedback.
- Paste operations enter existing edit history and persist through the audio timeline project update path.
- Clipboard is session-local and is not serialized into project files.


## v1.30.0 — Audio Effect Presets & Reusable Templates
- Added five built-in effect presets: Clean Voice, Podcast Warmth, Ambient Space, Tight Punch and Wide Echo.
- Added custom preset save, apply and delete controls in each clip's Audio Effects Rack.
- Presets capture all five static effect parameters plus the clip's effect automation keyframes.
- Custom presets are stored in the app's local profile using a versioned localStorage key; they are not embedded in project files or synchronized across devices.
- Applying a preset is recorded in audio edit history, persists the updated clip and clips automation points to the target clip duration.
- Built-in presets are protected from deletion; custom preset storage is capped at 100 entries.


## v1.31.0 — Professional Audio Preset Library

- Added preset-library search across preset names and categories.
- Added category filtering for built-in and custom effect presets.
- Added locally persisted favorite preset IDs.
- Added JSON preset export and validated import with a 256 KB file-size guard.
- Preset imports are normalized through the existing effect parameter limits and capped at 100 custom presets.
- Existing preset save/apply/delete, automation restoration, clipboard, and audio editing workflows remain in place.
- Custom presets and favorites remain local to the app profile; cross-device sync is not included.


## v1.32.0 — Audio Preset Library Governance & Backup
- Added schema-version and updated-at metadata to newly saved and imported custom presets.
- Added full custom preset library backup as a versioned JSON bundle and restore from that bundle.
- Added 1 MB backup size limit and strict format/schema validation before restore.
- Added normalized fingerprint duplicate detection; duplicate presets are skipped and reported.
- Preserved existing single-preset import/export, search, category filters, favorites and apply workflow.
- Preset storage remains local to the app profile; cloud synchronization is not included.


## v1.33.0 — Audio Preset Cross-Device Sync Foundation
- Added per-installation device identity for audio preset sync bundles.
- Added versioned sync bundle export/import for custom audio presets.
- Added deterministic merge by stable preset ID and updated timestamp; newer incoming revisions replace older local revisions.
- Identical content is skipped; conflicting older/equal incoming revisions retain the local copy and are reported.
- Added source-device metadata and a 1 MB import guard.
- This is a manual file-transfer sync foundation, not live cloud synchronization; no account, server, or network service is configured.

## v1.35.0 — Audio Preset Sync History & Rollback
- Added a local sync recovery journal for successful cross-device preset merges.
- Each journal entry records before/after custom-preset snapshots, source-device identity, timestamp, and addition/update counts.
- Added a Sync history / rollback control with numbered history selection and explicit confirmation before restoring a previous snapshot.
- History is bounded to the latest 20 valid entries; malformed entries are ignored.
- Failed preset-library persistence restores the in-memory pre-merge state and does not report the merge as applied.
- Recovery history is profile-local; this remains manual bundle transfer, not cloud sync.


## v1.36.0 — Audio Preset Sync Recovery Integrity Center
- Added deterministic FNV-1a snapshot digests to newly recorded sync-history before/after states.
- Added recovery health inspection that classifies entries as verified, legacy (no digest), or damaged.
- Rollback is blocked for damaged snapshots; legacy entries require an extra explicit confirmation.
- Corrupt or unreadable history storage is reported and never used for rollback.
- Preserved the existing local-only history model and 20-entry retention limit.


## v1.37.0 — Audio Preset Sync Recovery Dashboard
- Replaced the numbered prompt workflow with an in-app recovery dashboard showing verified, legacy and damaged snapshot counts.
- Added selectable sync activity entries and before/after preset comparison (added, removed and modified presets).
- Added exportable JSON diagnostic reports containing history metadata and integrity digests, without exporting preset content.
- Added a previewed rollback action with integrity gating, legacy confirmation and persistence-failure recovery.
- Recovery dashboard and history remain local to the current app profile; no cloud service is implied.


## v1.39.0 — Selective Audio Preset Conflict Resolution
- Added per-conflict user decisions during sync bundle import.
- Local revision remains the default; incoming revision is applied only after an explicit affirmative choice.
- Preserved preview confirmation, timestamp recommendations, and bounded preset capacity.
- Sync history and diagnostic export now retain whether each conflict kept local or selected incoming.
- Added focused selective-resolution contract checks.

## v1.40.0 — Three-Way Audio Preset Sync Foundation
- Added a reusable three-way preset merge engine using a shared base snapshot plus local and incoming revisions.
- Automatically combines disjoint field edits across name, category, static effect values and automation.
- Detects overlapping edits to the same field and routes them through the existing explicit conflict-resolution flow.
- Sync bundle exports now carry a normalized base snapshot when one is available; legacy bundles continue through the timestamp-based merge policy.
- Added regression coverage for disjoint edits, overlapping conflicts, identical concurrent edits and missing-base rejection.
- This is a local/manual bundle-based merge foundation; it does not add live cloud sync or a remote revision service.

## v1.41.0 — Audio Preset Sync Revision Lineage
- Added bounded revision ancestry metadata to exported audio preset sync bundles.
- Added revision identity, parent revision IDs, source device, timestamp and content digest.
- Added stale-revision detection that creates a child revision when preset content changes after its prior revision was recorded.
- Three-way merged presets now record both input revisions as parents of the merge revision.
- Conflict previews can classify same-revision, ancestor/descendant, divergent, unrelated and unknown-lineage relationships.
- Added regression checks for ancestry traversal, divergent branches, merge parents, bounded metadata normalization and renderer integration.
- Manual JSON bundle transfer remains the sync transport; no live cloud revision service was introduced.

## v1.42.0 — Audio Preset Sync Visual Branch Explorer
- Added a dedicated revision branch explorer to the Audio Effects Rack for custom audio presets.
- Visualized recorded revision ancestry as a selectable SVG graph, including parent-to-child links and device lanes.
- Added two-revision comparison for revision IDs, source devices, timestamps, content digests and ancestry relationship classification.
- Added mouse and keyboard node selection plus preset switching.
- Kept the explorer read-only and clearly disclosed that lineage metadata does not contain historical preset payloads, so this view cannot restore prior preset values.
- Added focused regression checks for graph wiring, ancestry edges, comparison, digest display, keyboard interaction and the read-only guard.
- Preserved all prior sync, conflict, rollback and video/audio production workflows.


## v1.43.0 - Audio Preset Revision Snapshot System

- Added bounded full-content snapshots to new audio preset revisions, with a maximum of 20 retained snapshots per lineage.
- Added snapshot digest verification and tamper detection before restore.
- Added verified snapshot inventory and explicit preview/confirmation restore in the revision explorer.
- Restores create a new revision whose parent is the restored historical revision; current library state is preserved if persistence fails.
- Metadata-only legacy revisions remain view-only. Snapshot digest uses FNV-1a for accidental-corruption detection, not cryptographic authenticity.

## v1.44.0 — Audio Preset Revision Management Pro
- Added snapshot storage health metrics, including verified/damaged counts and estimated serialized storage size.
- Added verified single-revision JSON snapshot export and import with schema, preset identity and digest validation.
- Added configurable snapshot retention cleanup that removes older full payloads while preserving revision lineage metadata.
- Integrated revision management controls into the existing Audio Preset Revision Explorer.
- Added regression coverage for bundle validation, cross-preset import rejection, tamper detection, retention cleanup and renderer wiring.

## v1.45.0 — Audio Preset Revision Management Intelligence
- Added revision history search across revision IDs, device IDs, dates, content digests and tags, plus a bookmarked-only filter.
- Added persistent per-revision bookmarks and up to eight normalized tags.
- Added full snapshot field-level comparison for revisions with available snapshots; metadata-only revisions are explicitly marked as unavailable for content diff.
- Added preview-first retention cleanup that protects the current revision and bookmarked snapshots.
- Extended snapshot pruning with protected revision IDs while retaining revision metadata and the existing snapshot cap.
- Added regression coverage for search, metadata normalization, bookmark filtering, snapshot diffs and protected cleanup.


## v1.46.0 — Audio Preset Revision Analytics & Recovery Health
- Added a read-only analytics engine for revision counts, device participation, branch roots, merge revisions, snapshot integrity, storage estimates, bookmarks and dated activity buckets.
- Added a revision activity mini-timeline to the Audio Preset Revision Explorer.
- Added evidence-based recovery recommendations for missing current snapshots, damaged snapshots, multiple branch roots, orphaned bookmarks and lineage retention limits.
- Recommendations do not trigger automatic restore, cleanup or overwrite operations.
- Added regression tests for analytics metrics, timeline grouping, damaged snapshot warnings and renderer integration.

## v1.47.0 — Audio Preset Revision Intelligence Pro
- Added evidence-based heuristic revision risk scoring with explicit contributing signals for damaged snapshots, missing snapshot coverage, divergent roots, retention pressure and missing current snapshots.
- Added advanced revision ordering (newest, oldest, device and revision ID) plus device and snapshot-availability filters while preserving search and bookmark filtering.
- Added exportable per-preset JSON analytics reports containing summary analytics, risk signals and bounded revision metadata (not full preset snapshot contents).
- Kept analytics read-only: risk scoring and report generation do not trigger restore, cleanup, or merge actions.
- Added regression coverage for risk levels/signals, sorting, device/snapshot filters, report schema and renderer wiring.

## v1.48.0 — Audio Preset Revision Intelligence Dashboard 2.0
- Added a collection-wide revision dashboard across all saved custom audio presets.
- Added aggregate preset/revision/snapshot counts, estimated storage, damaged snapshot totals and high-risk preset totals.
- Added a monthly revision activity trend aggregated across presets and a latest-month activity delta.
- Added per-preset risk comparison with name/category/ID search and risk-level filtering.
- Added collection-level JSON analytics export with bounded metadata and explainable risk signals; full preset snapshot payloads and automation values are not exported.
- Kept dashboard analytics read-only; it does not perform restore, merge or cleanup actions.
- Added regression coverage for aggregate metrics, timeline aggregation, risk filtering, report privacy boundaries and renderer/script wiring.

## v1.49.0 — Audio Preset Revision Intelligence Enterprise
- Added cross-preset relationship analysis using shared content hashes and device participation, with preset IDs retained to avoid implying revision IDs are globally unique.
- Added metadata anomaly detection for revision-ID collisions across presets, missing parent references, and invalid or implausibly future timestamps.
- Added a deterministic collection health score with explicit penalty signals for damaged snapshots, incomplete snapshot verification, high-risk presets and metadata anomalies.
- Added month-over-month and rolling three-month activity comparisons.
- Added a privacy-bounded JSON diagnostic report containing collection summaries, health signals, trend comparisons, relationships, anomaly details and per-preset risk summaries; full snapshot payloads and automation values are excluded.
- Extended the collection dashboard with health scoring, relationship/anomaly counts, rolling trend comparison and a separate diagnostic export action.
- Added regression coverage for relationship detection, anomaly classification, health scoring, trend comparisons, report schema/privacy and renderer wiring.
- Analytics remain read-only; all health and risk scores are deterministic heuristics, not AI predictions.


## v1.50.0 — Audio Preset Revision Investigation Workspace
- Added a bounded revision graph built strictly from recorded parent revision IDs, with explicit missing-parent links and cycle detection.
- Added a read-only anomaly investigation workspace with severity, preset and text filters.
- Added keyboard-accessible revision graph nodes showing current revision status and revision metadata on selection.
- Added informational findings for revisions whose full snapshots are no longer retained; these remain view-only and are not presented as recoverable.
- Added regression coverage for graph edges, missing ancestry, anomaly filters and renderer integration.
- Investigation remains local and read-only; it does not repair, restore, merge or delete data.

## v1.51.0 — Revision Investigation Evidence Bundles
- Added bounded parent-ancestry tracing for a selected preset revision, including unresolved parent references and cycle detection.
- Added a privacy-bounded investigation report export with active filters, findings, graph metadata and optional selected-revision ancestry.
- Added an investigation workspace export action; report excludes full snapshot payloads and automation values.
- Added regression coverage for ancestry order, missing parents, cycles, invalid targets, report privacy and renderer wiring.
- Investigation remains read-only; no restore, repair, merge or cleanup action is performed.

## v1.53.0 — Recovery Governance Center
- Added a persistent local recovery approval queue with proposed, approved, blocked and cancelled state visibility.
- Added Recovery Governance Center UI to create review plans and explicitly approve or reject pending plans.
- Added audit-ledger events for plan creation and approval/rejection decisions; governance export now includes saved plans and audit history.
- Added queue summary and atomic plan-transition-plus-audit helpers with regression coverage.
- Approval does not execute restore/import/prune operations; the center remains a governance and review workflow only.

## v1.54.0 — Recovery Preflight & Risk Validation
- Added a non-destructive recovery preflight validator for approved restore, import and prune plans.
- Validates approval state, target preset/revision availability, snapshot presence and integrity, revision conflicts, and retention preview/protected-snapshot warnings.
- Returns explicit ready/review/blocked status with per-check evidence and limitations; preflight never authorizes or executes recovery actions.
- Added regression tests for approved and unapproved plans, missing targets, missing/damaged snapshots, and retention warnings.
- Added a preflight validation/export action for approved plans in the Recovery Governance Center.

## [1.55.0] - 2026-12-17
### Added
- Guarded recovery execution tickets that require an approved plan and a fresh passing preflight.
- Verified rollback-checkpoint metadata gate and context-version revalidation.
- Explicit confirmation phrase gate and bounded operation-event journal.
- Recovery Governance Center action to prepare and persist a guarded ticket; ticket preparation never executes recovery.
### Safety
- Actual restore, import, prune, deletion, and rollback execution remain disabled; confirmation records intent only.

## [1.56.0] - Recovery Transaction Journal
- Added a guarded transaction lifecycle for recovery operations: draft, preflighted, checkpointed, confirmed, blocked, and cancelled.
- Added append-only hash-linked event records with journal integrity verification and safe JSON serialization/import validation.
- Required a matching ready preflight and verified checkpoint reference before recording explicit confirmation.
- Confirmation remains audit-only: no restore, import, prune, deletion, or rollback adapter is invoked.


## v1.58.0 — Recovery Transaction Center & Crash-Recovery UX

- Added a persistent transaction center backed by the Electron main-process recovery store.
- Added transaction search, state filtering, inspection with journal verification, safe record cancellation, and JSON export.
- Guarded recovery ticket preparation now creates a durable transaction journal entry; duplicate active entries are prevented.
- Added dashboard summaries for pending review, blocked, confirmed-not-executed, cancelled, and integrity-failure states.
- Kept actual restore/import/prune/delete/rollback execution disabled; confirmation remains audit-only.
- Added focused recovery transaction center tests.


## v1.59.0 — Recovery Store Reliability

- Added stale-lock detection and recovery for abandoned recovery transaction store locks.
- Live or recently-created malformed locks remain protected; active writers are not overridden.
- Prevented silent eviction of oldest recovery transaction records when the 500-record store capacity is reached.
- New transaction writes now fail explicitly with `store-capacity-reached`; updates to existing records remain allowed.
- Added regression coverage for stale-lock recovery, active-lock contention, and full-store data preservation.


## v1.59.1 — Windows Setup Hotfix

- Fixed Windows setup failure `The command line is too long` by replacing the 10 KB `npm run check` shell chain with a sequential Node.js runner.
- Each of the 210 existing checks is launched as a separate Node process without shell parsing; first failure stops the suite and is reported.
- Added a runner contract regression check. Existing test coverage is preserved.


## v1.59.2 — Windows Path Compatibility Hotfix

- Fixed the B-roll acquisition path-safety regression test to compare normalized platform-native paths rather than requiring POSIX `/` separators.
- The production path builder continues to use Node.js `path.join`, which returns the correct separator for the host platform.
- Version updated to 1.59.2; all prior Windows-safe sequential check-runner improvements are retained.


## v1.59.3 — Optional FFmpeg for Empty-Footage Analysis

- Visual project analysis no longer requires FFmpeg when a project has no downloaded footage to sample.
- FFmpeg remains required when actual local footage is present and needs frame sampling; the engine returns a clear error in that case.
- Removed the Linux-only `/usr/bin/ffmpeg` assumption from the no-footage regression test.


## v1.60.0 — Professional Windows Installer Foundation

- Added branded NSIS Windows x64 installer configuration with Desktop/Start Menu shortcuts and launch-after-install.
- Added a Windows GitHub Actions build pipeline that runs regression checks, builds the `.exe`, verifies it, and uploads the artifact.
- Documented the intended customer install flow; batch files are now developer-only.
- Commercial distribution still requires a successful Windows build, clean-machine acceptance, and code signing.
