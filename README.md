## Windows 11 — customer installation

**The customer release is a Windows installer (`SYNC-GROW-AI-Setup-<version>-x64.exe`), not a source ZIP.** A customer should not need Node.js, npm, a terminal, `SETUP_WINDOWS.bat`, or `RUN_WINDOWS.bat`.

1. Download the Windows x64 installer from the project's GitHub Actions artifact / Releases page.
2. Double-click the `.exe` and follow the setup wizard.
3. Keep the option to create a desktop shortcut selected.
4. Launch **SYNC GROW AI** from the desktop or Start Menu. The installer launches the app after setup.
5. Uninstall through Windows **Settings → Apps → Installed apps**.

The installer is built on a real Windows runner by `.github/workflows/windows-installer.yml`. The workflow installs dependencies, runs the full regression suite, builds the NSIS installer, verifies that an `.exe` exists, and publishes it as a downloadable build artifact.

**Release status:** the source repository must be connected to GitHub and the Windows workflow must complete successfully before an installer can be distributed. Unsigned builds may show Microsoft SmartScreen warnings; production commercial distribution should use an Authenticode code-signing certificate.

## Developer-only source setup

The batch files `SETUP_WINDOWS.bat`, `RUN_WINDOWS.bat`, and `BUILD_INSTALLER.bat` are development/maintenance tools. They are not the intended customer installation experience. Developers can use `npm install`, `npm run check`, `npm start`, and `npm run dist` from the project directory.

## v0.68.0 — OMEGA Asset Lifecycle & Storage Intelligence 2.0

- Added local asset lifecycle inspection with original-to-derivative lineage, export profile metadata, and searchable dashboard rows.
- Added detection of missing files, orphaned calendar links, and shared filesystem paths.
- Added cleanup review candidates only; no file deletion, movement, overwrite, or unlink action is automated.
- Added automated lifecycle inspection tests.
- Limitations: orphan status is based on local calendar draft references; external uses and backups are not inspected.


## OMEGA Self-Inspection (v0.31.0)

The System Health Center includes a read-only source audit for source inventory, IPC/preload channel parity, and core UI route wiring. Findings are stored locally. Patch plans are proposals only; no code is automatically changed. Static checks do not prove runtime correctness.

# SYNC GROW AI — Windows Creator Edition 0.7.0

A local-first Windows desktop workspace for creator research, AI-assisted scripting, local video formatting, review-gated publishing preparation and public tool discovery.

## What's new in 0.6.0

- Your supplied 4096×4096 logo is now the in-app brand asset and multi-resolution Windows `.ico`.
- Electron Builder is configured to use the logo for the app, desktop shortcut, Start Menu shortcut, installer and uninstaller.
- Remotion, React and Remotion CLI are included in the Node toolchain, with a starter 1080×1920 composition under `video-engine/remotion`.
- Added an optional Windows media-stack installer for an isolated Python environment, yt-dlp, WhisperX and HyperFrames CLI.
- Added third-party notices and licensing cautions for commercial redistribution.
- Preserved the existing FFmpeg vertical-video render flow, Metricool connection and explicit approval gate, seven workflow agents and Learning Lab.

## Windows 11 — customer installation

**The customer release is a Windows installer (`SYNC-GROW-AI-Setup-<version>-x64.exe`), not a source ZIP.** A customer should not need Node.js, npm, a terminal, `SETUP_WINDOWS.bat`, or `RUN_WINDOWS.bat`.

1. Download the Windows x64 installer from the project's GitHub Actions artifact / Releases page.
2. Double-click the `.exe` and follow the setup wizard.
3. Keep the option to create a desktop shortcut selected.
4. Launch **SYNC GROW AI** from the desktop or Start Menu. The installer launches the app after setup.
5. Uninstall through Windows **Settings → Apps → Installed apps**.

The installer is built on a real Windows runner by `.github/workflows/windows-installer.yml`. The workflow installs dependencies, runs the full regression suite, builds the NSIS installer, verifies that an `.exe` exists, and publishes it as a downloadable build artifact.

**Release status:** the source repository must be connected to GitHub and the Windows workflow must complete successfully before an installer can be distributed. Unsigned builds may show Microsoft SmartScreen warnings; production commercial distribution should use an Authenticode code-signing certificate.

## Developer-only source setup

The batch files `SETUP_WINDOWS.bat`, `RUN_WINDOWS.bat`, and `BUILD_INSTALLER.bat` are development/maintenance tools. They are not the intended customer installation experience. Developers can use `npm install`, `npm run check`, `npm start`, and `npm run dist` from the project directory.

## Logo and desktop icon

The original uploaded logo is retained as `assets/sync-grow-ai-logo.png` and `assets/sync-grow-ai.ico`. Electron Builder uses the `.ico` for the installed app and shortcuts. Windows may cache old shortcut icons; uninstall the previous build and install the new one if the old icon remains.

## Video toolchain

