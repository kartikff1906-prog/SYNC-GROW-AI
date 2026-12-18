'use strict';
const crypto = require('crypto');
function text(v, max = 2000) { return typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0, max) : ''; }
function seconds(value, fallback = 30) {
  const m = String(value || '').match(/\d+(?:\.\d+)?/);
  const n = m ? Number(m[0]) : fallback;
  return Math.max(5, Math.min(180, Math.round(n)));
}
function splitScenes(scenes, total) {
  const list = Array.isArray(scenes) ? scenes.slice(0, 12) : [];
  if (!list.length) return [{ time: '0–3s', start: 0, end: 3, visual: 'Direct-to-camera hook', voiceover: '', onScreenText: 'Opening hook' }];
  const weights = list.map((s, i) => i === 0 ? 1.2 : i === list.length - 1 ? 0.8 : 1);
  const sum = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;
  return list.map((s, i) => {
    const start = cursor;
    const duration = i === list.length - 1 ? total - cursor : Math.max(1, Math.round(total * weights[i] / sum));
    cursor = Math.min(total, start + duration);
    return { index: i + 1, start, end: cursor, time: `${start}–${cursor}s`, visual: text(s.visual, 500), voiceover: text(s.voiceover, 1200), onScreenText: text(s.onScreenText, 180), purpose: i === 0 ? 'Hook' : i === list.length - 1 ? 'Payoff / CTA' : 'Value delivery' };
  });
}
function hookReview(pkg) {
  const hooks = [text(pkg.hook, 500), ...(Array.isArray(pkg.hookVariants) ? pkg.hookVariants : []).map(x => text(x, 500))].filter(Boolean);
  const unique = [...new Set(hooks)].slice(0, 8);
  return unique.map((hook, i) => {
    const words = hook.split(/\s+/).filter(Boolean).length;
    const hasQuestion = /\?|क्यों|कैसे|क्या|why|how/i.test(hook);
    const hasSpecificity = /\d|step|तरीका|workflow|example|गलती|mistake/i.test(hook);
    const lengthScore = words >= 4 && words <= 13 ? 35 : words <= 18 ? 22 : 10;
    const score = Math.min(100, lengthScore + (hasQuestion ? 20 : 0) + (hasSpecificity ? 20 : 0) + (/[.!?]$/.test(hook) ? 5 : 0) + (i === 0 ? 5 : 0));
    return { hook, score, wordCount: words, rationale: `${hasQuestion ? 'Question/open loop' : 'Direct statement'} · ${hasSpecificity ? 'specificity signal' : 'could use a more concrete detail'} · editorial heuristic only` };
  }).sort((a, b) => b.score - a.score);
}
function buildProductionPlan(pkg, options = {}) {
  if (!pkg || typeof pkg !== 'object') throw new Error('A saved content package is required.');
  const duration = seconds(options.duration || pkg.duration, 30);
  const scenes = splitScenes(pkg.scenes, duration);
  const hookCandidates = hookReview(pkg);
  const warnings = [];
  if (!text(pkg.hook)) warnings.push('No opening hook supplied; write and approve one before recording.');
  if (scenes.length < 3) warnings.push('Storyboard has fewer than three scenes; consider adding context and payoff beats.');
  if (!text(pkg.caption)) warnings.push('Caption is missing.');
  if (!(pkg.factualClaims || []).length) warnings.push('No fact-check claims were supplied; manually inspect all factual statements.');
  return {
    id: crypto.randomUUID(), createdAt: new Date().toISOString(), version: 2,
    platform: text(pkg.platform, 60) || 'Instagram Reel', durationSeconds: duration,
    recommendedHook: hookCandidates[0]?.hook || '', hookCandidates,
    timeline: scenes,
    editPlan: [
      { stage: 'Opening', instruction: 'Start on the strongest visual; remove greeting and dead air. Keep first-frame text readable.' },
      { stage: 'Pacing', instruction: 'Use a visual change or purposeful emphasis at each timeline beat; avoid cuts that interrupt meaning.' },
      { stage: 'Captions', instruction: 'Burn in accurate, human-reviewed subtitles; keep key text away from platform UI safe areas.' },
      { stage: 'Audio', instruction: 'Prioritize clear voice, consistent loudness and licensed/original music. Duck music under speech.' },
      { stage: 'Ending', instruction: 'Deliver the promised takeaway before a concise, relevant CTA.' }
    ],
    shotList: scenes.map((s, i) => ({ shot: i + 1, time: s.time, framing: i === 0 ? 'Medium / close-up' : 'Screen capture, detail or supporting B-roll', visual: s.visual || 'Capture a relevant supporting visual', overlay: s.onScreenText })),
    platformAdaptation: {
      vertical: '9:16; keep face and essential text in central safe area.',
      landscape: '16:9; reframe subject and add supporting context instead of simply stretching vertical footage.',
      square: '1:1; simplify overlays and keep primary subject centered.'
    },
    qa: {
      checks: [
        { id: 'promise', label: 'Opening hook promise is fulfilled in the video', status: 'Needs human review' },
        { id: 'claims', label: 'Every factual claim has a reliable source', status: 'Needs human review' },
        { id: 'captions', label: 'Subtitles match spoken words and names', status: 'Needs human review' },
        { id: 'rights', label: 'Music, footage, fonts and assets are licensed or owned', status: 'Needs human review' },
        { id: 'safe-area', label: 'Text and subject remain inside platform safe areas', status: 'Needs human review' },
        { id: 'export', label: 'Export dimensions, audio and duration checked', status: 'Needs render verification' }
      ],
      warnings
    },
    evidenceNote: 'Hook scores and editing guidance are heuristic creative aids, not measured retention predictions. No audience performance is guaranteed.'
  };
}

