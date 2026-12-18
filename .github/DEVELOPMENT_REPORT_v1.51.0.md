# SYNC GROW AI v1.51.0 Development Report

## Milestone
Revision Investigation Evidence Bundles

## Delivered
- Bounded ancestry tracing for a selected preset revision.
- Explicit unresolved-parent reporting and cycle detection.
- Exportable JSON investigation bundle containing active filters, findings, bounded graph metadata and optional ancestry trace.
- Export excludes full snapshot payloads and automation values.

## Safety
- Read-only diagnostics only; no repair, restore, merge or cleanup.
- Ancestry uses only recorded parent revision IDs; missing parents remain unresolved.
- Traversal is bounded to 500 nodes maximum (default 100 for selected ancestry).

## Validation
- Focused investigation report test added to `npm run check`.
- Full project regression suite results are recorded in the release summary.

## Limitations
- Report contains local revision metadata, not live cloud graph data.
- Existing FNV-1a snapshot digest limitations remain unchanged.
- Windows GUI acceptance and NSIS installer build are not included.
