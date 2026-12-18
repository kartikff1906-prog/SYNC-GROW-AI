'use strict';
const fs=require('fs');const path=require('path');
const PROVIDERS=['google_drive','dropbox','onedrive'];
const DEFAULT={enabled:false,cadence:'daily',targets:[],lastRunAt:null,nextRunAt:null,lastStatus:'never',lastBackupId:null,failedTargets:[],retryCount:2};
function read(file){try{const x=JSON.parse(fs.readFileSync(file,'utf8'));return normalize(x);}catch(_){return {...DEFAULT,targets:[...DEFAULT.targets],failedTargets:[]};}}
function normalize(x={}){const cadence=['daily','weekly'].includes(x.cadence)?x.cadence:'daily';const targets=[...new Set((Array.isArray(x.targets)?x.targets:[]).filter(p=>PROVIDERS.includes(p)))];return {...DEFAULT,...x,enabled:x.enabled===true,cadence,targets,retryCount:Math.max(0,Math.min(5,Math.round(Number(x.retryCount??2)||0))),failedTargets:Array.isArray(x.failedTargets)?x.failedTargets.filter(p=>PROVIDERS.includes(p)):[]};}
function write(file,value){fs.mkdirSync(path.dirname(file),{recursive:true});const tmp=`${file}.${process.pid}.tmp`;fs.writeFileSync(tmp,JSON.stringify(normalize(value),null,2),{mode:0o600});fs.renameSync(tmp,file);}
function nextDate(now,cadence){return new Date(now.getTime()+(cadence==='weekly'?7:1)*86400000).toISOString();}
function configure(file,input,now=new Date()){const old=read(file),s=normalize({...old,...input});s.nextRunAt=s.enabled&&s.targets.length?nextDate(now,s.cadence):null;write(file,s);return {ok:true,settings:s};}
function status(file){return {ok:true,settings:read(file)};}
function isDue(settings,now=new Date()){return !!(settings.enabled&&settings.targets.length&&settings.nextRunAt&&now.getTime()>=new Date(settings.nextRunAt).getTime());}
function record(file,result,now=new Date()){const s=read(file);s.lastRunAt=now.toISOString();s.lastStatus=result.failedTargets?.length?(result.succeededTargets?.length?'partial':'failed'):'success';s.lastBackupId=result.backupId||s.lastBackupId;s.failedTargets=result.failedTargets||[];s.nextRunAt=s.enabled?nextDate(now,s.cadence):null;write(file,s);return s;}
function retryTargets(file){return read(file).failedTargets;}
function health(file){const s=read(file);return {settings:s,connectedTargets:s.targets,failedTargets:s.failedTargets,lastRunAt:s.lastRunAt,nextRunAt:s.nextRunAt,status:s.lastStatus,disclaimer:'Scheduled replication runs only while SYNC GROW AI is open. Provider uploads are sequential and may partially succeed.'};}
module.exports={PROVIDERS,DEFAULT,read,write,normalize,configure,status,nextDate,isDue,record,retryTargets,health};
