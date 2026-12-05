'use strict';
/* RiftArmoury v1.35.2: unified 56 Riftbound-specific Strategic Roles.
 * Legacy 27-role records are never deleted or silently overwritten.
 * Card effects are heuristic text matches, not verified rulings. */
(function(){
 const TAGS=window.RiftArmouryTags;
 if(!TAGS)throw Error('Riftbound Strategic Roles classifier must load first');
 const GROUPS=Object.entries(TAGS.groups).map(([name,roles])=>({name,roles:[...roles]}));
 const ROLES=[...TAGS.ALL];
 const STORE_V2='riftboundRolesV1352';
 // Convert only near-exact, manually chosen old roles. Broad roles are review-only.
 const DIRECT_MIGRATION=Object.freeze({'Card Draw':'Card Draw','Direct Damage':'Direct Damage','Healing':'Healing',
 'Cost Reduction':'Cost Reduction','Unit Generation':'Unit Generation'});
 const OLD_ROLE={'Early pressure':'Early Pressure','Card draw':'Card Draw','Finisher':'Late Game','Resource support':'Resource Support'};
 const STORE='riftarmoury-role-text-v1334',STALE=7*86400000;
 const SOURCES=[{name:'Riot-gallery community export',url:'https://raw.githubusercontent.com/Dystorted888/riftbound-card-data/main/data/cards.json'},
  {name:'Community card and errata export',url:'https://github.com/LouisCourrian/riftbound-cards/releases/latest/download/cards.json'}];
 const norm=s=>normalizeName(String(s||''));
 const code=s=>normalizedCode(String(s||''));
 const safe=s=>escapeHtml(String(s??''));
 let rows=[],byCode=new Map(),byName=new Map(),status='loading',source='',updated=0,working=null;
 function entryName(row){
  if(typeof row.display_name==='string'&&row.display_name.trim())return row.display_name.trim();
  if(typeof row.fullName==='string'&&row.fullName.trim())return row.fullName.trim();
  if(typeof row.full_name==='string'&&row.full_name.trim())return row.full_name.trim();
  const name=String(row.name||'').trim(),subtitle=String(row.subtitle||'').trim();
  return subtitle&&name&&!norm(name).includes(norm(subtitle))?name+', '+subtitle:name;
 }
 function entryCode(row){return code(row.public_code||row.cardCode||row.card_code||row.publicCode||row.code||'');}
 // Riot's gallery snapshot uses {text:{plain,rich}}, not a top-level string.
 // Use corrected/errata text first where a feed explicitly provides it.
 function plainHtml(value){
  return String(value||'').replace(/<\s*br\s*\/?\s*>/gi,'\n').replace(/<\/\s*(?:p|div|li)\s*>/gi,'\n')
   .replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/gi,' ').replace(/&amp;/gi,'&')
   .replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"')
   .replace(/&#(?:39|x27);/gi,"'").replace(/&#(\d+);/gi,(_,n)=>{const v=Number(n);return v>31&&v<0x110000?String.fromCodePoint(v):' ';})
   .replace(/[ \t]+/g,' ').trim();
 }
 function readTextField(value,depth=0){
  if(typeof value==='string')return value.trim();
  if(!value||depth>3)return '';
  if(Array.isArray(value))return value.map(x=>readTextField(x,depth+1)).filter(Boolean).join('\n').trim();
  if(typeof value==='object'){
   for(const key of ['plain','plainText','plain_text','corrected','effective','rulesText','abilityText','description','effect','body','value','text','rich','html']){
    if(!(key in value))continue;
    const txt=readTextField(value[key],depth+1);
    if(txt){return key==='rich'||key==='html'?plainHtml(txt):txt;}
   }
  }
  return '';
 }
 function abilityText(row){
  const attr=row.attributes&&typeof row.attributes==='object'?row.attributes:{};
  const candidates=[row.abilityEffective,row.abilityCorrected,row.ability_effective,row.ability_corrected,
   row.rulesText,row.rules_text,row.abilityText,row.cardText,row.abilityOriginal,row.ability_original,
   row.ability,row.text,row.abilities,row.effect,row.description,
   attr.abilityEffective,attr.ability,attr.rulesText,attr.text];
  for(const field of candidates){const value=readTextField(field);if(value.length>=3)return value.slice(0,3000);}
  return '';
 }
 function extract(data){
  const all=Array.isArray(data)?data:Array.isArray(data?.cards)?data.cards:
   Array.isArray(data?.data?.cards)?data.data.cards:Array.isArray(data?.data)?data.data:[];
  return all.filter(r=>r&&typeof r==='object')
   .map(r=>({name:norm(entryName(r)),code:entryCode(r),text:abilityText(r),type:String(r.cardType||r.card_type||r.type||'')}))
   .filter(r=>(r.name||r.code)&&r.text);
 }
 function indexRows(items){const codes=new Map(),names=new Map();
  const add=(map,key,r)=>{if(!key)return;if(!map.has(key)){map.set(key,r);return;}const old=map.get(key);if(old&&old.text!==r.text)map.set(key,null);};
  for(const r of items){add(codes,r.code,r);add(names,r.name,r);}rows=items;byCode=codes;byName=names;
 }
 function fromLocal(name,entry){const candidates=entry?.code?eligiblePrintings(entry):printingsFor(name);const texts=new Set();let found=null;
  for(const p of candidates){const txt=abilityText(p);if(txt){texts.add(txt);found={name:norm(name),code:code(p.code),text:txt,type:p.type};}}
  return texts.size===1?found:null;
 }
 function lookup(name,entry){if(entry?.code){const fixed=byCode.get(code(entry.code));if(fixed)return fixed;if(byCode.has(code(entry.code)))return null;}
  const prints=entry?eligiblePrintings(entry):printingsFor(name);
  for(const p of prints){const fixed=byCode.get(code(p.code));if(fixed)return fixed;if(byCode.has(code(p.code)))return null;}
  const direct=byName.get(norm(name));if(direct)return direct;if(byName.has(norm(name)))return null;
  return fromLocal(name,entry);
 }

 function insights(){return state.cardInsights||(state.cardInsights={});}
 function insight(name){return insights()[norm(name)]||{};}
 function storedRoles(arr){return Array.isArray(arr)?[...new Set(arr.filter(x=>ROLES.includes(x)))]:[];}
 function legacy(name){const note=insight(name),known=[];
  const old=[...(Array.isArray(note.roles)?note.roles:[]),...(Array.isArray(note.roleOverrides?.add)?note.roleOverrides.add:[]),...(note.role?[note.role]:[])];
  for(const val of old){const label=OLD_ROLE[val]||val;if(label&&!known.includes(label))known.push(label);}
  const migrated=known.map(v=>({old:v,to:DIRECT_MIGRATION[v]||null,status:DIRECT_MIGRATION[v]?'Safe equivalent':'Review manually'}));
  for(const val of (note.roleOverrides?.remove||[])){const label=OLD_ROLE[val]||val;if(label&&!migrated.some(m=>m.old===label&&m.kind==='removed'))migrated.push({old:label,to:DIRECT_MIGRATION[label]||null,status:'Previously removed',kind:'removed'});}
  return migrated;
 }
 function automaticFor(name,entry){const item=lookup(name,entry),auto=item?TAGS.classify({text:item.text,source:source||'Available catalogue text'}):null;
  return auto?.effectTags?.map(t=>({role:t.name,category:t.category,evidence:t.evidence,confidence:t.confidence,kind:'Printed effect suggestion'}))||[];
 }
 function details(name,entry){const note=insight(name),automatic=automaticFor(name,entry),old=legacy(name),fresh=note[STORE_V2];
  const suggested=automatic.map(t=>t.role),chosen=new Set(suggested);
  if(fresh){for(const x of storedRoles(fresh.add))chosen.add(x);for(const x of storedRoles(fresh.remove))chosen.delete(x);}
  else{for(const x of old)if(x.to&&x.kind!=='removed')chosen.add(x.to);for(const x of old)if(x.to&&x.kind==='removed')chosen.delete(x.to);}
  return {selected:[...chosen],automatic,source:lookup(name,entry)?.text?'community-or-catalogue-text':'unknown',
   notes:note.note||'',note,legacy:old,needsReview:!fresh?.reviewed&&old.some(x=>!x.to),
   manualAdded:storedRoles(fresh?.add),manualRemoved:storedRoles(fresh?.remove),
   change: fresh?.autoSnapshot?{before:fresh.autoSnapshot,after:suggested,
    added:suggested.filter(x=>!fresh.autoSnapshot.includes(x)),removed:fresh.autoSnapshot.filter(x=>!suggested.includes(x))}:null};
 }
 function saveSelection(name,chosen,noteText,extras={}){
  const key=norm(name),existing=insight(name),before=JSON.parse(JSON.stringify(existing));
  const auto=automaticFor(name).map(x=>x.role),want=storedRoles(chosen);
  const entry={...existing,...extras,note:String(noteText??existing.note??'').slice(0,500),
   [STORE_V2]:{version:1,reviewed:true,add:want.filter(x=>!auto.includes(x)),remove:auto.filter(x=>!want.includes(x)),
    autoSnapshot:auto,editedAt:new Date().toISOString()}};
  insights()[key]=entry;
  if(!save()){if(Object.keys(before).length)insights()[key]=before;else delete insights()[key];return {saved:false,...details(name)};}
  window.RiftArmouryTagExplorer?.invalidate?.();
  return {saved:true,...details(name)};
 }
 function reset(name){const key=norm(name),existing=insight(name),before=JSON.parse(JSON.stringify(existing));
  insights()[key]={...existing,[STORE_V2]:{version:1,reviewed:true,add:[],remove:[],autoSnapshot:automaticFor(name).map(x=>x.role),editedAt:new Date().toISOString()}};
  if(!save()){if(Object.keys(before).length)insights()[key]=before;else delete insights()[key];return {saved:false,...details(name)};}
  window.RiftArmouryTagExplorer?.invalidate?.();
  return {saved:true,...details(name)};
 }
 function cardsForRoles(name){return details(name).selected;}
 function renderBadges(name,entry){const d=details(name,entry);return d.selected.length?`<span class="rv1333-tags">${d.selected.map(r=>`<span class="rv1333-tag">${safe(r)}</span>`).join('')}</span>`:'<span class="muted micro">No roles identified</span>';}
 function audit(names){const output={total:0,matched:0,missing:0,review:0,changed:0,items:[]};
  for(const name of names){const d=details(name);output.total++;if(d.source==='unknown')output.missing++;
   if(d.automatic.length)output.matched++;if(d.needsReview)output.review++;
   if(d.change&&(d.change.added.length||d.change.removed.length))output.changed++;
   if(d.needsReview||d.source==='unknown'||(d.change&&(d.change.added.length||d.change.removed.length)))output.items.push({name,missing:d.source==='unknown',review:d.needsReview,change:d.change});
  }return output;
 }
 function notify(){try{window.dispatchEvent(new CustomEvent('riftarmoury:roles-updated',{detail:{count:rows.length,status,source}}));}catch(e){console.warn('Role update event unavailable',e);}}
 function readCache(){try{const obj=JSON.parse(localStorage.getItem(STORE)||'null');if(obj?.rows&&Array.isArray(obj.rows)){indexRows(obj.rows);source=String(obj.source||'Cached card text');updated=Number(obj.updated)||0;status='ready';}}catch(e){console.warn('Role cache not available',e);}}
 async function refresh(force=false){if(working)return working;if(!force&&rows.length>200&&Date.now()-updated<STALE){status='ready';return {count:rows.length,source};}
  status='loading';working=(async()=>{for(const item of SOURCES){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
   try{const response=await fetch(item.url,{cache:force?'reload':'default',signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status);
    const fetched=extract(await response.json());if(fetched.length<150)throw Error('Incomplete card-text snapshot: '+fetched.length);
    indexRows(fetched);source=item.name;status='ready';updated=Date.now();window.RiftArmouryPublicCache?.putSoon(STORE,JSON.stringify({rows,source,updated}));notify();return {count:rows.length,source};
   }catch(e){console.warn('Role text source unavailable:',item.name,e);}finally{clearTimeout(timer);}
  }status=rows.length?'ready':'unavailable';notify();return {count:rows.length,source};})().finally(()=>{working=null;});return working;
 }
 function ingest(data){const parsed=extract(data);indexRows(parsed);source='Injected dataset';status='ready';updated=Date.now();notify();return parsed.length;}

 window.RiftArmouryRoles={version:'1.35.2',groups:GROUPS,roles:ROLES,lookup,suggested:automaticFor,details,saveSelection,reset,renderBadges,
  refresh,status:()=>({status,source,count:rows.length,updated}),ingest,extract,legacy,audit};
 readCache();
 window.RiftArmouryPublicCache?.read(STORE).then(raw=>{
  if(rows.length||!raw)return;
  const obj=JSON.parse(raw);
  if(obj?.rows&&Array.isArray(obj.rows)){indexRows(obj.rows);source=String(obj.source||'Cached card text');updated=Number(obj.updated)||0;status='ready';notify();}
 }).catch(e=>console.warn('Optional cached role text unavailable',e));
 Promise.resolve().then(()=>refresh(false)).catch(e=>console.warn('Role loading issue',e));
})();
