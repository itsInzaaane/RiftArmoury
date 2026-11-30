'use strict';
/* RiftArmoury v1.34.2: replaceable public card metadata belongs in IndexedDB,
 * not beside irreplaceable inventory/deck data in localStorage.
 * No user collection records are read, changed or deleted by this module. */
(function(){
 const NAME='RiftArmouryPublicCache', STORE='metadata';
 const CACHES=['riftvault-cardcatalogue-v1','riftvault-rune-catalogue-v111','riftvault-rifthunt-catalogue-v113','riftvault-price-feed-v120-signature','riftarmoury-role-text-v1334','riftarmoury-auto-costs-v1331'];
 let dbPromise;
 function open(){
  if(!('indexedDB' in window))return Promise.reject(new Error('IndexedDB unavailable'));
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   const request=indexedDB.open(NAME,1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE);};
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error||new Error('Public cache database inaccessible'));
  }).catch(e=>{dbPromise=null;throw e;});
  return dbPromise;
 }
 async function read(key){const db=await open();return new Promise((resolve,reject)=>{
  const request=db.transaction(STORE,'readonly').objectStore(STORE).get(key);
  request.onsuccess=()=>resolve(request.result||null);
  request.onerror=()=>reject(request.error);
 });}
 async function put(key,value){if(!CACHES.includes(key))throw new Error('Unrecognised public cache');const db=await open();await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(value,key);
  tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
 });return true;}
 async function migrate(){
  // Read old cache before removing it; only evict after successfully writing to IndexedDB.
  let count=0;
  for(const key of CACHES){
   let legacy=null;
   try{legacy=localStorage.getItem(key);}catch(e){}
   if(!legacy)continue;
   try{
    // A fresh feed may already have been written to IndexedDB. Preserve it.
    const newer=await read(key);
    if(newer===null){await put(key,legacy);}
    if(await read(key)!==null){localStorage.removeItem(key);count++;}
   }catch(e){console.warn('Could not migrate replaceable cache',key,e);}
  }
  return count;
 }
 function putSoon(key,value){
  if(!CACHES.includes(key))return;
  // Failure never affects collections; we can re-download public data later.
  void put(key,value).catch(e=>console.warn('Public metadata cache unavailable',key,e));
 }
 window.RiftArmouryPublicCache={keys:CACHES,read,put,putSoon,migrate};
})();
