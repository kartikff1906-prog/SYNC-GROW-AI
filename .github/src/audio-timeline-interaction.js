'use strict';

const TRACKS = new Set(['voice', 'music', 'sfx']);

function snapTime(value, enabled = true, interval = 0.1) {
  const time = Math.max(0, Number(value) || 0);
  if (!enabled) return Number(time.toFixed(3));
  const step = Math.max(0.01, Number(interval) || 0.1);
  return Number((Math.round(time / step) * step).toFixed(3));
}

function moveClip(clip, patch = {}, options = {}) {
  if (!clip || typeof clip !== 'object') throw new TypeError('A clip is required.');
  const duration = Math.max(0.05, Number(clip.durationSeconds) || 0.05);
  const maxDuration = Math.max(duration, Number(options.timelineDuration) || 3600);
  const startSeconds = Math.min(maxDuration, snapTime(patch.startSeconds ?? clip.startSeconds, options.snap !== false, options.snapInterval));
  const next = { ...clip, startSeconds };
  if (TRACKS.has(patch.trackType)) next.trackType = patch.trackType;
  next.durationSeconds = Math.max(0.05, Math.min(duration, maxDuration - startSeconds || 0.05));
  return next;
}

function trimClip(clip, edge, deltaSeconds, options = {}) {
  if (!clip || typeof clip !== 'object') throw new TypeError('A clip is required.');
  const timelineDuration = Math.max(0.05, Number(options.timelineDuration) || 3600);
  const delta = Number(deltaSeconds) || 0;
  const start = Math.max(0, Number(clip.startSeconds) || 0);
  const sourceStart = Math.max(0, Number(clip.sourceStartSeconds) || 0);
  const duration = Math.max(0.05, Number(clip.durationSeconds) || 0.05);
  if (edge === 'right') {
    const nextDuration = snapTime(Math.max(0.05, Math.min(timelineDuration - start, duration + delta)), options.snap !== false, options.snapInterval);
    return { ...clip, durationSeconds: Math.max(0.05, nextDuration) };
  }
  if (edge === 'left') {
    const end = start + duration;
    const nextStart = Math.max(0, Math.min(end - 0.05, snapTime(start + delta, options.snap !== false, options.snapInterval)));
    const applied = nextStart - start;
    return { ...clip, startSeconds: nextStart, sourceStartSeconds: Math.max(0, sourceStart + applied), durationSeconds: Math.max(0.05, end - nextStart) };
  }
  throw new RangeError('Trim edge must be left or right.');
}

module.exports = { snapTime, moveClip, trimClip };
