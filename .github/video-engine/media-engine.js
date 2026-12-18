'use strict';

const FORMATS = Object.freeze({
  portrait: { id: 'portrait', label: 'Vertical 9:16', width: 1080, height: 1920 },
  landscape: { id: 'landscape', label: 'Landscape 16:9', width: 1920, height: 1080 },
  square: { id: 'square', label: 'Square 1:1', width: 1080, height: 1080 }
});
const RESOLUTIONS = Object.freeze({
  standard: { id: 'standard', label: 'Standard', scale: 0.667, crf: 23 },
  full: { id: 'full', label: 'Full HD', scale: 1, crf: 21 }
});
const QUALITY = Object.freeze({
  balanced: { id: 'balanced', label: 'Balanced', crf: 21, preset: 'medium' },
  high: { id: 'high', label: 'High quality', crf: 18, preset: 'slow' },
  compact: { id: 'compact', label: 'Smaller file', crf: 25, preset: 'fast' }
});
function getRenderProfile(input = {}) {
  const format = FORMATS[input.format] || FORMATS.portrait;
  const resolution = RESOLUTIONS[input.resolution] || RESOLUTIONS.full;
  const quality = QUALITY[input.quality] || QUALITY.balanced;
  const width = Math.max(2, Math.round(format.width * resolution.scale / 2) * 2);
  const height = Math.max(2, Math.round(format.height * resolution.scale / 2) * 2);
  return { format: format.id, formatLabel: format.label, width, height, fps: 30, crf: quality.crf, preset: quality.preset, codec: 'h264', container: 'mp4' };
}
function buildVideoFilter(profile) {
  return `scale=${profile.width}:${profile.height}:force_original_aspect_ratio=increase,crop=${profile.width}:${profile.height},fps=${profile.fps},format=yuv420p`;
}
function validateDuration(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 30;
  return Math.max(5, Math.min(180, Math.round(n)));
}
module.exports = { FORMATS, RESOLUTIONS, QUALITY, getRenderProfile, buildVideoFilter, validateDuration };