- **FFmpeg / FFprobe:** bundled through `ffmpeg-static` and `ffprobe-static`; used for vertical H.264 MP4 conversion and audio mixing.
- **Remotion:** installed through npm with React and the CLI. A starter composition is included under `video-engine/remotion`.
- **HyperFrames:** invoked through `npx` so it can run in npm's package cache without a global install.
- **yt-dlp:** installed into `runtime\media-venv`; use only for media you own or have permission to download.
- **WhisperX:** attempted in the same isolated Python environment for speech-to-text, alignment and diarization. Its dependencies and model weights are large and may require separate setup or compatible hardware.

OpenMontage is installed separately into the app. The OpenMontageInc/OpenMontage project surfaced during research is AGPL-3.0; incorporating it into a proprietary commercial desktop application can create source-disclosure obligations. Review its exact license and seek legal advice before adopting it. Third-party terms are summarized in `THIRD_PARTY_NOTICES.md`.

## Metricool

Metricool is a hosted service, not a library to install inside the desktop app. The app connects to Metricool's REST API. Metricool currently documents API access for Advanced and Custom plans. You need an API token, user ID and brand/blog ID from your Metricool account. The app requires an explicit approval action before sending a Reel to Metricool. Instagram scheduling also needs a stable public HTTPS video URL. See the official [Metricool API guide](https://help.metricool.com/basic-guide-for-api-integration-r97af).

## AI setup

Add your OpenAI API key in Settings. API usage is billed separately by the provider. Secrets are stored through Electron `safeStorage` when Windows secure storage is available. Never paste passwords or API keys into support chats or screenshots.

## Central Brain 2.0 and specialist memory

Each agent has its own bounded memory and run history. On each task, it receives its own recent notes and shared Central Brain context, then writes a result summary back to memory. See `AGENT_MEMORY_DESIGN.md`. Agents do not silently change their own code or install unknown repositories.

## Continuous learning and safety

Learning Lab discovers public repositories, packages, discussions and models. It does not silently execute arbitrary GitHub code, change dependencies or self-update the application. This is intentional: a truly safe self-updater needs signed releases, dependency/license review, sandbox tests, rollback and explicit approval.

The app runs locally and does not continue when Windows is shut down or the app is closed. For 24/7 work, a separately managed cloud worker is required.

## Checks and build

- `npm run check` — syntax and project smoke checks.
- `npm start` — launch in development.
- `npm run remotion:studio` — open the starter composition in Remotion Studio.
- `npm run remotion:render` — render the starter composition to `output\creator-reel.mp4`.
- `npm run dist` — build the Windows NSIS installer (run on Windows).

## Commercial distribution

This is a development build, not a certified bug-free commercial release. Before selling it, review every third-party license, provide required notices, obtain any required commercial licenses (including Remotion where applicable), code-sign the installer, publish a privacy policy, test Windows 10/11 clean installs and updates, and provide a support/rollback process.


## Autopilot Studio (v0.8)
Open **Autopilot Studio** in the left navigation, enter a topic, choose a language and audience, optionally attach voiceover/music, then select **Generate Script + Render MP4**. The workflow requires an OpenAI API key and FFmpeg. It creates an original scene plan and a text-led 1080x1920 H.264 MP4 in your Windows Videos\SYNC GROW AI\Generated folder. A draft with the MP4 path, script, caption and hashtags is added to the local Approval Queue. It never publishes automatically.

This initial renderer produces animated text-card videos. It does not synthesize footage, create stock B-roll or generate speech. Provide a recorded voiceover if you want narration in the exported file. Confirm factual claims and inspect the rendered video before approving it.


### Seven-agent orchestration
The production pipeline calls the seven specialist roles sequentially (research, analyst, script, video, SEO, scheduler, performance). Each role receives its own recent bounded memory plus cached public discovery notes. The Research Agent is explicitly instructed not to pretend it performed live Google or Instagram research; cached discoveries are leads and facts still require verification. Each successful run updates the seven local memories. The Scheduler Agent prepares an approval-only proposal; no publishing action is called.

### Renderer validation
The MP4 renderer uses FFmpeg drawtext to create animated-timing text cards with a 1080×1920, 30fps H.264 output. The optional user-selected voiceover and background music are mixed when both are supplied. The video is text-led; it does not create generated footage, stock clips, or AI speech. Inspect the output before approval.


## v0.9 AI Creator OS modules
- **AI voiceover:** generates narration from the approved script through the OpenAI Speech API. The UI must disclose that the narration is AI-generated. Voice quality and accent vary by language.
- **Automatic captions:** transcribes generated narration and creates timed SRT captions, then burns them into the final MP4. Transcription accuracy must be checked, especially for Hinglish and technical names.
- **Stock B-roll:** optional Pexels API key enables portrait stock-footage search per scene. Contributor credits are written to `broll-credits.txt`. Without a Pexels key, the renderer uses its own animated motion-card background.
- **Motion graphics:** sequential scene clips, timed headline/body overlays, fade transitions, brand bar, subtitle burn-in and audio mixing.
- **AI source-video review:** local FFmpeg extracts audio and three sampled frames. The extracted audio and frames are sent to the configured OpenAI API for transcript-based and visual editorial analysis; the original source file remains local. This is sampled-frame review, not full-frame video understanding.
- **Community Inbox:** uses Meta Graph API to fetch recent media and comments for a connected Instagram Professional account. AI classifies sentiment, intent and risk and drafts replies. Public replies require an explicit click and confirmation. Meta permissions/App Review are controlled by Meta and are not bypassed by the app.
- **No autonomous account access:** the app cannot see private Instagram activity, receive real-time updates, or publish/reply until a valid Meta connection, permissions and optional webhook infrastructure are configured.

