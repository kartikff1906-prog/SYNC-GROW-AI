(function(root){
  function analyzeCollection(presets,analyticsApi,intelligenceApi){
    const rows=[];const monthly={};let totalRevisions=0,totalSnapshots=0,verifiedSnapshots=0,damagedSnapshots=0,totalBytes=0;
    for(const preset of Array.isArray(presets)?presets:[]){
      if(!preset||typeof preset.id!=='string')continue;
      const revision=preset.revision||{};
      const analytics=analyticsApi?.analyze?analyticsApi.analyze(revision,preset,preset.revisionMeta):{revisionCount:Array.isArray(revision.history)?revision.history.length:0,deviceCount:0,rootCount:0,mergeCount:0,snapshotCount:0,verifiedCount:0,damagedCount:0,storageBytes:0,timeline:[],recommendations:[]};
      const risk=intelligenceApi?.scoreRisk?intelligenceApi.scoreRisk(analytics,revision):{score:0,level:'unknown',signals:[]};
      const row={id:preset.id,name:String(preset.name||preset.id),category:String(preset.category||'Uncategorized'),revision,analytics,risk};rows.push(row);
      totalRevisions+=analytics.revisionCount||0;totalSnapshots+=analytics.snapshotCount||0;verifiedSnapshots+=analytics.verifiedCount||0;damagedSnapshots+=analytics.damagedCount||0;totalBytes+=analytics.storageBytes||0;
      for(const point of analytics.timeline||[])monthly[point.month]=(monthly[point.month]||0)+point.count;
    }
    rows.sort((a,b)=>b.risk.score-a.risk.score||a.name.localeCompare(b.name));
    const timeline=Object.entries(monthly).sort(([a],[b])=>a.localeCompare(b)).map(([month,count])=>({month,count}));
    const high=rows.filter(x=>x.risk.level==='high').length,medium=rows.filter(x=>x.risk.level==='medium').length,low=rows.filter(x=>x.risk.level==='low').length;
    const last=timeline.at(-1),previous=timeline.at(-2);const activityDelta=last?(last.count-(previous?.count||0)):0;
    return{presetCount:rows.length,totalRevisions,totalSnapshots,verifiedSnapshots,damagedSnapshots,totalBytes,highRiskCount:high,mediumRiskCount:medium,lowRiskCount:low,health:damagedSnapshots?'attention':high?'elevated':'healthy',timeline,activityDelta,rows};
  }
  function filterRows(rows,query='',level='all'){
    const q=String(query||'').trim().toLowerCase();return(Array.isArray(rows)?rows:[]).filter(row=>(level==='all'||row.risk?.level===level)&&(!q||[row.id,row.name,row.category,row.risk?.level].join(' ').toLowerCase().includes(q)));
  }
  function buildReport(presets,analyticsApi,intelligenceApi){
    const dashboard=analyzeCollection(presets,analyticsApi,intelligenceApi);
    return{format:'sync-grow-audio-revision-dashboard',version:1,generatedAt:new Date().toISOString(),summary:{presetCount:dashboard.presetCount,totalRevisions:dashboard.totalRevisions,totalSnapshots:dashboard.totalSnapshots,verifiedSnapshots:dashboard.verifiedSnapshots,damagedSnapshots:dashboard.damagedSnapshots,totalBytes:dashboard.totalBytes,highRiskCount:dashboard.highRiskCount,mediumRiskCount:dashboard.mediumRiskCount,lowRiskCount:dashboard.lowRiskCount,health:dashboard.health,activityDelta:dashboard.activityDelta},timeline:dashboard.timeline,presets:dashboard.rows.map(row=>({id:row.id,name:row.name,category:row.category,risk:row.risk,analytics:{revisionCount:row.analytics.revisionCount,deviceCount:row.analytics.deviceCount,rootCount:row.analytics.rootCount,snapshotCount:row.analytics.snapshotCount,verifiedCount:row.analytics.verifiedCount,damagedCount:row.analytics.damagedCount,storageBytes:row.analytics.storageBytes,recommendations:row.analytics.recommendations}}))};
  }
  function analyzeCrossPresetRelationships(rows){
    const revisions=[];const idOwners=new Map();const hashOwners=new Map();const devicePresets=new Map();const anomalies=[];const relationships=[];
    for(const row of Array.isArray(rows)?rows:[]){
      const history=Array.isArray(row.analytics?.history)?row.analytics.history:(Array.isArray(row.revision?.history)?row.revision.history:[]);
      for(const item of history){
        const entry={presetId:row.id,presetName:row.name,revisionId:String(item.revisionId||''),deviceId:String(item.deviceId||''),createdAt:item.createdAt||null,contentHash:String(item.contentHash||''),parents:Array.isArray(item.parentRevisionIds)?item.parentRevisionIds:[],hasSnapshot:!!item.snapshot};
        revisions.push(entry);
        if(entry.revisionId){const owners=idOwners.get(entry.revisionId)||[];owners.push(entry);idOwners.set(entry.revisionId,owners);}
        if(entry.contentHash){const owners=hashOwners.get(entry.contentHash)||[];owners.push(entry);hashOwners.set(entry.contentHash,owners);}
        if(entry.deviceId){const ids=devicePresets.get(entry.deviceId)||new Set();ids.add(row.id);devicePresets.set(entry.deviceId,ids);}
      }
    }
    for(const [id,owners] of idOwners){const presetIds=new Set(owners.map(x=>x.presetId));if(presetIds.size>1)anomalies.push({code:'cross-preset-revision-id-collision',severity:'warning',count:owners.length,detail:`Revision ID ${id} appears in ${presetIds.size} different presets.`,presetIds:[...presetIds]});}
    for(const [hash,owners] of hashOwners){const presetIds=new Set(owners.map(x=>x.presetId));if(presetIds.size>1)relationships.push({type:'shared-content-hash',contentHash:hash,presetIds:[...presetIds],revisionCount:owners.length});}
    const byPreset=new Map();for(const item of revisions){const list=byPreset.get(item.presetId)||[];list.push(item);byPreset.set(item.presetId,list);}
    for(const [presetId,list] of byPreset){const known=new Set(list.map(x=>x.revisionId));for(const item of list){for(const parent of item.parents){if(!known.has(parent))anomalies.push({code:'missing-parent-revision',severity:'warning',count:1,detail:`${item.revisionId} references unavailable parent ${parent}.`,presetIds:[presetId]});}
        const time=Date.parse(item.createdAt||'');if(item.createdAt&&(!Number.isFinite(time)||time>Date.now()+86400000))anomalies.push({code:'invalid-revision-timestamp',severity:'warning',count:1,detail:`Revision ${item.revisionId} has an invalid or implausibly future timestamp.`,presetIds:[presetId]});}}
    for(const [deviceId,presetIds] of devicePresets){if(presetIds.size>1)relationships.push({type:'shared-device',deviceId,presetIds:[...presetIds]});}
    const severityRank={critical:3,warning:2,info:1};anomalies.sort((a,b)=>(severityRank[b.severity]||0)-(severityRank[a.severity]||0)||a.code.localeCompare(b.code));
    return{revisionCount:revisions.length,relationshipCount:relationships.length,anomalyCount:anomalies.length,anomalies,relationships,deviceCount:devicePresets.size};
  }
  function scoreCollectionHealth(collection,relationships){
    const c=collection||{},r=relationships||{},signals=[];let score=100;const penalize=(points,code,detail)=>{score-=points;signals.push({code,points,detail});};
    if(c.damagedSnapshots>0)penalize(Math.min(45,c.damagedSnapshots*20),'damaged-snapshots',`${c.damagedSnapshots} damaged snapshot(s).`);
    if(c.totalSnapshots>0&&c.verifiedSnapshots<c.totalSnapshots)penalize(Math.min(20,Math.ceil((c.totalSnapshots-c.verifiedSnapshots)/c.totalSnapshots*20)),'incomplete-verification',`${c.totalSnapshots-c.verifiedSnapshots} snapshot(s) are not verified.`);
    if(c.highRiskCount>0)penalize(Math.min(20,c.highRiskCount*5),'high-risk-presets',`${c.highRiskCount} preset(s) have high heuristic risk.`);
    if(r.anomalyCount>0)penalize(Math.min(25,r.anomalyCount*5),'revision-anomalies',`${r.anomalyCount} revision anomaly/anomalies detected.`);
    if(c.presetCount===0)signals.push({code:'empty-library',points:0,detail:'No custom presets are currently available.'});
    score=Math.max(0,Math.min(100,score));return{score,level:score>=85?'healthy':score>=60?'watch':'critical',signals};
  }
  function compareTrend(timeline){const list=Array.isArray(timeline)?timeline:[],last=list.at(-1),previous=list.at(-2),recent=list.slice(-3),prior=list.slice(-6,-3),sum=items=>items.reduce((n,x)=>n+(Number(x.count)||0),0),recentTotal=sum(recent),priorTotal=sum(prior);return{latestMonth:last?.month||null,latestCount:last?.count||0,previousMonth:previous?.month||null,previousCount:previous?.count||0,monthDelta:(last?.count||0)-(previous?.count||0),recentThreeMonthTotal:recentTotal,priorThreeMonthTotal:priorTotal,threeMonthDelta:recentTotal-priorTotal,threeMonthPercentChange:priorTotal?Math.round((recentTotal-priorTotal)/priorTotal*100):null};}
  function buildDiagnosticReport(presets,analyticsApi,intelligenceApi){const dashboard=analyzeCollection(presets,analyticsApi,intelligenceApi),relationships=analyzeCrossPresetRelationships(dashboard.rows),health=scoreCollectionHealth(dashboard,relationships),trend=compareTrend(dashboard.timeline);return{format:'sync-grow-audio-revision-diagnostic',version:1,generatedAt:new Date().toISOString(),scope:'local-custom-audio-presets',summary:{presetCount:dashboard.presetCount,totalRevisions:dashboard.totalRevisions,totalSnapshots:dashboard.totalSnapshots,verifiedSnapshots:dashboard.verifiedSnapshots,damagedSnapshots:dashboard.damagedSnapshots,estimatedStorageBytes:dashboard.totalBytes},health,trend,relationships,risks:dashboard.rows.map(row=>({presetId:row.id,name:row.name,risk:row.risk,revisionCount:row.analytics.revisionCount,snapshotCount:row.analytics.snapshotCount,verifiedCount:row.analytics.verifiedCount,damagedCount:row.analytics.damagedCount})),limitations:['Heuristic health scoring is not an AI prediction.','Revision relationships are inferred from retained local metadata.','Snapshot size is an approximate serialized JSON size.','No full preset snapshot payloads or automation values are included.']};}
  function buildRevisionGraph(rows,limit=120){
    const nodes=[],edges=[],missingParents=[];const byPreset=new Map();
    for(const row of Array.isArray(rows)?rows:[]){
      const history=Array.isArray(row.revision?.history)?row.revision.history:[];const local=new Map();
      for(const item of history){const revisionId=String(item.revisionId||'');if(!revisionId)continue;const id=`${row.id}::${revisionId}`;const node={id,presetId:row.id,presetName:row.name,revisionId,deviceId:String(item.deviceId||''),createdAt:item.createdAt||null,contentHash:String(item.contentHash||''),parents:Array.isArray(item.parentRevisionIds)?item.parentRevisionIds.map(String):[],hasSnapshot:!!item.snapshot,isCurrent:String(row.revision?.revisionId||'')===revisionId};nodes.push(node);local.set(revisionId,node);}
      byPreset.set(row.id,local);
    }
    const visible=nodes.slice(-Math.max(1,Math.min(500,Number(limit)||120))),visibleIds=new Set(visible.map(x=>x.id));
    for(const node of visible){const local=byPreset.get(node.presetId)||new Map();for(const parentId of node.parents){const parent=local.get(parentId);if(parent&&visibleIds.has(parent.id))edges.push({from:parent.id,to:node.id,type:'parent'});else{const missing={presetId:node.presetId,revisionId:node.revisionId,parentRevisionId:parentId,reason:parent?'outside-graph-limit':'missing-parent'};missingParents.push(missing);edges.push({from:null,to:node.id,type:'missing-parent',parentRevisionId:parentId});}}}
    const adjacency=new Map();for(const edge of edges){if(!edge.from)continue;const list=adjacency.get(edge.from)||[];list.push(edge.to);adjacency.set(edge.from,list);}const visiting=new Set(),visited=new Set(),cycles=[];const visit=id=>{if(visiting.has(id)){cycles.push(id);return;}if(visited.has(id))return;visiting.add(id);for(const next of adjacency.get(id)||[])visit(next);visiting.delete(id);visited.add(id);};for(const node of visible)visit(node.id);
    const lane=new Map();for(const node of visible){const index=lane.get(node.presetId)||0;node.x=150+index*145;node.y=45+([...byPreset.keys()].indexOf(node.presetId))*76;lane.set(node.presetId,index+1);}
    return{nodes:visible,edges,missingParents,cycleNodeIds:[...new Set(cycles)],truncated:nodes.length>visible.length,totalNodes:nodes.length};
  }
  function buildInvestigationWorkspace(rows,relationships,filters={}){
    const graph=buildRevisionGraph(rows,filters.graphLimit||120),anomalies=(relationships?.anomalies||[]).map((item,index)=>({...item,id:`${item.code||'anomaly'}-${index}`,source:'metadata'}));
    for(const item of graph.missingParents)anomalies.push({id:`missing-parent-${item.presetId}-${item.revisionId}-${item.parentRevisionId}`,code:'missing-parent-revision',severity:'warning',source:'graph',count:1,detail:`${item.revisionId} references unavailable parent ${item.parentRevisionId}.`,presetIds:[item.presetId]});
    for(const id of graph.cycleNodeIds){const node=graph.nodes.find(x=>x.id===id);if(node)anomalies.push({id:`cycle-${id}`,code:'revision-lineage-cycle',severity:'critical',source:'graph',count:1,detail:`Revision ${node.revisionId} participates in a parent cycle.`,presetIds:[node.presetId]});}
    for(const row of Array.isArray(rows)?rows:[]){const history=Array.isArray(row.revision?.history)?row.revision.history:[];for(const item of history){if(!item.snapshot)anomalies.push({id:`snapshot-missing-${row.id}-${item.revisionId}`,code:'snapshot-unavailable',severity:'info',source:'snapshot',count:1,detail:`Revision ${item.revisionId} has no retained full snapshot; it is view-only.`,presetIds:[row.id]});}}
    const q=String(filters.query||'').trim().toLowerCase(),severity=String(filters.severity||'all'),presetId=String(filters.presetId||'all');
    const filtered=anomalies.filter(item=>(severity==='all'||item.severity===severity)&&(presetId==='all'||(item.presetIds||[]).includes(presetId))&&(!q||[item.code,item.detail,item.source,...(item.presetIds||[])].join(' ').toLowerCase().includes(q)));
    const critical=filtered.filter(x=>x.severity==='critical').length,warning=filtered.filter(x=>x.severity==='warning').length,info=filtered.filter(x=>x.severity==='info').length;
    return{graph,anomalies:filtered,totalAnomalies:anomalies.length,counts:{critical,warning,info},presetOptions:(Array.isArray(rows)?rows:[]).map(x=>({id:x.id,name:x.name}))};
  }
  function traceRevisionAncestry(rows,presetId,revisionId,limit=100){
    const row=(Array.isArray(rows)?rows:[]).find(item=>item&&item.id===presetId);if(!row)return{ok:false,reason:'preset-not-found',nodes:[],edges:[],missingParents:[],cycles:[],truncated:false};
    const history=Array.isArray(row.revision?.history)?row.revision.history:[],byId=new Map();for(const item of history){const id=String(item.revisionId||'');if(id&&!byId.has(id))byId.set(id,item);}
    if(!byId.has(String(revisionId)))return{ok:false,reason:'revision-not-found',nodes:[],edges:[],missingParents:[],cycles:[],truncated:false};
    const max=Math.max(1,Math.min(500,Number(limit)||100)),nodes=[],edges=[],missingParents=[],cycles=[],visited=new Set(),active=new Set();let truncated=false;
    const walk=id=>{if(nodes.length>=max){truncated=true;return;}if(active.has(id)){cycles.push(id);return;}if(visited.has(id))return;const item=byId.get(id);if(!item){missingParents.push(id);return;}active.add(id);visited.add(id);const node={presetId,revisionId:id,deviceId:String(item.deviceId||''),createdAt:item.createdAt||null,contentHash:String(item.contentHash||''),hasSnapshot:!!item.snapshot,parentRevisionIds:Array.isArray(item.parentRevisionIds)?item.parentRevisionIds.map(String):[]};nodes.push(node);for(const parent of node.parentRevisionIds){if(!byId.has(parent)){missingParents.push(parent);edges.push({from:parent,to:id,missing:true});}else{edges.push({from:parent,to:id,missing:false});walk(parent);}}active.delete(id);};
    walk(String(revisionId));return{ok:true,presetId,requestedRevisionId:String(revisionId),nodes,edges,missingParents:[...new Set(missingParents)],cycles:[...new Set(cycles)],truncated};
  }
  function buildInvestigationReport(rows,relationships,filters={},selected={}){
    const workspace=buildInvestigationWorkspace(rows,relationships,filters),trace=selected?.presetId&&selected?.revisionId?traceRevisionAncestry(rows,selected.presetId,selected.revisionId,filters.traceLimit||100):null;
    return{format:'sync-grow-audio-revision-investigation',version:1,generatedAt:new Date().toISOString(),scope:'local-read-only-revision-metadata',filters:{query:String(filters.query||''),severity:String(filters.severity||'all'),presetId:String(filters.presetId||'all')},summary:{totalFindings:workspace.totalAnomalies,matchingFindings:workspace.anomalies.length,critical:workspace.counts.critical,warning:workspace.counts.warning,info:workspace.counts.info,totalGraphNodes:workspace.graph.totalNodes,exportedGraphNodes:workspace.graph.nodes.length,graphTruncated:workspace.graph.truncated},findings:workspace.anomalies.map(item=>({id:item.id,code:item.code,severity:item.severity,source:item.source,detail:item.detail,presetIds:item.presetIds||[]})),graph:{nodes:workspace.graph.nodes.map(node=>({id:node.id,presetId:node.presetId,presetName:node.presetName,revisionId:node.revisionId,deviceId:node.deviceId,createdAt:node.createdAt,contentHash:node.contentHash,parents:node.parents,hasSnapshot:node.hasSnapshot,isCurrent:node.isCurrent})),edges:workspace.graph.edges,missingParents:workspace.graph.missingParents,cycleNodeIds:workspace.graph.cycleNodeIds,truncated:workspace.graph.truncated},selectedAncestry:trace,limitations:['Report contains revision metadata only; full snapshot payloads and automation values are excluded.','Missing parent references are reported as unresolved; ancestry is not inferred.','Graph and ancestry traversal are bounded and may be truncated.','This report does not repair, restore, merge or delete data.']};
  }
  const api={analyzeCollection,filterRows,buildReport,analyzeCrossPresetRelationships,scoreCollectionHealth,compareTrend,buildDiagnosticReport,buildRevisionGraph,buildInvestigationWorkspace,traceRevisionAncestry,buildInvestigationReport};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.AudioPresetRevisionDashboard=api;
})(typeof window!=='undefined'?window:globalThis);
