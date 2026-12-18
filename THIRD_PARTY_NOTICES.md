# Third-party software and license notes

SYNC GROW AI downloads or uses third-party tools separately. Their licenses remain applicable; review current upstream terms before redistribution or commercial resale.

| Component | Purpose | License / note |
|---|---|---|
| Electron | Windows desktop runtime | MIT; Electron and Chromium increase installer size substantially. |
| FFmpeg | Media processing | Primarily LGPL-2.1+, with optional GPL components. This project uses the npm `ffmpeg-static` distribution; verify the exact binary build and include its notices when distributing. |
| yt-dlp | Download authorized media sources | Upstream source is Unlicense; some bundled executable builds include GPLv3+ components. Use only for content you own or are authorized to download. |
| WhisperX | Speech recognition, alignment and diarization | BSD-2-Clause; model weights and downstream components may have separate terms. |
| Remotion | Programmatic React video rendering | Special license: individual/small-team free eligibility and company license rules apply. Do not assume unrestricted commercial redistribution. |
| HyperFrames | HTML/CSS/GSAP motion graphics | Apache-2.0 for the current npm package; preserve upstream notices. |
| OpenMontage | AI video production orchestration | Installed as a separate, unmodified checkout under `runtime/OpenMontage`. Upstream AGPL-3.0 applies. Keep license/notices; modified copies and network interaction can trigger corresponding-source obligations. See `OPENMONTAGE_AGPL_NOTICE.md`. |

The software does not silently install or execute arbitrary GitHub repositories. Optional tools are installed into an isolated local environment and can be removed without altering the desktop app.