### External API and licensing notes
OpenAI Speech and transcription API models have published deprecation dates; keep these model IDs isolated in `src/pipeline.js` and update them against the current official API docs before their retirement. Pexels API use is subject to Pexels terms and rate limits. Users are responsible for reviewing stock-asset licensing, commercial-use terms and attribution. Do not use generated voice to impersonate a real person without permission.


**AI voice disclosure:** Any AI-generated narration should be clearly labelled as AI-generated when published. Built-in voices are synthetic and should not be presented as a real person's voice. Current OpenAI Speech model integration uses `gpt-4o-mini-tts`, which is scheduled for retirement on 2027-01-06; update the speech adapter before that date using the current OpenAI Realtime speech workflow. Current `whisper-1` timestamp integration is scheduled for retirement on 2027-02-26; update the transcription adapter before that date. See the official OpenAI Speech and Speech-to-Text migration guides.


## Central Brain graph workflows (v0.10.0)

The Central Brain supports validated DAG workflows with dependency-aware execution, persisted node checkpoints, bounded retries and resume after failures. Use the Graph Workflow Runner on the Central Brain page to run a research → analysis → script workflow. Runs perform private AI reasoning and local persistence only; publishing, public replies and dependency installation remain behind explicit approval.

### Phase 3 memory layer (v0.11.0)
Central Brain stores bounded local semantic-style memories in the workspace database. Retrieval uses normalized term overlap, tag matching and recency weighting; it does not call an external embedding API. Agent observations are indexed automatically. Users can search and add durable insights from the Central Brain page. This is a lightweight local retrieval baseline, not a vector database or model-generated embedding system.

### Competitor Intelligence (v0.12.0)
The Competitor Intelligence page stores public profile links and content observations that you enter manually or from authorized exports. It aggregates topic frequency and observed engagement from those supplied samples. It does **not** scrape competitor accounts, log in to third-party accounts, or guarantee live metrics or future performance. Always retain source URLs and dates and create original content.


### Content Strategy Lab (v0.13.0)

- Builds evidence-led content opportunities from locally stored competitor observations.
- Combines saved workspace drafts and audience-related Central Brain memories.
- Produces an editable seven-day editorial plan with topic, hook, format and creative angle.
- Stores strategy history locally and keeps public publishing behind existing approval controls.
- Opportunity scores are relative descriptive signals, not forecasts; source observations are user-entered or imported with authorization.


### Content QA Studio (v0.14.0)

Phase 6 adds a structured content package workflow: hook variations, script, scene storyboard, caption, hashtags, thumbnail creative brief, factual-claim verification checklist and heuristic editorial quality review. With an OpenAI key, the package is generated through the configured chat model; without a key, a clearly-labelled local starter template is used. The QA score is not a factual accuracy guarantee. Factual claims require human verification against reliable sources. Packages can be sent to the existing local approval queue; nothing is publicly published automatically.


### Video Production Engine (v0.15.0)

The local Video Production Lab supports vertical 9:16, landscape 16:9 and square 1:1 exports, with Full HD or standard-size output and balanced, high-quality or compact H.264 presets. After rendering, FFprobe validates the MP4 stream, dimensions and duration. A representative JPEG frame is extracted beside the export when FFmpeg supports it. Exports remain local under the user's Videos/SYNC GROW AI folder. The Remotion composition in `video-engine/remotion` remains a developer-facing template and is not represented as the Electron editor's active rendering backend.

Run `npm run media:check` to test format profiles, filters and duration bounds.

### Phase 8 publishing
The approval queue can submit a user-approved post to the connected Metricool brand for Instagram, Facebook, TikTok, YouTube or LinkedIn scheduling, where the provider account and platform support the requested media format. The user must confirm the destination, media type, public HTTPS media URL and future India-time schedule. Scheduling is blocked for drafts outside the approval states and for posts already marked scheduled. This is provider-mediated scheduling, not a direct native OAuth integration for each social network. Provider acceptance does not guarantee platform publication; check the connected Metricool account for final delivery status.

### Phase 9 — Performance Intelligence
The Analytics page accepts performance snapshots from native platform analytics or authorized exports. Records are stored locally, associated with an existing workspace post, and summarized by platform and content. Engagement rate is calculated as likes + comments + shares + saves divided by reach (views are used only when reach is zero). Recommendations are rule-based heuristics, not predictions. This release does not claim automatic live platform Insights synchronization.

### System Health Center (v0.18.0)
Open **System Health Center** from the sidebar to run local workspace/runtime checks, a bounded JSON micro-benchmark, and metadata-only dependency review. Registry results are advisory and require manual changelog, compatibility and security review. The review controls never install packages or modify production files.

