'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path=require('path');
const files={
 'riftvault-cardcatalogue-v1':'["legacy-public-cards"]',
 'riftvault-rifthunt-catalogue-v113':'["legacy-printers"]',
 'riftvault-local-v1':'{"stock":{"owned-card~~Normal":2},"decks":[{"id":"d"}],"printings":{}}'
};
const stores=new Map();
const db={
 objectStoreNames:{contains:()=>false},
 createObjectStore(){},
 transaction(){
  const tx={};
  tx.objectStore=()=>({
    put(value,key){setTimeout(()=>{stores.set(key,value);if(tx.oncomplete)tx.oncomplete();},1);},
    get(key){const req={};setTimeout(()=>{req.result=stores.get(key);req.onsuccess?.();},1);return req;}
  });
  return tx;
 }
};
const indexedDB={open(){const req={result:db};setTimeout(()=>{req.onupgradeneeded?.();req.onsuccess?.();},1);return req;}};
const window={indexedDB,localStorage:{getItem:k=>files[k]??null,setItem:(k,v)=>files[k]=String(v),removeItem:k=>delete files[k]}};
const ctx={window,indexedDB,localStorage:window.localStorage,console,setTimeout,clearTimeout,Promise,JSON};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','cache-store-v1342.js'),'utf8'),ctx);
(async()=>{
 const cache=window.RiftArmouryPublicCache;
 assert(cache&&typeof cache.migrate==='function');
 assert.equal(await cache.migrate(),2);
 assert.equal(files['riftvault-local-v1'].includes('owned-card'),true,'User collection must be untouched');
 assert.equal(files['riftvault-cardcatalogue-v1'],undefined);
 assert.equal(files['riftvault-rifthunt-catalogue-v113'],undefined);
 assert.equal(await cache.read('riftvault-cardcatalogue-v1'),'["legacy-public-cards"]');
 assert.equal(await cache.read('riftvault-rifthunt-catalogue-v113'),'["legacy-printers"]');
 // A later new feed overwrites only its own public cache, never collection.
 assert.equal(await cache.put('riftvault-rifthunt-catalogue-v113','["new-feed"]'),true);
 assert.equal(await cache.read('riftvault-rifthunt-catalogue-v113'),'["new-feed"]');
 assert(files['riftvault-local-v1'].includes('owned-card'));
 console.log('PASS: public caches migrate to separate store; readback verified; new feed updates; user collection untouched');
})().catch(e=>{console.error(e);process.exitCode=1;});
