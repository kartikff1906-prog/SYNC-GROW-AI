'use strict';
const assert=require('assert');const C=require('../src/cloud-backup-provider-foundation');
const providers=C.listProviders();assert.deepStrictEqual(providers.map(x=>x.id),['google_drive','dropbox','onedrive']);assert(providers.every(x=>!x.connected&&!x.configured&&x.capabilities.pkce));
const a=C.createPkce(),b=C.createPkce();assert.notStrictEqual(a.verifier,b.verifier);assert.strictEqual(a.method,'S256');
for(const id of ['google_drive','dropbox','onedrive']){const req=C.buildAuthorizationRequest(id,{clientId:'test-client',redirectUri:'http://127.0.0.1/callback',state:'state-123',codeVerifier:a.verifier});const u=new URL(req.url);assert.strictEqual(u.searchParams.get('code_challenge_method'),'S256');assert.strictEqual(u.searchParams.get('state'),'state-123');assert(u.searchParams.get('scope'));}
assert(!C.validateCallback('a','b','code').ok);assert(C.validateCallback('a','a','code').ok);assert.throws(()=>C.buildAuthorizationRequest('unknown',{}));
console.log('Cloud backup provider registry, OAuth PKCE request and callback validation checks passed.');