## Multi-Agent Operations (0.20.0)
The Central Brain registers 17 specialist agents and supports bounded parallel execution for independent DAG nodes. The Agents page includes Emergency Stop and Resume controls. Stop is cooperative: active network requests may finish before the next safe checkpoint, and already-submitted external actions cannot be undone. Public actions and production changes still require explicit approval.


### Workflow Builder (v0.20.0)
Open **Workflow Builder** to choose a starter template, edit its graph definition, preview dependency ordering, save it to the local workflow library and execute/resume it through the existing checkpointed Central Brain runner. Workflows support up to 32 nodes and the configured concurrency cap. This release uses an editable graph definition and vertical dependency preview rather than drag-and-drop. Conditional routing is not yet supported. Workflow tasks do not publish content or send public replies.

## Native Social Connector Foundation (0.21.0)

The Settings & Connections page now includes a native social connector registry for YouTube, TikTok, Instagram, Facebook Pages and LinkedIn. YouTube and TikTok support desktop OAuth authorization-code flows with state validation and PKCE; tokens are persisted only through Electron `safeStorage`. Configure your own approved Google Desktop OAuth client and TikTok Login Kit app. TikTok's registered redirect URI must permit the loopback host/port pattern used by desktop apps. Instagram, Facebook Pages and LinkedIn are marked broker-required: a confidential OAuth broker and provider app review are required before enabling those flows. Account linking alone does not publish content. Native publishing and analytics endpoints are not enabled in this release; Metricool and the existing Meta inbox integration are preserved.

### Native social analytics sync (0.22.0)
YouTube channel summary and TikTok recent-video aggregate metrics can be fetched for accounts explicitly connected by the user with the configured OAuth app. Open **Settings & Connections → Native Social Account Connections → Sync analytics**. This is read-only and depends on provider app approval, account eligibility and granted scopes. It is not a replacement for complete platform analytics, does not publish content, and does not enable Instagram/Facebook/LinkedIn OAuth. Token refresh is attempted when an OAuth refresh token exists; providers may require renewed consent.


## OMEGA X Intelligence Foundation (0.23.0)
The OMEGA X Lab adds aggregate audience segments, creative concept variation, editorial attention scoring, evidence-labelled decision review, experiment tracking, a capacity-aware 30-day plan and local cycle reports. These features use supplied/local data and explicitly distinguish heuristics from measured analytics. Existing Central Brain workflows and social integrations remain in place.


## OMEGA X Agent Contracts & Memory Governance (0.24.0)

This additive increment exposes a versioned contract for each of the 17 registered agents, validates single-agent task requests and blocks new agent runs while Emergency Stop is active. Semantic memory records now carry source, confidence, relevance, expiry and review metadata; expired records are excluded from retrieval. Older records remain readable. Run `npm run check` for the full local validation suite. These contracts are governance metadata and validation—not a claim that every existing connector action is universally mediated by a single policy layer.


## OMEGA X v0.25.0 — Live Agent Debate
The OMEGA X Lab now offers an optional live Central Brain debate. The Analyst, Fact Checking and Audience agents independently review a user-supplied decision and evidence, then the Analyst produces a synthesis with consensus, minority opinion, evidence gaps and next steps. The existing quick rule-based review remains available. Live debate requires an OpenAI API key, checks Emergency Stop between calls, stores completed reviews in local OMEGA decision history and specialist memory, and does not publish or send external messages. No numerical confidence score is fabricated.


## OMEGA Memory 2.0 (v0.26.0)

The Central Brain memory store now migrates legacy records without deleting them and tracks provenance, confidence, relevance, scope, outcome, expiry, review state and supersession. Agents retrieve memories using their current task query. Memory governance supports explicit keep, needs-review, archive and supersede operations; it does not silently erase learning.

## OMEGA Retention Intelligence (v0.27.0)
Analytics now accepts optional video duration and reported completion rate. Retention analysis uses supplied average watch time weighted by views and clearly identifies missing duration data. Content outcome evidence compares draft keywords with historical posts on the selected platform; it requires at least five usable metric records and reports descriptive comparisons only, not a success probability or viral forecast.


## OMEGA Autonomous Growth Loop 2.0 (v0.28.0)

The supervised growth loop tracks eight stages: Research, Strategy, Content Creation, Quality & Fact-check, Human Approval, Publishing Hand-off, Analytics Review and Learning. Operational stages require a short evidence/outcome note. Approval and publishing hand-off require explicit user confirmation. The hand-off stage does not publish or contact external services; it records readiness only. Emergency Stop blocks new runs and stage advancement.


### OMEGA Tool Discovery & Marketplace (v0.29.0)
The local marketplace catalogs built-in capabilities, accepts metadata-only tool candidates for manual review, records review/audit history, and supports reference-only attachments for supported built-ins. Candidate approval does not execute code. User-submitted integrations require a separate engineering/security implementation before execution can be enabled.


## v0.31.0 — OMEGA Command Center
A unified navigation and operational overview page summarizes local workspace records and links to existing modules. It does not claim live agent telemetry or change external-action approval gates.

