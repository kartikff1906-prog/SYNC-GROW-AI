(function(root){
  const validDate=value=>{const n=Date.parse(value||'');return Number.isFinite(n)?n:null;};
  function analyze(revision,currentPreset,meta={}){
    const history=(Array.isArray(revision?.history)?revision.history:[]).filter(x=>x&&typeof x.revisionId==='string');
    const uniqueDevices=[...new Set(history.map(x=>x.deviceId).filter(Boolean))];
    const ids=new Set(history.map(x=>x.revisionId));
    const roots=history.filter(x=>!(Array.isArray(x.parentRevisionIds)?x.parentRevisionIds:[]).some(id=>ids.has(id)));
    const merges=history.filter(x=>Array.isArray(x.parentRevisionIds)&&x.parentRevisionIds.filter(id=>ids.has(id)).length>1);
    const store=root?.AudioPresetSnapshotStore;
    const snapshots=store?.list?store.list(revision):history.filter(x=>x.snapshot).map(x=>({...x,integrity:{ok:false,reason:'snapshot-store-unavailable'}}));
    const verified=snapshots.filter(x=>x.integrity?.ok).length;
    const damaged=snapshots.filter(x=>!x.integrity?.ok).length;
    const bytes=snapshots.reduce((sum,x)=>sum+JSON.stringify(x).length,0);
    const currentId=revision?.revisionId||'';
    const currentEntry=history.find(x=>x.revisionId===currentId);
    const bookmarked=Object.entries(meta||{}).filter(([,v])=>v?.bookmarked===true).map(([id])=>id);
    const dated=history.map(x=>({id:x.revisionId,time:validDate(x.createdAt)})).filter(x=>x.time!==null).sort((a,b)=>a.time-b.time);
    const first=dated[0]?.time,last=dated.at(-1)?.time;
    const spanDays=first===undefined?0:Math.max(0,Math.round((last-first)/86400000));
    const buckets={};for(const item of dated){const d=new Date(item.time),key=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`;buckets[key]=(buckets[key]||0)+1;}
    const recommendations=[];
    if(!history.length)recommendations.push({level:'info',title:'No revision history yet',detail:'Save or sync a custom preset to start a revision timeline.'});
    if(history.length&&!currentEntry?.snapshot)recommendations.push({level:'warning',title:'Current revision has no full snapshot',detail:'Export the current preset or create a new revision snapshot before relying on historical recovery.'});
    if(damaged)recommendations.push({level:'danger',title:'Damaged snapshots detected',detail:`${damaged} stored snapshot(s) failed integrity verification. Do not restore them; export diagnostics and retain a known-good copy.`});
    if(snapshots.length&&verified===snapshots.length)recommendations.push({level:'success',title:'Stored snapshots verified',detail:`All ${verified} listed snapshot(s) passed the available integrity check.`});
    if(roots.length>1)recommendations.push({level:'warning',title:'Multiple revision roots',detail:`${roots.length} roots indicate separate or incomplete revision branches. Compare ancestry before merging.`});
    if(bookmarked.some(id=>!history.some(x=>x.revisionId===id)))recommendations.push({level:'info',title:'Orphaned revision bookmarks',detail:'Some bookmarks refer to revisions no longer present in the retained lineage metadata.'});
    if(history.length>=40)recommendations.push({level:'info',title:'Revision history at retention limit',detail:'The lineage stores at most 40 entries; export important history before further revisions accumulate.'});
    if(!recommendations.length)recommendations.push({level:'success',title:'No immediate recovery action suggested',detail:'The retained lineage and available snapshots show no flagged condition.'});
    return{revisionCount:history.length,deviceCount:uniqueDevices.length,devices:uniqueDevices,rootCount:roots.length,mergeCount:merges.length,snapshotCount:snapshots.length,verifiedCount:verified,damagedCount:damaged,storageBytes:bytes,bookmarkedCount:bookmarked.length,spanDays,timeline:Object.entries(buckets).sort(([a],[b])=>a.localeCompare(b)).map(([month,count])=>({month,count})),recommendations};
  }
  const api={analyze};if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.AudioPresetRevisionAnalytics=api;
})(typeof window!=='undefined'?window:globalThis);
