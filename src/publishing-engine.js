'use strict';
const NETWORKS = Object.freeze({
  instagram: { label: 'Instagram', media: ['reel'], provider: 'instagram' },
  facebook: { label: 'Facebook', media: ['video'], provider: 'facebook' },
  tiktok: { label: 'TikTok', media: ['video'], provider: 'tiktok' },
  youtube: { label: 'YouTube', media: ['short', 'video'], provider: 'youtube' },
  linkedin: { label: 'LinkedIn', media: ['video'], provider: 'linkedin' }
});
function validateSchedule(input, now = Date.now()) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, error: 'Invalid schedule request.' };
  const network = String(input.network || 'instagram').toLowerCase();
  const config = NETWORKS[network];
  if (!config) return { ok: false, error: 'Unsupported platform.' };
  const mediaType = String(input.mediaType || (network === 'instagram' ? 'reel' : 'video')).toLowerCase();
  if (!config.media.includes(mediaType)) return { ok: false, error: `Unsupported ${mediaType} format for ${config.label}.` };
  const mediaUrl = String(input.mediaUrl || '').trim();
  let parsed; try { parsed = new URL(mediaUrl); } catch { return { ok: false, error: 'A public HTTPS media URL is required.' }; }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return { ok: false, error: 'A public HTTPS media URL is required.' };
  const when = new Date(input.dateTime);
  if (!Number.isFinite(when.getTime()) || when.getTime() <= now) return { ok: false, error: 'Choose a valid future publishing date and time.' };
  const local = String(input.dateTimeLocal || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return { ok: false, error: 'Enter the publishing time in YYYY-MM-DDTHH:mm format.' };
  return { ok: true, network, mediaType, config, mediaUrl, when, dateTimeLocal: local, caption: String(input.caption || '').slice(0, 5000) };
}
module.exports = { NETWORKS, validateSchedule };