### v0.33.0 Competitor Intelligence 2.0
The Competitor Intelligence page now includes opportunity research and a transparent topic-overlap signal using only user-supplied public observations. It does not scrape competitor accounts, claim live trends, predict virality, or provide plagiarism detection.


### v0.34.0 Creative Production 2.0
Build a saved production plan from any generated content package, including a timed storyboard, shot list, hook review, editing guidance, platform framing notes and a human QA checklist. Heuristic scores are not performance predictions.


### v0.35.0 Multi-Platform Content Adaptation 2.0
- Create separate editorial variants for Instagram Reels, YouTube Shorts, TikTok and LinkedIn from a saved content package.
- Platform-specific format, duration guidance, hook framing, caption approach, pacing notes and human QA checklist.
- Original package is not overwritten; adaptations remain draft-only and are never automatically scheduled or published.
- These are structured editorial adaptations, not guaranteed platform-native AI rewrites or performance predictions.

### Community Management 2.0
Community Inbox supports priority triage, manual-review holds for high-risk and suspected-spam comments, editable local reply drafts, and a local reply audit trail. Instagram fetching still requires a configured Meta Professional account and appropriate permissions. Replies are sent only after an explicit user confirmation. This release does not provide real-time webhooks or cross-platform inbox aggregation.


## OMEGA Operations Governance 2.0 (v0.37.0)
The AI Agents page includes manual/supervised/bounded autonomy modes, approval request tracking, policy rollback checkpoints, and an audit trail. Public Instagram replies and Metricool scheduling continue to require explicit approval and are blocked while Emergency Stop is active. Rollback restores the saved operations policy (autonomy, concurrency and policy metadata); it does not undo external actions or revert application source code.


## OMEGA Unified Intelligence & Operations Dashboard 2.0 (v0.38.0)
The OMEGA Command Center now offers an on-demand status snapshot from the existing local Operations, Social Connector and Central Brain APIs. It displays Emergency Stop and autonomy policy, pending approvals, registered agents, provider connection metadata, recorded agent runs and recent governance events. This is a user-triggered snapshot rather than continuous telemetry; registered agents and historical run counts are not claims of current live execution. No new dependencies or external actions were added.


### Scheduled Operations 2.0 (v0.39.0)
Create local one-time or recurring reminders for performance reviews, research reviews and growth check-ins. Due status is calculated when the Scheduled Operations page is opened/refreshed. This is not a background scheduler and does not run agents or trigger external actions.

### Background reminders (v0.40.0)
When the desktop app is running, local scheduled reminders are checked every 30 seconds. Due and overdue reminders can produce native Windows desktop notifications. Notifications are claimed once per due timestamp and a notification click opens Scheduled Operations. This is not an always-on Windows service: reminders are not delivered while the app is fully closed. It does not run agents, fetch research, publish content, or send replies.


### v0.41.0 - Supervised Agent Task Scheduler
Scheduled private-agent tasks can be configured on a one-time or recurring basis. When due, they are placed in a local approval queue. A user must explicitly approve and manually run each task. Execution requires a configured OpenAI API key, checks Emergency Stop, and is restricted to private analysis; it cannot publish posts, schedule social content, or send community replies.


### OMEGA Live Evidence Engine (v0.43.0)
Research Lab can retrieve public RSS/Atom feed metadata using Google News RSS or a supplied HTTPS feed. Results are stored as unverified source leads with titles, links, publishers, and publication dates where provided. Review status records human inspection but does not certify factual correctness. Feed retrieval rejects local/private network targets, IP-literal hosts, non-HTTPS URLs, redirects, oversized responses, and slow requests. No private social scraping or automatic publication is performed.


### OMEGA Evidence-to-Content Intelligence (v0.44.0)
The supervised research-to-content pipeline can attach up to eight saved RSS/Atom source leads whose titles/snippets overlap with the topic. Research and fact-check stages receive source IDs, publisher/date metadata, links and feed snippets, and are instructed to flag conflicting, stale, undated and unsupported claims. Generated content packages retain the source list and show original links. This is topic-keyword matching, not semantic retrieval; RSS metadata/snippets do not prove article claims. Open and inspect original sources and complete human fact-checking before approval.

### OMEGA Multi-Source Verification & Claim Ledger (v0.45.0)
Record individual factual claims in Research Lab, link them to saved RSS evidence IDs, document supporting or conflicting notes, and track explicit human review decisions. A claim cannot be marked verified without at least one linked evidence record. Linking a source does not itself prove a claim; inspect the original source before making a decision. Claim ledger changes are paused while Emergency Stop is active.


### OMEGA Evidence Graph & Knowledge Intelligence (v0.46.0)

The Research Lab can build a read-only relationship view across locally saved RSS source leads, claim-ledger entries, and content packages. It reports linked relationships, isolated records, unlinked sources, disputed claims, and claims marked verified by a human reviewer. A graph edge means only that records are associated in local data; it is not proof of factual support or source reliability.

### v0.48.0 Adaptive Learning & Outcome Intelligence
The Analytics page includes an exploratory outcome-learning panel. It derives keyword associations from manually supplied performance records, requires at least three distinct posts per platform, and labels evidence limitations. Insights remain pending until human review; only explicitly accepted insights are stored in Central Brain memory. This is descriptive analysis, not causal inference or a performance forecast.


