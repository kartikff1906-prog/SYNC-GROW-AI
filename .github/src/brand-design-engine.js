'use strict';
const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
const clean=(v,max=120)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';
const COLORS=new Set(['white','gold','blue','mint']);
const POSITIONS=new Set(['bottom-left','bottom-right','top-left','top-right']);
function normalizeBrandKit(value={}){
 const x=value&&typeof value==='object'?value:{};
 return {templateId:['creator','minimal','studio'].includes(x.templateId)?x.templateId:'creator',brandName:clean(x.brandName,60),logoPath:typeof x.logoPath==='string'?x.logoPath:'',logoPosition:POSITIONS.has(x.logoPosition)?x.logoPosition:'top-right',logoScale:clamp(x.logoScale,0.08,0.35,0.18),watermark:clean(x.watermark,60),enabled:x.enabled===true,watermarkEnabled:x.watermarkEnabled===true,watermarkPosition:POSITIONS.has(x.watermarkPosition)?x.watermarkPosition:'bottom-right',watermarkOpacity:clamp(x.watermarkOpacity,0.1,1,0.72),accent:COLORS.has(x.accent)?x.accent:'gold',fontStyle:['clean','bold','elegant'].includes(x.fontStyle)?x.fontStyle:'clean'};
}
function normalizeLowerThird(value={}){
 const x=value&&typeof value==='object'?value:{};
 return {enabled:x.enabled===true,title:clean(x.title,80),subtitle:clean(x.subtitle,120),position:x.position==='top'?'top':'bottom',accent:COLORS.has(x.accent)?x.accent:'gold'};
}
function color(value){return ({white:'white',gold:'#F6C453',blue:'#72B7FF',mint:'#67E8C5'})[value]||'#F6C453';}
const BRAND_TEMPLATES={
 creator:{label:'Creator Bold',accent:'gold',fontStyle:'bold',watermarkPosition:'bottom-right',watermarkOpacity:0.72},
 minimal:{label:'Minimal Clean',accent:'white',fontStyle:'clean',watermarkPosition:'bottom-left',watermarkOpacity:0.55},
 studio:{label:'Studio Blue',accent:'blue',fontStyle:'elegant',watermarkPosition:'top-right',watermarkOpacity:0.8}
};
function resolveBrandTemplate(templateId){return BRAND_TEMPLATES[templateId]||BRAND_TEMPLATES.creator;}
function compositionSuggestion({title='',caption='',ratio='9:16',motion='none'}={}){
 const long=clean(title,300).length>34;
 const dense=clean(caption,1000).length>105;
 const vertical=ratio==='9:16';
 return {
  titlePlacement:long?'upper-third':'upper-center',
  captionPlacement:vertical?'lower-safe-zone':'bottom-safe-zone',
  motionRecommendation:motion==='none'?(vertical?'slow-zoom-in':'pan-right'):motion,
  notes:[...(long?['Use a shorter headline or split it across two lines.']:[]),...(dense?['Caption text is dense; use phrase timing and avoid overlapping the lower-third.']:[]),...(vertical?['Keep key text inside the central vertical safe area.']:['Keep title and captions away from the outer frame edges.'])]
 };
}
module.exports={COLORS,POSITIONS,BRAND_TEMPLATES,resolveBrandTemplate,normalizeBrandKit,normalizeLowerThird,color,compositionSuggestion,clean};
