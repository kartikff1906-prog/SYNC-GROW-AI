'use strict';
const assert=require('assert');const M=require('../src/cloud-replication-monitor');
const now=Date.parse('2026-12-17T00:00:00Z');
let h=M.buildHealth({targets:['google_drive','dropbox','onedrive'],lastRunAt:'2026-12-16T23:00:00Z',lastBackupId:'b1',probes:{google_drive:{connected:true,reachable:true,lastSuccessAt:'2026-12-16T23:00:00Z',backups:[{id:'b1',totalBytes:100}]},dropbox:{connected:true,reachable:false,error:'timeout'},onedrive:{connected:true,reachable:true,lastSuccessAt:'2026-12-16T23:00:00Z',backups:[]}},now});
assert.equal(h.unreachableProviders,1);assert.equal(h.missingLatestBackup,1);assert.equal(h.providers[0].status,'healthy');assert.equal(h.providers[1].status,'unreachable');assert.equal(h.providers[2].status,'backup_missing');assert(h.recommendations.length>=2);
h=M.buildHealth({targets:[],now});assert.equal(h.score,0);assert.equal(h.freshness,'unknown');
h=M.buildHealth({targets:['google_drive'],lastRunAt:'2026-12-10T00:00:00Z',probes:{google_drive:{connected:true,reachable:true,backups:[]}},now});assert.equal(h.freshness,'stale');
console.log('Cloud replication monitor checks passed.');