### OMEGA Adaptive Content Strategy & Experiment Intelligence 2.0 (v0.49.0)
Create supervised A/B content experiments, record manually supplied platform metrics for each variant, compare observed engagement, and save a human decision. Comparisons are descriptive only; distribution, audience, timing and exposure can confound outcomes. No automatic winner or statistical significance is inferred.


### OMEGA Experiment-to-Strategy Learning Loop 2.0 (v0.50.0)

Converts reviewed A/B experiment decisions into pending strategy learning records. Operators can accept, reject, or request more data. Accepted learnings are written to Central Brain memory with source experiment IDs and explicit non-causal limitations. This is a human-reviewed record workflow, not automated strategy optimization or a statistical significance engine.


### OMEGA Strategy-to-Execution Planner 2.0 (v0.51.0)

Creates a reviewable 7-day content-plan draft from a human-accepted experiment learning. Each plan contains three suggested content ideas and retains source learning/experiment IDs. Human approval marks the plan as an approved draft only; it does not schedule or publish content. Suggestions are heuristic and are not performance guarantees.

### OMEGA Content Calendar Integration & Approval Workflow 2.0 (v0.52.0)
Approved Strategy-to-Execution plans can now be transferred into the existing Content Calendar as local draft entries. The bridge preserves source plan, learning and experiment references, platform and suggested target dates, and prevents duplicate insertion per plan idea. Only approved plans can be transferred. A calendar target date is not a platform schedule and does not publish content; the existing approval and publishing workflow remains separate.

### v0.53.0 — Calendar Intelligence & Content Readiness
The Content Calendar now provides weekly/monthly groupings, per-draft readiness checks (caption, script/outline, creative asset reference, target date and supported platform), duplicate-title hints, and same-platform/date conflict warnings. These are local editorial checks only; calendar dates remain targets and do not schedule or publish posts.

### v0.54.0 — Production Asset Manager
The Content Calendar now includes OMEGA Production Asset Manager 2.0. Attach local images, thumbnails, videos and audio to a calendar draft, inspect linked assets, reveal a selected file in its folder, or unlink it. The app stores file references and metadata only; it does not copy or upload media. Moving or deleting an original file can make its reference unavailable, which is shown as a missing asset.

### v0.55.0 Creative Asset Intelligence
Content Calendar asset entries now include an optional Validate action. It reads supported image dimensions locally and uses FFprobe when available for supported video/audio metadata. Aspect-ratio results are advisory placement guidance, not guaranteed platform acceptance. No asset is modified or uploaded.

### v0.56.0 Creative Asset Optimization
The Production Asset Manager can create separate WebP image and H.264/AAC MP4 video derivatives when the packaged FFmpeg binary is available. It does not overwrite originals. Optimization is manual and confirmation-gated; GIF/audio optimization and Windows runtime validation are not included in this release.


### v0.57.0 Smart Creative Export Profiles
- Adds platform/placement export profile previews for Instagram, YouTube, TikTok, Facebook and LinkedIn.
- Provides recommended dimensions, aspect ratios, containers, codecs and advisory bitrate/quality values.
- Adds an asset-level Export profile preview in Content Calendar. This is guidance only; it does not transcode, overwrite, schedule or publish files.

### v0.58.0 OMEGA Multi-Platform Batch Export Engine
The Production Asset Manager now supports sequential, profile-aware batch export for compatible local image, thumbnail and video assets. Select one or more profile IDs from the asset's Batch export action. Image derivatives are WebP; video derivatives are MP4 (H.264/AAC). Output dimensions are fitted with padding to preserve the complete source frame. Original files remain untouched, generated derivatives are linked to the same calendar draft, and Emergency Stop is checked between jobs. FFmpeg must be available in the packaged media toolchain. This is a local export workflow only; it does not schedule or publish content.


## v0.59.0 — OMEGA Export Queue, Progress & Recovery Manager 2.0

- Added persistent export queue records, per-profile progress snapshots, pause/resume/cancel controls, retry for interrupted/failed jobs, and startup recovery marking in-flight jobs as interrupted.
- Added queue history and controls to Production Asset Manager.
- Retry restarts the batch from the beginning; previously completed outputs are not automatically reused. A currently executing FFmpeg profile is not interrupted mid-process; controls take effect between profiles.
- Export progress is profile-level, not byte-level FFmpeg progress.

### v0.60.0 — Media Processing Monitor
The Production Asset Manager now includes a read-only resource monitor for system memory, app RSS/heap, CPU load average, workspace-volume free space, export queue counts and recent failed-export diagnostics. Warnings are advisory; automatic resource throttling is not enabled.


### v0.61.0 — Workload Scheduler
The Media Processing Monitor now includes configurable resource guardrails for new batch exports. By default, exports are blocked below 1 GB free workspace disk, at 90% system memory use, or when 10 jobs are already queued. These limits can be adjusted in the monitor. Export processing remains sequential (one active batch); parallel concurrency is deliberately not enabled until validated with Windows stress tests.


