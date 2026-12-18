'use strict';
const assert=require('assert');const A=require('../src/production-asset-manager');
const db={posts:[{id:'p1',title:'Test'}]};
let r=A.add(db,{postId:'p1',filePath:'/tmp/hero.png',name:'hero.png',size:120,kind:'image'});assert(r.ok);assert.equal(db.posts[0].assetRefs.length,1);assert.equal(A.summary(db).total,1);
assert(A.add(db,{postId:'p1',filePath:'/tmp/hero.png',name:'hero.png',size:120,kind:'image'}).duplicate);
assert(!A.add(db,{postId:'p1',filePath:'/tmp/file.exe',name:'file.exe',size:120,kind:'image'}).ok);
assert(!A.add(db,{postId:'missing',filePath:'/tmp/hero.png',name:'hero.png',size:120,kind:'image'}).ok);
const id=r.asset.id;assert(A.remove(db,id).ok);assert.equal(A.summary(db).total,0);console.log('Production Asset Manager checks passed.');
