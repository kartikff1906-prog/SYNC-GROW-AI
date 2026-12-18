'use strict';

const PRESETS = Object.freeze({
  light: {
    label: 'Light cleanup',
    description: 'Gentle rumble removal, mild denoise and subtle loudness control.',
    filters: 'highpass=f=75,afftdn=nr=6:nf=-50:tn=1,acompressor=threshold=0.18:ratio=1.6:attack=25:release=220:makeup=1.2,loudnorm=I=-16:TP=-1.5:LRA=11'
  },
  balanced: {
    label: 'Balanced voice',
    description: 'Moderate noise reduction, speech-focused filtering and controlled dynamics.',
    filters: 'highpass=f=85,afftdn=nr=10:nf=-48:tn=1,equalizer=f=2500:t=q:w=1.0:g=1.5,acompressor=threshold=0.14:ratio=2.2:attack=18:release=180:makeup=1.5,loudnorm=I=-16:TP=-1.5:LRA=11'
  },
  studio: {
    label: 'Studio presence',
    description: 'Stronger denoise and presence shaping; listen for artifacts on noisy recordings.',
    filters: 'highpass=f=95,afftdn=nr=14:nf=-45:tn=1,equalizer=f=3000:t=q:w=1.1:g=2.2,acompressor=threshold=0.12:ratio=2.8:attack=12:release=160:makeup=1.8,loudnorm=I=-16:TP=-1.5:LRA=9'
  }
});

function buildEnhancementPlan(preset = 'balanced') {
  const key = String(preset || 'balanced').toLowerCase();
  const selected = PRESETS[key];
  if (!selected) throw new Error('Choose a supported voice enhancement preset.');
  return { preset: key, label: selected.label, description: selected.description, filters: selected.filters, outputExtension: '.m4a', codec: 'aac', bitrate: '192k', sampleRate: 48000 };
}

function summarizeResult({ input, output, preset = 'balanced' } = {}) {
  const plan = buildEnhancementPlan(preset);
  if (typeof input !== 'string' || !input.trim() || typeof output !== 'string' || !output.trim()) throw new Error('Input and output audio paths are required.');
  return { preset: plan.preset, label: plan.label, input, output, codec: plan.codec, bitrate: plan.bitrate, sampleRate: plan.sampleRate, applied: true, originalPreserved: true, notice: 'Enhancement is non-destructive: the source file remains unchanged. Listen to the result before using it in a project.' };
}

module.exports = { PRESETS, buildEnhancementPlan, summarizeResult };