### v0.62.0 — Production Reliability & Failure Diagnostics

Export batches now persist profile-level checkpoints, verify output files before linking, and classify common failures with suggested recovery steps. Queue history exposes failed and retryable profile IDs. The existing Retry control still restarts the full batch; targeted per-profile retry and packaged Windows runtime validation remain future work.


### v0.63.0 — OMEGA Intelligent Profile-Level Retry & Recovery 2.0

- Retry only a selected failed profile from the export queue. Successful outputs in the original job remain recorded and are not re-exported.
- Retry jobs retain parent-job linkage, attempt counters, and per-attempt diagnostics.
- Startup recovery records an in-flight profile as interrupted/retryable while preserving completed profile checkpoints.
- Invalid generated outputs are moved to a local quarantine folder when possible.
- All retries pass the existing Emergency Stop and resource admission checks.


### v0.64.0 — Export Audit Trail & Production History

The Production Asset Manager now records local export lifecycle events, profile outcomes, retry lineage, and verified output fingerprints. Audit history is stored separately from the export queue and can be reviewed from the Export audit trail & production history panel. The audit log is local to the workspace and capped at 10,000 events.

### v0.65.0 — Production Analytics & Export Cost Intelligence
The Production Asset Manager now summarizes export history with measured job duration (when start and finish events exist), successful output bytes, verified hash counts, profile-level successes, failures and retry jobs. These are local audit-derived measurements; no cloud billing, CPU-time cost, or unrecorded source-size savings are inferred.

### v0.66.0 — OMEGA Smart Production Optimizer 2.0
- Added full SHA-256 duplicate detection across linked production assets.
- Added missing-asset and optimization-candidate recommendations.
- Added heuristic output-size estimates with explicit assumptions and limitations.
- Exposed a read-only smart optimization report through the desktop preload API.
- Cleanup remains suggestion-only: no asset or source file is automatically deleted.


### v0.67.0 Smart Production Dashboard
Open Content Calendar → Production Asset Manager → OMEGA Smart Production Optimizer. Refresh the report to scan linked assets, review duplicate groups, filter recommendations, and optionally create a separate optimized derivative. The dashboard never automatically deletes files or removes asset links. Size estimates remain heuristic.


## v0.69.0 — OMEGA Storage Governance & Safe Cleanup 2.0

- Added dependency-aware cleanup preview for orphaned asset links.
- Added explicit confirmation before reversible unlink-to-trash.
- Added local trash records and restore action; original files are never deleted or moved.
- Shared file paths are blocked from unlinking to avoid breaking other references.
- Added cleanup actions to the Asset Lifecycle dashboard and audit events.

### Workspace backup & recovery (v0.70.0)
Use Content Calendar → Production Asset Manager → OMEGA Workspace Backup & Disaster Recovery to create, verify, and restore local backups. Backups contain workspace database snapshots and export queue/audit metadata. Credentials/secrets and media source files are intentionally excluded; media references remain local paths. A restore first creates a safety backup and requires restarting the app to reload restored data. Keep a copy of the backup folder on separate storage for protection against device loss.

### Automated workspace backup scheduler (v0.71.0)
- Optional daily or weekly backups, checked at startup and every minute while the desktop app is running.
- Configure cadence and a 5–30 backup retention target in Content Calendar → Production Asset Manager.
- The retention view is preview-only. Older backups are not automatically deleted.
- Backups exclude secrets and source media; keep a separate copy on another drive for device-loss recovery.

### v0.72.0 Backup Notifications & Recovery Readiness
Scheduled backup success/failure can generate desktop notifications. The backup panel reports a local recovery-readiness heuristic based on backup presence, verification history, freshness and scheduler state. Failed operations can be retried manually. Keep an off-device backup; this local score is not a guarantee of recovery.

### v0.73.0 Offsite Backup & Recovery Foundation
- Copy a verified local workspace backup to an existing external folder or mounted drive.
- Verify the copied backup after transfer and compare local/external inventories.
- Restore a selected external backup only after integrity verification; the current workspace is backed up first.
- Conflicting destinations are not overwritten. Cloud-provider synchronization is not included in this version.

### v0.74.0 Cloud Backup Provider Integration Foundation
The workspace backup area now lists Google Drive, Dropbox and OneDrive provider capabilities and setup requirements. The foundation includes OAuth 2.0 PKCE S256 request construction and callback state validation. This release does **not** perform live OAuth, store provider tokens, or upload/download cloud backups; providers remain disconnected until a later release adds provider-specific authorization and transfer flows.

### Google Drive backup (v0.75.0)
Google Drive live connection and backup upload are available from Content Calendar → Production Asset Manager → Workspace Backup & Disaster Recovery. Create a Google Cloud OAuth client for a Desktop app, enable the Google Drive API, then connect using the client ID. OAuth uses PKCE and a loopback callback; refresh credentials are encrypted with Electron safeStorage. Uploads include the verified backup manifest and its listed files in a dedicated `SYNC GROW AI Backups` Drive folder. Cloud inventory currently lists uploaded backup metadata. Dropbox/OneDrive and cloud download/restore are not yet enabled. Each individual backup file is limited to 50 MB for this upload path.


