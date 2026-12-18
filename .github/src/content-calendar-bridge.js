'use strict';
const crypto = require('crypto');
function ensure(db) { if (!Array.isArray(db.posts)) db.posts = []; if (!Array.isArray(db.activity)) db.activity = []; }
function addApprovedPlan(db, { planId = '' } = {}) {
  ensure(db);
  const plan = (db.strategyExecutionPlans || []).find(x => x.id === planId);
  if (!plan) return { ok: false, error: 'Strategy plan not found.' };
  if (plan.status !== 'approved_draft') return { ok: false, error: 'Only an approved draft plan can be added to the calendar.' };
  const ideas = Array.isArray(plan.ideas) ? plan.ideas : [];
  if (!ideas.length || ideas.length > 14) return { ok: false, error: 'Plan has no valid calendar ideas.' };
  const existing = new Set(db.posts.filter(p => p.sourcePlanId === plan.id).map(p => p.sourcePlanIdeaDay));
  const created = [];
  for (const idea of ideas) {
    const day = Number(idea.day);
    if (!Number.isInteger(day) || day < 1 || day > 31 || existing.has(day)) continue;
    const date = new Date(`${plan.startDate}T12:00:00.000Z`);
    if (!Number.isFinite(date.getTime())) return { ok: false, error: 'Plan start date is invalid.' };
    date.setUTCDate(date.getUTCDate() + day - 1);
    const title = String(idea.format || 'Content idea').slice(0, 160);
    const post = {
      id: crypto.randomUUID(), title: `${title}: ${String(idea.hook || plan.title).slice(0, 180)}`.slice(0, 300),
      platform: plan.platform, language: 'en', caption: String(idea.hook || '').slice(0, 4000),
      script: String(idea.objective || '').slice(0, 4000), status: 'Calendar draft',
      createdAt: new Date().toISOString(), scheduledAt: date.toISOString(), calendarDate: date.toISOString().slice(0, 10),
      sourcePlanId: plan.id, sourcePlanIdeaDay: day, sourceLearningId: plan.sourceLearningId || '',
      sourceExperimentId: plan.sourceExperimentId || '', calendarEntryType: 'strategy_plan_draft',
      schedulingNote: 'Calendar target date only. This entry is not scheduled with a platform and is not published.'
    };
    db.posts.unshift(post); created.push(post); existing.add(day);
  }
  plan.calendarEntryIds = [...new Set([...(plan.calendarEntryIds || []), ...created.map(x => x.id)])];
  plan.calendarSyncedAt = created.length ? new Date().toISOString() : plan.calendarSyncedAt || null;
  if (created.length) db.activity.unshift({ at: new Date().toISOString(), text: `${created.length} calendar draft(s) added from ${plan.title}. No platform scheduling or publishing occurred.` });
  return { ok: true, created, skipped: ideas.length - created.length, total: plan.calendarEntryIds.length };
}
module.exports = { ensure, addApprovedPlan };
