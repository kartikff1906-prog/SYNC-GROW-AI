(function(root){
  const MAX_HISTORY=40;
  const cleanId=value=>typeof value==='string'&&value.length<=120?value:'';
  const unique=values=>[...new Set((Array.isArray(values)?values:[]).map(cleanId).filter(Boolean))].slice(0,4);
  const snapshot=p=>({name:String(p?.name||''),category:String(p?.category||''),values:p?.values&&typeof p.values==='object'?p.values:{},automation:Array.isArray(p?.automation)?p.automation:[]});
  const digest=value=>{const text=JSON.stringify(value);let hash=2166136261;for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}return(hash>>>0).toString(16).padStart(8,'0');};
  function create(preset,deviceId,parentRevisionIds=[],history=[]){
    const contentHash=digest(snapshot(preset));
    const revisionId=`rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`;
    const parents=unique(parentRevisionIds);
    const createdAt=new Date().toISOString();const snap=root?.AudioPresetSnapshotStore?.create(preset,revisionId,createdAt);const entry={revisionId,parentRevisionIds:parents,deviceId:cleanId(deviceId)||'unknown',createdAt,contentHash,...(snap?{snapshot:snap.snapshot,snapshotDigest:snap.digest,snapshotSchemaVersion:snap.schemaVersion}:{})};
    const prior=(Array.isArray(history)?history:[]).filter(x=>x&&cleanId(x.revisionId)).slice(-MAX_HISTORY);
    const combined=[...prior,entry].slice(-MAX_HISTORY);const snapshotIds=new Set(combined.filter(item=>item.snapshot).slice(-20).map(item=>item.revisionId));for(const item of combined){if(item.snapshot&&!snapshotIds.has(item.revisionId)){delete item.snapshot;delete item.snapshotDigest;delete item.snapshotSchemaVersion;}}return {revisionId,parentRevisionIds:parents,deviceId:entry.deviceId,createdAt:entry.createdAt,contentHash,history:combined};
  }
  function normalize(revision,preset){
    if(!revision||typeof revision!=='object'||!cleanId(revision.revisionId))return null;
    const history=(Array.isArray(revision.history)?revision.history:[]).filter(x=>x&&cleanId(x.revisionId)).slice(-MAX_HISTORY).map(x=>({revisionId:cleanId(x.revisionId),parentRevisionIds:unique(x.parentRevisionIds),deviceId:cleanId(x.deviceId)||'unknown',createdAt:typeof x.createdAt==='string'?x.createdAt:null,contentHash:typeof x.contentHash==='string'?x.contentHash:null,...(x.snapshot&&typeof x.snapshot==='object'?{snapshot:x.snapshot,snapshotDigest:typeof x.snapshotDigest==='string'?x.snapshotDigest:'',snapshotSchemaVersion:Number(x.snapshotSchemaVersion)||0}:{})}));
    const normalized={revisionId:cleanId(revision.revisionId),parentRevisionIds:unique(revision.parentRevisionIds),deviceId:cleanId(revision.deviceId)||'unknown',createdAt:typeof revision.createdAt==='string'?revision.createdAt:null,contentHash:typeof revision.contentHash==='string'?revision.contentHash:digest(snapshot(preset)),history};
    if(!history.some(x=>x.revisionId===normalized.revisionId))history.push({...normalized,history:undefined});else{const current=history.find(x=>x.revisionId===normalized.revisionId);if(!current.snapshot&&root?.AudioPresetSnapshotStore){const snap=root.AudioPresetSnapshotStore.create(preset,normalized.revisionId,normalized.createdAt||new Date().toISOString());current.snapshot=snap.snapshot;current.snapshotDigest=snap.digest;current.snapshotSchemaVersion=snap.schemaVersion;}}
    normalized.history=history.slice(-MAX_HISTORY);
    return normalized;
  }
  function ancestors(revision){const map=new Map((revision?.history||[]).map(x=>[x.revisionId,x]));const found=new Set(),queue=[...(revision?.parentRevisionIds||[])];while(queue.length){const id=queue.shift();if(found.has(id))continue;found.add(id);const item=map.get(id);if(item)queue.push(...(item.parentRevisionIds||[]));}return found;}
  function classify(local,incoming){
    const l=normalize(local?.revision,local),r=normalize(incoming?.revision,incoming);
    if(!l||!r)return 'unknown-lineage';
    if(l.revisionId===r.revisionId)return 'same-revision';
    const la=ancestors(l),ra=ancestors(r);
    if(la.has(r.revisionId))return 'local-descends-from-incoming';
    if(ra.has(l.revisionId))return 'incoming-descends-from-local';
    const common=[...la].find(id=>ra.has(id));
    return common?'diverged-from-common-ancestor':'unrelated-branches';
  }
  function ensure(preset,deviceId){const current=normalize(preset?.revision,preset);if(current&&current.contentHash===digest(snapshot(preset)))return current;return create(preset,deviceId,current?[current.revisionId]:[],current?.history||[]);}
  function merge(local,incoming,mergedPreset,deviceId){
    const l=normalize(local?.revision,local),r=normalize(incoming?.revision,incoming);
    const parents=unique([l?.revisionId,r?.revisionId]);
    const history=[...(l?.history||[]),...(r?.history||[])];
    return create(mergedPreset,deviceId,parents,history);
  }
  const api={create,normalize,ensure,classify,merge,digest,MAX_HISTORY};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.AudioPresetRevisionLineage=api;
})(typeof window!=='undefined'?window:globalThis);
