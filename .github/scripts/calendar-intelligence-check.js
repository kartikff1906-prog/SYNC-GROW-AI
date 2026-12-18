'use strict';
const assert=require('assert');const {readiness,analyze}=require('../src/calendar-intelligence');
const full={id:'a',title:'A useful post',platform:'instagram',caption:'A sufficiently detailed caption for the post.',script:'A sufficiently detailed outline for this content item.',mediaPath:'/tmp/asset.png',calendarDate:'2026-12-18'};
assert.equal(readiness(full).score,100);assert.equal(readiness({...full,mediaPath:'',assetPath:''}).ready,false);
const result=analyze([full,{...full,id:'b',title:'A useful post',calendarDate:'2026-12-18'},{...full,id:'c',title:'Another post',calendarDate:'2026-12-18',caption:''}]);
assert.equal(result.total,3);assert.equal(result.duplicates.length,1);assert.equal(result.conflicts.length,1);assert.equal(result.needsWork,1);assert.equal(result.monthly['2026-12'],3);
console.log('Calendar Intelligence checks passed');
