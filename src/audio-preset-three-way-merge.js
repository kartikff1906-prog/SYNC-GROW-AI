(function(root){
  const FIELDS=['name','category','values','automation'];
  const stable=value=>JSON.stringify(value===undefined?null:value);
  function merge(base,local,incoming){
    if(!base||!local||!incoming||typeof base!=='object'||typeof local!=='object'||typeof incoming!=='object')return {ok:false,merged:null,conflicts:['base']};
    const merged={...local},conflicts=[],mergedFields=[];
    for(const field of FIELDS){
      const b=base[field],l=local[field],r=incoming[field];
      const lc=stable(l)!==stable(b),rc=stable(r)!==stable(b);
      if(lc&&rc&&stable(l)!==stable(r)){conflicts.push(field);continue;}
      if(rc&&!lc){merged[field]=r;mergedFields.push(field);}
    }
    return {ok:conflicts.length===0,merged:conflicts.length?null:merged,conflicts,mergedFields};
  }
  const api={merge,fields:FIELDS.slice()};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.AudioPresetThreeWayMerge=api;
})(typeof window!=='undefined'?window:globalThis);
