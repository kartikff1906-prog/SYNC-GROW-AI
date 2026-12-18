'use strict';
const assert=require('assert');const Dropbox=require('../src/dropbox-backup');
(async()=>{
 const original=global.fetch;try{
  global.fetch=async(url,options)=>{assert(String(url).includes('/oauth2/token'));assert.strictEqual(options.method,'POST');return {ok:true,json:async()=>({access_token:'fresh-access',expires_in:3600})};};
  const fresh=await Dropbox.refreshAccessToken({clientId:'dropbox-app-key',refreshToken:'refresh'});assert.strictEqual(fresh.accessToken,'fresh-access');assert.strictEqual(fresh.clientId,'dropbox-app-key');
  global.fetch=async(url,options)=>{assert(String(url).includes('/files/list_folder'));return {ok:true,json:async()=>({entries:[{'.tag':'file',id:'id:1',path_lower:'/sync grow ai backups/backup-123/workspace.json',name:'workspace.json',size:123,rev:'r1',server_modified:'2026-12-17T00:00:00Z'},{'.tag':'file',id:'id:2',path_lower:'/sync grow ai backups/backup-123/manifest.json',name:'manifest.json',size:80,rev:'r2'}],has_more:false})};};
  const inventory=await Dropbox.listCloudBackups({accessToken:'token'});assert.strictEqual(inventory.length,1);assert.strictEqual(inventory[0].id,'backup-123');assert.strictEqual(inventory[0].fileCount,2);assert.strictEqual(inventory[0].totalBytes,203);
  console.log('Dropbox backup integration checks passed.');
 }finally{global.fetch=original;}
})().catch(e=>{console.error(e);process.exit(1);});