### Google Drive cloud restore (v0.76.0)

From Content Calendar → Production Asset Manager → Workspace Backup & Disaster Recovery, connect Google Drive, open Cloud inventory, and choose **Restore this cloud backup**. The app downloads the selected backup into a staging directory, validates the manifest and SHA-256 hashes, runs the workspace backup verifier, and creates a local safety backup before restoring. Restart the app after a successful restore. Google Drive API access and OAuth consent are required; cloud restore has not been live-tested against a real account in this build environment.

### v0.77.0 Dropbox Cloud Backup
Dropbox can be configured from Workspace Backup & Disaster Recovery. Create a Dropbox app, enable `files.content.read` and `files.content.write`, configure OAuth redirect support, then connect using the Dropbox App key. SYNC GROW AI stores refresh credentials with Electron `safeStorage`, uploads verified local workspace backups, lists cloud backups, and downloads/restores only after workspace manifest and per-file SHA-256 verification. Live account authorization requires user-provided Dropbox app configuration; this environment does not validate a real Dropbox account.


## OneDrive backups (v0.78.0)
Configure a Microsoft Entra application for public-client/native authorization, localhost redirect, and delegated `Files.ReadWrite.AppFolder` plus `User.Read` permissions. Connect OneDrive in Workspace Backup & Disaster Recovery. Backups are stored in the app-specific OneDrive folder. Uploads and restores require a live Microsoft account and were not live-tested in this build environment.


### Unified Cloud Backup Control Center (v0.79.0)
From Content Calendar → Production Asset Manager → Workspace Backup & Disaster Recovery, use **Unified Cloud Backup Control Center 2.0** to review connected providers, choose a local verified backup, and replicate it sequentially to one or more connected providers. Each provider upload independently validates the local backup. Results are reported per provider; partial success is possible and failed providers can be retried by selecting them again. **Compare inventories** groups cloud backup IDs across connected providers. This is an ID/metadata comparison, not proof that remote bytes are identical. Disconnected providers are not queried. No new cloud provider credentials or live account access are required beyond the existing provider setup.


### Cloud Backup Automation & Intelligent Replication (v0.80.0)

Configure daily or weekly replication to selected connected cloud providers from the Unified Cloud Backup Control Center. Runs create a fresh local backup, verify it, then upload sequentially with bounded retries and per-provider status. Failed providers can be retried against the same local backup. Scheduling is active only while the desktop app is open; uploads can partially succeed. No automatic cloud retention deletion is performed.

### Cloud Replication Intelligence & Disaster Recovery Monitor (v0.81.0)

The unified cloud backup panel can perform an on-demand inventory probe against selected providers using existing account connections. It reports provider reachability, inventory counts and reported storage, whether the latest replicated backup appears in each provider inventory, freshness, and a heuristic readiness score with recommendations. Probes are on demand (not a background outage monitor). Inventory presence does not prove remote bytes are intact; use provider restore verification before relying on a backup.


### Intelligent Cloud Failover & Recovery Planner (v0.82.0)

- Builds a recovery plan from a recently probed provider inventory and a verified local workspace backup.
- Identifies missing replicas on connected/reachable selected providers and ranks available restore sources.
- Provides a side-effect-free simulation and requires explicit approval before executing listed replication uploads.
- Plans expire after 30 minutes; provider probes must be newer than 15 minutes.
- Restore-source ranking is advisory and does not itself perform a restore.


### Cloud Recovery Verification & Safe Restore (v0.83.0)
- Verify a selected Google Drive, Dropbox or OneDrive backup by downloading it into an isolated staging directory and checking the manifest, file sizes, SHA-256 hashes and workspace JSON before any restore.
- Verified staging expires after 20 minutes and is bound to the selected provider and backup ID. Restore requires a separate explicit approval.
- Restore creates a pre-restore safety backup, re-verifies staged content immediately before applying it, and attempts rollback if a file replacement fails.
- Cloud recovery verification and restore outcomes are recorded in local replication history. Provider availability and cloud account operations still require live credentials and network access.


## v0.84.0 — Disaster Recovery Drill & Workspace Consistency Auditor
- Open Content Calendar → Production Asset Manager → Workspace Backup & Disaster Recovery.
- In the OMEGA Disaster Recovery Drill panel, enter a local backup ID and run the isolated drill.
- The drill copies the backup to a dedicated temporary test area, validates manifest-listed file sizes and SHA-256 hashes, parses workspace JSON, and checks recognized data container shapes.
- It does not restore, overwrite, or intentionally modify the production workspace. A before/after workspace database hash guard is also applied.
- Media source files are excluded from workspace backups; the drill can count recognized media references but does not confirm those files exist.


## v0.85.0 Recovery Reliability Intelligence

Run `node scripts/backup-reliability-intelligence-check.js` to validate comparative backup scoring, drill history, metadata checks, and certification JSON export. The module is available as `require('./src/backup-reliability-intelligence')`; call `analyze(backupRoot, drillRoot, options)` and `exportCertification(result, destination)`. The score is an evidence-based readiness indicator, not a full Electron boot or media recovery certification.
