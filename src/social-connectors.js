'use strict';
const crypto = require('crypto');
const http = require('http');
const { URL } = require('url');
const PROVIDERS = {
  youtube: { label:'YouTube', clientKey:'googleClientId', clientSecret:'googleClientSecret', auth:'https://accounts.google.com/o/oauth2/v2/auth', token:'https://oauth2.googleapis.com/token', scope:['https://www.googleapis.com/auth/youtube.readonly','https://www.googleapis.com/auth/yt-analytics.readonly'], profile:'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', pkce:true, mode:'desktop' },
  tiktok: { label:'TikTok', clientKey:'tiktokClientKey', clientSecret:'tiktokClientSecret', auth:'https://www.tiktok.com/v2/auth/authorize/', token:'https://open.tiktokapis.com/v2/oauth/token/', scope:['user.info.basic','video.list'], profile:'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url', pkce:true, mode:'desktop' },
  instagram: { label:'Instagram', clientKey:'metaAppId', clientSecret:'metaAppSecret', auth:'https://www.facebook.com/v23.0/dialog/oauth', token:'https://graph.facebook.com/v23.0/oauth/access_token', scope:['instagram_basic','instagram_manage_insights','pages_show_list'], profile:'https://graph.facebook.com/v23.0/me?fields=id,name', pkce:false, mode:'broker-required' },
  facebook: { label:'Facebook Pages', clientKey:'metaAppId', clientSecret:'metaAppSecret', auth:'https://www.facebook.com/v23.0/dialog/oauth', token:'https://graph.facebook.com/v23.0/oauth/access_token', scope:['pages_show_list','pages_read_engagement','pages_manage_posts'], profile:'https://graph.facebook.com/v23.0/me?fields=id,name', pkce:false, mode:'broker-required' },
  linkedin: { label:'LinkedIn', clientKey:'linkedinClientId', clientSecret:'linkedinClientSecret', auth:'https://www.linkedin.com/oauth/v2/authorization', token:'https://www.linkedin.com/oauth/v2/accessToken', scope:['openid','profile','w_member_social'], profile:'https://api.linkedin.com/v2/userinfo', pkce:false, mode:'broker-required' }
};
const pending = new Map();
function pkce(){const verifier=crypto.randomBytes(48).toString('base64url');return {verifier,challenge:crypto.createHash('sha256').update(verifier).digest('base64url')};}
function publicStatus(secrets={}){return Object.entries(PROVIDERS).map(([id,p])=>{const a=secrets.socialAccounts?.[id]||{};return {id,label:p.label,connected:!!a.accessToken,account:a.accountName||'',expiresAt:a.expiresAt||null,lastSyncedAt:a.lastSyncedAt||null,mode:p.mode,configured:!!secrets[p.clientKey]&& (p.mode!=='broker-required'||!!secrets[p.clientSecret])};});}
async function connect(provider,secrets,{openExternal,saveSecrets}){
 const p=PROVIDERS[provider];if(!p)throw new Error('Unsupported social platform.');if(p.mode==='broker-required')throw new Error(`${p.label} OAuth needs a confidential backend broker and verified redirect URI. This desktop-only build will not embed a client secret in a public OAuth client.`);
 const clientId=secrets[p.clientKey];if(!clientId)throw new Error(`Add ${p.label} client ID/key in Settings first.`);
 const server=http.createServer();await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});const port=server.address().port;const redirect=`http://127.0.0.1:${port}/oauth/callback`;const state=crypto.randomBytes(24).toString('hex');const verifier=p.pkce?pkce():null;
 const auth=new URL(p.auth);auth.searchParams.set('client_id',clientId);auth.searchParams.set('redirect_uri',redirect);auth.searchParams.set('response_type','code');auth.searchParams.set('scope',p.scope.join(' '));auth.searchParams.set('state',state);if(provider==='youtube'){auth.searchParams.set('access_type','offline');auth.searchParams.set('prompt','consent');auth.searchParams.set('code_challenge',verifier.challenge);auth.searchParams.set('code_challenge_method','S256');}if(provider==='tiktok'){auth.searchParams.set('client_key',clientId);auth.searchParams.delete('client_id');auth.searchParams.set('code_challenge',verifier.challenge);auth.searchParams.set('code_challenge_method','S256');}
 const result=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{server.close();reject(new Error('OAuth timed out after 3 minutes.'))},180000);server.on('request',async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname!='/oauth/callback'){res.writeHead(404);res.end();return;}if(u.searchParams.get('state')!==state)throw new Error('OAuth state mismatch. Authorization response rejected.');if(u.searchParams.get('error'))throw new Error(`Authorization denied: ${u.searchParams.get('error')}`);const code=u.searchParams.get('code');if(!code)throw new Error('Authorization code missing.');res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end('<!doctype html><title>SYNC GROW AI</title><h2>Connection received</h2><p>You can close this tab and return to SYNC GROW AI.</p>');clearTimeout(timer);resolve(code);}catch(e){res.writeHead(400,{'Content-Type':'text/plain'});res.end('Authorization failed. Return to SYNC GROW AI.');clearTimeout(timer);reject(e);}finally{server.close();}});openExternal(auth.toString()).catch(reject);});
 const body=new URLSearchParams({client_id:clientId,code:result,grant_type:'authorization_code',redirect_uri:redirect});if(provider==='tiktok'){body.set('client_key',clientId);body.delete('client_id');body.set('code_verifier',verifier.verifier);}else if(provider==='youtube'){body.set('code_verifier',verifier.verifier);}if(secrets[p.clientSecret])body.set('client_secret',secrets[p.clientSecret]);const tokenRes=await fetch(p.token,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},body:body.toString(),signal:AbortSignal.timeout(20000)});const tokenData=await tokenRes.json();if(!tokenRes.ok||tokenData.error)throw new Error(tokenData.error_description||tokenData.error?.message||tokenData.error||`Token exchange failed (${tokenRes.status}).`);const accessToken=tokenData.access_token||tokenData.data?.access_token;if(!accessToken)throw new Error('Provider did not return an access token.');
 let accountName=p.label;try{const profile=await fetch(p.profile,{headers:{Authorization:`Bearer ${accessToken}`},signal:AbortSignal.timeout(12000)});const data=await profile.json();accountName=data.items?.[0]?.snippet?.title||data.data?.user?.display_name||data.display_name||data.name||p.label;}catch{}
 const all=secrets.socialAccounts||{};all[provider]={accessToken,refreshToken:tokenData.refresh_token||tokenData.data?.refresh_token||'',openId:tokenData.open_id||tokenData.data?.open_id||'',accountName,connectedAt:new Date().toISOString(),expiresAt:tokenData.expires_in?new Date(Date.now()+Number(tokenData.expires_in)*1000).toISOString():null,scope:tokenData.scope||''};await saveSecrets({...secrets,socialAccounts:all});return {ok:true,provider,accountName,expiresAt:all[provider].expiresAt};
}
async function refreshToken(provider, secrets){
 const p=PROVIDERS[provider], a=secrets.socialAccounts?.[provider];
 if(!p||!a?.refreshToken) return a;
 const exp=a.expiresAt?Date.parse(a.expiresAt):0;
 if(exp && exp>Date.now()+5*60*1000) return a;
 const body=new URLSearchParams({grant_type:'refresh_token',refresh_token:a.refreshToken});
 if(provider==='youtube'){body.set('client_id',secrets.googleClientId||'');if(secrets.googleClientSecret)body.set('client_secret',secrets.googleClientSecret);}
 else if(provider==='tiktok'){body.set('client_key',secrets.tiktokClientKey||'');if(secrets.tiktokClientSecret)body.set('client_secret',secrets.tiktokClientSecret);}
 else return a;
 const response=await fetch(p.token,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},body:body.toString(),signal:AbortSignal.timeout(20000)});
 const data=await response.json();if(!response.ok||data.error)throw new Error(data.error_description||data.error?.message||data.error||`Token refresh failed (${response.status}).`);
 const next={...a,accessToken:data.access_token||data.data?.access_token||a.accessToken,refreshToken:data.refresh_token||data.data?.refresh_token||a.refreshToken,expiresAt:data.expires_in?new Date(Date.now()+Number(data.expires_in)*1000).toISOString():a.expiresAt,lastRefreshAt:new Date().toISOString()};
 secrets.socialAccounts[provider]=next;return next;
}
async function syncAnalytics(provider,secrets,saveSecrets){
 if(!['youtube','tiktok'].includes(provider))throw new Error('Native analytics sync is currently available for YouTube and TikTok only.');
 const account=secrets.socialAccounts?.[provider];if(!account?.accessToken)throw new Error(`Connect ${PROVIDERS[provider].label} first.`);
 const token=await refreshToken(provider,secrets);await saveSecrets(secrets);
 let result;
 if(provider==='youtube'){
  const channelRes=await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true',{headers:{Authorization:`Bearer ${token.accessToken}`},signal:AbortSignal.timeout(20000)});const channel=await channelRes.json();if(!channelRes.ok)throw new Error(channel.error?.message||`YouTube API error (${channelRes.status}).`);
  const c=channel.items?.[0];if(!c)throw new Error('No YouTube channel was returned for this account.');
  result={provider,accountName:c.snippet?.title||token.accountName,channelId:c.id,subscribers:Number(c.statistics?.subscriberCount||0),views:Number(c.statistics?.viewCount||0),videos:Number(c.statistics?.videoCount||0),hiddenSubscribers:!!c.statistics?.hiddenSubscriberCount,source:'YouTube Data API v3',syncedAt:new Date().toISOString()};
 } else {
  const url='https://open.tiktokapis.com/v2/video/list/?fields=id,title,create_time,view_count,like_count,comment_count,share_count';const response=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${token.accessToken}`,'Content-Type':'application/json'},body:JSON.stringify({max_count:20}),signal:AbortSignal.timeout(20000)});const data=await response.json();if(!response.ok||data.error?.code&&data.error.code!=='ok')throw new Error(data.error?.message||`TikTok API error (${response.status}).`);
  const videos=data.data?.videos||[];result={provider,accountName:token.accountName,videos:videos.length,views:videos.reduce((n,v)=>n+Number(v.view_count||0),0),likes:videos.reduce((n,v)=>n+Number(v.like_count||0),0),comments:videos.reduce((n,v)=>n+Number(v.comment_count||0),0),shares:videos.reduce((n,v)=>n+Number(v.share_count||0),0),source:'TikTok Display API · latest returned videos',syncedAt:new Date().toISOString()};
 }
 const current=secrets.socialAccounts[provider];current.lastSyncedAt=result.syncedAt;current.lastAnalytics={...result};await saveSecrets(secrets);return result;
}
module.exports={PROVIDERS,publicStatus,connect,refreshToken,syncAnalytics};
