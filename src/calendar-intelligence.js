'use strict';
function normalize(value=''){return String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function readiness(post={}){
  const checks=[
    {key:'caption',label:'Caption',ok:String(post.caption||'').trim().length>=20},
    {key:'script',label:'Script / outline',ok:String(post.script||'').trim().length>=30},
    {key:'creative',label:'Creative asset',ok:Boolean(post.mediaPath||post.thumbnailPath||post.assetPath||post.creativeBrief)},
    {key:'date',label:'Target date',ok:Boolean(post.calendarDate||post.scheduledAt)&&Number.isFinite(new Date(post.calendarDate||post.scheduledAt).getTime())},
    {key:'platform',label:'Platform',ok:['instagram','facebook','tiktok','youtube','linkedin'].includes(String(post.platform||'').toLowerCase())}
  ];
  const score=Math.round(checks.filter(x=>x.ok).length/checks.length*100);
  return {postId:post.id||'',title:String(post.title||'Untitled'),platform:String(post.platform||'unknown'),score,checks,missing:checks.filter(x=>!x.ok).map(x=>x.label),ready:score===100};
}
function analyze(posts=[]){
  const list=Array.isArray(posts)?posts:[];const rows=list.map(readiness);const duplicateGroups=new Map();const dateGroups=new Map();
  for(const p of list){const title=normalize(p.title);if(title){const k=`${String(p.platform||'').toLowerCase()}|${title}`;duplicateGroups.set(k,[...(duplicateGroups.get(k)||[]),p]);}
    const date=String(p.calendarDate||(p.scheduledAt||'').slice(0,10)||'');if(date){const k=`${String(p.platform||'').toLowerCase()}|${date}`;dateGroups.set(k,[...(dateGroups.get(k)||[]),p]);}}
  const duplicates=[...duplicateGroups.values()].filter(g=>g.length>1).map(g=>({type:'duplicate-title',postIds:g.map(x=>x.id),title:g[0].title,platform:g[0].platform}));
  const conflicts=[...dateGroups.entries()].filter(([,g])=>g.length>1).map(([key,g])=>({type:'same-platform-date',key,postIds:g.map(x=>x.id),titles:g.map(x=>x.title)}));
  const now=new Date();const weeks={},months={};
  for(const p of list){const raw=p.calendarDate||(p.scheduledAt||'').slice(0,10);const d=new Date(`${raw}T12:00:00`);if(!raw||!Number.isFinite(d.getTime()))continue;const monday=new Date(d);monday.setDate(d.getDate()-((d.getDay()+6)%7));const wk=monday.toISOString().slice(0,10);weeks[wk]=(weeks[wk]||0)+1;const mo=raw.slice(0,7);months[mo]=(months[mo]||0)+1;}
  return {total:rows.length,averageScore:rows.length?Math.round(rows.reduce((a,x)=>a+x.score,0)/rows.length):0,ready:rows.filter(x=>x.ready).length,needsWork:rows.filter(x=>!x.ready).length,duplicates,conflicts,rows,weekly:weeks,monthly:months,generatedAt:now.toISOString(),note:'Readiness is a local checklist, not a prediction of content performance. Calendar dates are target dates only.'};
}
module.exports={readiness,analyze};