const PLATFORM_PROFILES = {
  'Instagram Reels': { duration: '15–45 seconds', format: '9:16 vertical', hook: 'Immediate visual hook; concise curiosity or outcome', caption: 'Short conversational caption with a clear save/share prompt', pacing: 'Fast opening; visual beat every 2–4 seconds', notes: ['Keep key text inside central safe area', 'Use concise on-screen text and readable captions', 'Use relevant hashtags sparingly'] },
  'YouTube Shorts': { duration: '20–60 seconds', format: '9:16 vertical', hook: 'State the payoff early and establish a clear reason to keep watching', caption: 'Searchable, descriptive title and concise context', pacing: 'Deliver context quickly; build toward a satisfying payoff', notes: ['Make the first seconds understandable without channel context', 'Use a clear title that matches the actual video', 'Avoid misleading thumbnail/title promises'] },
  'TikTok': { duration: '15–60 seconds', format: '9:16 vertical', hook: 'Native, direct opening with a relatable problem or demonstration', caption: 'Natural conversational caption inviting genuine discussion', pacing: 'Show rather than explain; keep transitions purposeful', notes: ['Prioritize authentic delivery over trend imitation', 'Keep important visuals unobstructed by interface controls', 'Only use trends/music after checking rights and relevance'] },
  'LinkedIn': { duration: '30–90 seconds', format: '1:1 or 4:5 feed video; 16:9 also supported', hook: 'Lead with a professional insight, lesson or business consequence', caption: 'Context-rich professional post with a practical takeaway', pacing: 'Slower explanatory rhythm with clear sections', notes: ['Add context for viewers outside the creator niche', 'Use professional examples and substantiated claims', 'End with a thoughtful discussion question'] }
};
function adaptForPlatforms(pkg, platforms = Object.keys(PLATFORM_PROFILES)) {
  if (!pkg || typeof pkg !== 'object') throw new Error('A saved content package is required.');
  const selected = [...new Set((Array.isArray(platforms) ? platforms : []).filter(x => Object.prototype.hasOwnProperty.call(PLATFORM_PROFILES, x)))].slice(0, 4);
  if (!selected.length) throw new Error('Select at least one supported platform.');
  const sourceScript = text(pkg.script, 12000);
  const sourceCaption = text(pkg.caption, 3000);
  const sourceHook = text(pkg.hook, 500);
  const scenes = Array.isArray(pkg.scenes) ? pkg.scenes.slice(0, 12) : [];
  return {
    id: crypto.randomUUID(), createdAt: new Date().toISOString(), sourcePackageId: text(pkg.id, 100), sourceTitle: text(pkg.title, 300),
    variants: selected.map(platform => {
      const profile = PLATFORM_PROFILES[platform];
      const script = platform === 'LinkedIn' ? `${sourceHook ? sourceHook + '\n\n' : ''}${sourceScript}\n\nPractical takeaway: summarize the key lesson and its real-world application.` : sourceScript;
      const caption = platform === 'LinkedIn' ? `${sourceCaption}\n\nWhat has your experience been?` : sourceCaption;
      return { platform, format: profile.format, suggestedDuration: profile.duration, adaptedHook: sourceHook, adaptedScript: script, adaptedCaption: caption,
        productionGuidance: { hook: profile.hook, caption: profile.caption, pacing: profile.pacing, notes: profile.notes.slice() },
        sourcePreservation: 'Adaptation is a separate derivative. Original source package is unchanged.',
        review: { status: 'Needs human review', checks: ['Verify platform fit and duration', 'Verify every factual claim and source', 'Review captions, rights and safe areas', 'Approve this variant before scheduling or publishing'] }
      };
    }),
    limitations: ['Variants preserve the source message; they are not platform-native AI rewrites.', 'Duration guidance is editorial guidance, not a rendered runtime measurement.', 'No platform API was called and nothing was scheduled or published.']
  };
}

module.exports = { buildProductionPlan, hookReview, splitScenes, adaptForPlatforms, PLATFORM_PROFILES };
