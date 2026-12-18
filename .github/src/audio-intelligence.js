'use strict';

function readMetric(log, patterns) {
  const source = String(log || '');
  for (const pattern of patterns) {
    const match = source.match(pattern);
    if (match) {
      const value = Number(match[1]);
      if (Number.isFinite(value)) return value;
    }
  }
  return null;
}

function analyzeAudio({ log = '', hasAudio = true } = {}) {
  if (!hasAudio) return { status: 'unavailable', metrics: {}, checks: [], recommendations: ['No audio stream is available for audio analysis.'], notice: 'Audio metrics require an exported audio stream.' };
  const meanVolume = readMetric(log, [/mean_volume:\s*(-?[\d.]+)\s*dB/i]);
  const maxVolume = readMetric(log, [/max_volume:\s*(-?[\d.]+)\s*dB/i, /Peak level dB:\s*(-?[\d.]+)/i]);
  const rmsLevel = readMetric(log, [/RMS level dB:\s*(-?[\d.]+)/i]);
  const clippedSamples = readMetric(log, [/Number of samples clipped:\s*(\d+)/i]);
  const sampleCount = readMetric(log, [/Number of samples:\s*(\d+)/i]);
  const metrics = { meanVolumeDb: meanVolume, peakVolumeDb: maxVolume, rmsLevelDb: rmsLevel, crestFactorDb: maxVolume !== null && rmsLevel !== null ? Number((maxVolume - rmsLevel).toFixed(2)) : null, clippedSamples, sampleCount };
  const checks = [], recommendations = [];
  const add = (id, label, status, detail) => checks.push({ id, label, status, detail });
  if (meanVolume === null && maxVolume === null && rmsLevel === null) {
    return { status: 'unavailable', metrics, checks: [{ id: 'audio-metrics', label: 'Audio level analysis', status: 'unavailable', detail: 'FFmpeg did not return measurable volume statistics.' }], recommendations: ['Re-run the export with a supported FFmpeg build to collect audio level statistics.'], notice: 'Level readings are technical estimates from FFmpeg filters, not an EBU R128 integrated loudness or true-peak certification.' };
  }
  if (clippedSamples !== null && clippedSamples > 0) recommendations.push(`FFmpeg detected ${clippedSamples} clipped sample(s). Reduce source gain or limiter threshold and re-export.`);
  if (maxVolume !== null && maxVolume > -0.5) recommendations.push('Peak level is very close to digital full scale. Leave additional headroom to reduce clipping risk after platform encoding.');
  if (meanVolume !== null && meanVolume < -30) recommendations.push('Average audio level is very low. Check voice/music gain and confirm the export is not unintentionally quiet.');
  if (meanVolume !== null && meanVolume > -10) recommendations.push('Average audio level is unusually high. Check for harshness, distortion and reduced dynamic range.');
  if (metrics.crestFactorDb !== null && metrics.crestFactorDb > 18) recommendations.push('Large peak-to-RMS difference detected. Listen for inconsistent narration level; gentle compression may help if appropriate.');
  if (!recommendations.length) recommendations.push('No obvious level or clipping concern was detected by these heuristics. Listen to the export on headphones and speakers before publishing.');
  add('mean-volume', 'Mean volume', meanVolume === null ? 'unavailable' : meanVolume < -30 || meanVolume > -10 ? 'warning' : 'pass', meanVolume === null ? 'Not reported' : `${meanVolume.toFixed(1)} dB`);
  add('peak-volume', 'Peak volume', maxVolume === null ? 'unavailable' : maxVolume > -0.5 ? 'warning' : 'pass', maxVolume === null ? 'Not reported' : `${maxVolume.toFixed(1)} dB`);
  add('clipping', 'Clipped samples', clippedSamples === null ? 'unavailable' : clippedSamples > 0 ? 'warning' : 'pass', clippedSamples === null ? 'Not reported by this FFmpeg build' : `${clippedSamples} sample(s) reported`);
  if (metrics.crestFactorDb !== null) add('crest-factor', 'Peak-to-RMS difference', metrics.crestFactorDb > 18 ? 'warning' : 'pass', `${metrics.crestFactorDb.toFixed(1)} dB`);
  const status = checks.some(x => x.status === 'warning') ? 'review' : 'passed';
  return { status, metrics, checks, recommendations, notice: 'FFmpeg level heuristics only: this is not EBU R128 integrated LUFS, true-peak metering, speech intelligibility scoring or subjective listening. Quiet passages and creative dynamics may be intentional.' };
}

module.exports = { analyzeAudio };
