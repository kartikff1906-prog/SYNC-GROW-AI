'use strict';

const PRESETS = Object.freeze({
  balanced: { label: 'Balanced creator', targetLufs: -16, truePeakDb: -1.0, compression: 'light' },
  podcast: { label: 'Podcast voice', targetLufs: -16, truePeakDb: -1.0, compression: 'medium' },
  social: { label: 'Social video', targetLufs: -14, truePeakDb: -1.0, compression: 'light' },
  cinematic: { label: 'Cinematic dynamic', targetLufs: -18, truePeakDb: -1.5, compression: 'none' },
  custom: { label: 'Custom mastering', targetLufs: -16, truePeakDb: -1.0, compression: 'none' }
});
const clamp = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Number(value))) : fallback;

function normalizeSettings(input = {}) {
  const preset = Object.prototype.hasOwnProperty.call(PRESETS, input.preset) ? input.preset : 'balanced';
  const defaults = PRESETS[preset];
  const target = clamp(input.targetLufs, -24, -9, defaults.targetLufs);
  const truePeak = clamp(input.truePeakDb, -3, -0.3, defaults.truePeakDb);
  const compression = ['none', 'light', 'medium'].includes(input.compression) ? input.compression : defaults.compression;
  return {
    enabled: input.enabled === true,
    preset,
    label: defaults.label,
    targetLufs: Math.round(target),
    truePeakDb: Number(truePeak.toFixed(1)),
    compression
  };
}

function buildMasterFilter(input = {}) {
  const settings = normalizeSettings(input);
  // Keep the historical limiter-only chain unless the user explicitly enables mastering.
  if (!settings.enabled) return 'alimiter=limit=0.95';
  const filters = [];
  if (settings.compression === 'light') filters.push('acompressor=threshold=0.16:ratio=1.7:attack=25:release=220:makeup=1');
  if (settings.compression === 'medium') filters.push('acompressor=threshold=0.12:ratio=2.6:attack=18:release=200:makeup=1.15');
  filters.push(`loudnorm=I=${settings.targetLufs}:TP=${settings.truePeakDb}:LRA=11`);
  const ceiling = Math.pow(10, settings.truePeakDb / 20);
  filters.push(`alimiter=limit=${ceiling.toFixed(4)}`);
  return filters.join(',');
}

function summarizeSettings(input = {}) {
  const settings = normalizeSettings(input);
  return {
    ...settings,
    active: settings.enabled,
    targetDescription: `${settings.targetLufs} LUFS integrated target · ${settings.truePeakDb} dBTP ceiling`,
    processing: settings.enabled ? 'Master loudness normalization, optional dynamics compression and peak limiting.' : 'Mastering disabled; legacy peak limiter remains active.'
  };
}

module.exports = { PRESETS, normalizeSettings, buildMasterFilter, summarizeSettings };
