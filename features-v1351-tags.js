'use strict';
/* v1.35.2 unified Riftbound Strategic Roles Explorer + accuracy review.
   Editing uses the existing verified Role editor; browsing never mutates inventory. */
(function(){
 const tagger=window.RiftArmouryTags;
 if(!tagger)return;
 const safe=v=>escapeHtml(String(v??'')),norm=v=>normalizeName(String(v||''));
 const ux={query:'',tag:'',category:'',show:'all',domain:'',kind:'',maxCost:'',limit:60};
 const cache=new Map();let cacheStamp='';
 const catalogNames=()=>getNamesForSearch().filter(c=>c?.name);
 const isPrinting=p=>p&&typeof p==='object'&&p.name;
 function cardData(name,p){
   const preferred=p||printingsFor(name).find(x=>!x.isAltArt&&!x.isVariant)||printingsFor(name)[0]||null;
   const code=String(preferred?.code||'');
   const doc=window.RiftArmouryRoles?.lookup(name,code?{code}:null);
   const raw=doc?.text||preferred?.abilityEffective||preferred?.abilityText||preferred?.rulesText||'';
   const text=typeof raw==='string'?raw:typeof raw?.plain==='string'?raw.plain:'';
   const source=doc?.text?(window.RiftArmouryRoles?.status?.()?.source||'Community card data')+' · not independently verified':text?'Catalogue field · not independently verified':'No reliable ability text';
   return {name,printing:preferred,text,code,source,keywords:preferred?.keywords||preferred?.keyword||[]};
 }
 function cardResult(name,p){
   const info=cardData(name,p);const key=norm(name)+'|'+info.code+'|'+info.text+'|'+JSON.stringify(info.keywords);
   if(cache.has(key)){const result=cache.get(key),details=window.RiftArmouryRoles.details(name,info.code?{code:info.code}:null);return {info,result:{...result,selected:details.selected,automatic:details.automatic,manualAdded:details.manualAdded,manualRemoved:details.manualRemoved,needsReview:details.needsReview,legacy:details.legacy,change:details.change}};}
   if(cache.size>7000)cache.clear();
   const auto=tagger.classify({text:info.text,source:info.source,keywords:info.keywords});
   const details=window.RiftArmouryRoles.details(name,info.code?{code:info.code}:null);
   const result={...auto,selected:details.selected,automatic:details.automatic,manualAdded:details.manualAdded,manualRemoved:details.manualRemoved,needsReview:details.needsReview,legacy:details.legacy,change:details.change};
   cache.set(key,result);return {info,result};
 }
 function pill(label,cls=''){return `<span class="rv1351-pill ${cls}">${safe(label)}</span>`;}
 function cardTags(name,p,{compact=false}={}){
   const {info,result}=cardResult(name,p);
   const main=result.selected.map(t=>pill(t,result.manualAdded.includes(t)?'manual':''));
   const words=result.keywords.map(t=>pill(t,'official'));
   const evidence=compact?'':result.selected.map(t=>{
    const match=result.automatic.find(x=>x.role===t);
    return `<details class="rv1351-evidence"><summary>${safe(t)} · ${match?'Auto · '+match.confidence:'Manual'}</summary><blockquote>${safe(match?.evidence||'User-selected role. No matching ability text established.')}</blockquote></details>`;
   }).join('');
   const pending=result.needsReview?result.legacy.filter(x=>!x.to):[];
   const changes=result.change?.added?.length||result.change?.removed?.length;
   return `<section class="rv1351-tags"><div class="row-between wrap"><h3>Riftbound Strategic Roles</h3><button type="button" class="btn btn-small btn-primary" data-action="rv133-edit-from-detail" data-name="${safe(name)}" data-printing="${safe(p?.id||'')}">Edit roles</button></div>
    ${main.length?`<div class="rv1351-pills">${main.join('')}</div>`:`<p class="muted small">${result.unclassified?'Ability text unavailable — no automatic roles.':'No supported role detected. Manual selection is available.'}</p>`}
    ${result.keywords.length?`<h4>Printed keyword candidates (separate)</h4><div class="rv1351-pills">${words.join('')}</div>`:''}
    ${pending.length?`<p class="rv1352-review-note">${pending.length} old manual roles need review: ${safe(pending.map(x=>x.old).join(', '))}. Old settings remain in backup.</p>`:''}
    ${changes?`<p class="rv1352-review-note">Automatic role suggestions have changed since your last edit; manual decisions remain in place.</p>`:''}
    ${!compact?`<p class="muted micro">Ability source: ${safe(info.source)}. Automatic roles are heuristic, not official rulings. Your manual edits take priority.</p>${p?.id?`<button type="button" class="btn btn-small btn-ghost" data-action="image-preview" data-id="${safe(p.id)}" aria-label="View ${safe(name)} full card artwork">⌕ View full card artwork</button>`:''}`:''}${evidence}</section>`;
 }
 function cardTile(g){const p=g.defaultPrint||printingsFor(g.name)[0],{info,result}=cardResult(g.name,p);
   const chips=result.selected.slice(0,4).map(t=>pill(t,result.manualAdded.includes(t)?'manual':'')).join('');
   return `<article class="rv1351-tile"><button type="button" class="rv1351-art" data-action="${p?.id?'image-preview':'rv1351-open-card'}" data-name="${safe(g.name)}" data-id="${safe(p?.id||'')}" aria-label="View ${safe(g.name)} full card artwork">${p?cardArt(p):'◈'}</button><div class="rv1351-tile-body"><button type="button" class="rv1351-title" data-action="rv1351-open-card" data-name="${safe(g.name)}" data-id="${safe(p?.id||'')}">${safe(g.name)}</button><div class="muted micro">${safe(info.code||'Collector code unavailable')}</div><div class="rv1351-pills">${chips||pill(result.available?'No supported match':'Missing ability data','unknown')}${result.selected.length>4?pill('+'+(result.selected.length-4)+' more'):''}</div>${result.keywords.length?`<div class="muted micro">Keywords: ${safe(result.keywords.join(', '))}</div>`:''}<button type="button" class="btn btn-small btn-ghost" data-action="rv1351-evidence" data-name="${safe(g.name)}" data-id="${safe(p?.id||'')}">Role evidence ›</button></div></article>`;
 }
 function entries(){
   const stamp=catalog.length+'|'+Object.keys(state.printings||{}).length+'|'+window.RiftArmouryRoles?.status()?.updated;
   if(stamp!==cacheStamp){cache.clear();cacheStamp=stamp;}
   const q=norm(ux.query),tag=ux.tag,cat=ux.category;
   return catalogNames().filter(g=>{
     const p=g.defaultPrint||printingsFor(g.name)[0];
     if(q&&!norm(g.name).includes(q)&&!norm(p?.code).includes(q))return false;
     if(ux.kind&&norm(p?.type)!==norm(ux.kind))return false;
     if(ux.domain){const domains=window.RiftVault132?.domains?.(p)||[];if(!domains.some(d=>norm(d)===norm(ux.domain)))return false;}
     if(ux.maxCost!==''){const num=window.RiftArmouryAutoCosts?.lookup?.(g.name,{code:p?.code})?.energy;
       if(num===null||num===undefined||!Number.isFinite(Number(num))||Number(num)>Number(ux.maxCost))return false;}
     const {result}=cardResult(g.name,p);
     if(tag&&!result.selected.includes(tag))return false;
     if(cat&&!result.selected.some(t=>tagger.groups[cat]?.includes(t)))return false;
     if(ux.show==='classified'&&!result.selected.length)return false;
     if(ux.show==='missing'&&!result.unclassified)return false;
     if(ux.show==='review'&&!result.needsReview)return false;
     if(ux.show==='changed'&&!(result.change?.added?.length||result.change?.removed?.length))return false;
     if(ux.show==='unclassified'&&result.selected.length)return false;
     return true;
   });
 }
 function explorer(){return `<div class="rv135-head"><h2>Riftbound Strategic Roles</h2><p class="muted small">One shared 56-role system across the card editor, Deck Doctor, generator and Synergy Explorer. Automatic roles depend on available ability text and can be corrected manually. Old 27-role data is retained for review.</p></div>
   <div class="panel rv1351-filters"><label class="form-field"><span>Search cards or collector code</span><input id="rv1351-search" class="input" placeholder="Jinx, OGN-001..." value="${safe(ux.query)}"></label>
   <label class="form-field"><span>Strategic Role category</span><select class="select" id="rv1351-category"><option value="">All categories</option>${Object.keys(tagger.groups).map(k=>`<option value="${safe(k)}" ${ux.category===k?'selected':''}>${safe(k)}</option>`).join('')}</select></label>
   <label class="form-field"><span>Strategic Role</span><select class="select" id="rv1351-tag"><option value="">All roles</option>${tagger.ALL.map(k=>`<option value="${safe(k)}" ${ux.tag===k?'selected':''}>${safe(k)}</option>`).join('')}</select></label>
   <label class="form-field"><span>Role accuracy / migration</span><select class="select" id="rv1351-status"><option value="all">All cards</option><option value="classified" ${ux.show==='classified'?'selected':''}>With roles</option><option value="unclassified" ${ux.show==='unclassified'?'selected':''}>Unclassified</option><option value="missing" ${ux.show==='missing'?'selected':''}>Missing ability text</option><option value="review" ${ux.show==='review'?'selected':''}>Legacy roles to review</option><option value="changed" ${ux.show==='changed'?'selected':''}>Changed automatic suggestions</option></select></label>
   <label class="form-field"><span>Domain</span><select class="select" id="rv1352-domain"><option value="">All domains</option>${['Fury','Chaos','Calm','Mind','Body','Order'].map(d=>`<option value="${d}" ${ux.domain===d?'selected':''}>${d}</option>`).join('')}</select></label>
   <label class="form-field"><span>Card type</span><select class="select" id="rv1352-kind"><option value="">All types</option>${['Unit','Spell','Gear','Legend','Battlefield','Rune','Champion Unit'].map(d=>`<option value="${safe(d)}" ${ux.kind===d?'selected':''}>${safe(d)}</option>`).join('')}</select></label>
   <label class="form-field"><span>Maximum known Energy cost</span><select class="select" id="rv1352-cost"><option value="">Any / Unknown</option>${[0,1,2,3,4,5,6,7,8].map(n=>`<option value="${n}" ${ux.maxCost===String(n)?'selected':''}>${n} or less</option>`).join('')}</select></label></div>
   <div class="row-between wrap mb18"><p class="muted small" id="rv1351-count" role="status">Evaluating loaded cards…</p><button class="btn btn-ghost" data-action="rv1351-export">↧ Export loaded role mapping CSV</button></div>
   <div id="rv1351-results"></div><p class="muted micro">Roles are shared across equivalent printings by card identity; exact printing artwork is preserved. Classification is heuristic. Unsupported or ambiguous effects remain available for manual review.</p>`;
 }
 function drawResults(){const node=document.getElementById('rv1351-results');if(!node)return;const cards=entries();const shown=cards.slice(0,ux.limit);
   node.innerHTML=shown.length?`<div class="rv1351-grid">${shown.map(cardTile).join('')}</div>${cards.length>shown.length?'<button type="button" class="btn btn-ghost rv1351-showmore" data-action="rv1351-more">Show more</button>':''}`:'<div class="empty"><h3>No matching cards</h3><p>Try a different tag, search or data-status filter.</p></div>';
   const status=document.getElementById('rv1351-count');if(status)status.textContent=`${cards.length} matching card names · ${shown.length} shown · ${catalog.length} catalogue printings loaded`;
 }
 // Wrap the existing Workshop render and card modal without changing either data model.
 const originalRender=render;
 render=function(){const res=originalRender();if(ui.tab==='workshop'){
   const nav=document.querySelector('#main .rv134-nav');if(nav&&!nav.querySelector('[data-mode="tags"]'))nav.insertAdjacentHTML('beforeend',`<button type="button" data-action="rv134-mode" data-mode="tags" class="btn ${window.RiftArmoury134?.workshop?.mode==='tags'?'btn-primary':'btn-ghost'}">Strategic Roles</button>`);
   if(window.RiftArmoury134?.workshop?.mode==='home'){
     const tiles=document.querySelector('#main .rv134-home-grid');if(tiles&&!tiles.querySelector('[data-mode="tags"]'))tiles.insertAdjacentHTML('beforeend',`<button class="rv134-mode-card" data-action="rv134-mode" data-mode="tags"><span>⌗</span><strong>Strategic Roles</strong><small>Explore card mechanics and evidence from the loaded catalogue.</small></button>`);
   }
   if(window.RiftArmoury134?.workshop?.mode==='tags'){
     const main=document.getElementById('main');main.innerHTML=(nav?.outerHTML||'')+explorer();drawResults();
   }
  }return res;};
 const originalModal=renderModal;
 renderModal=function(){const res=originalModal();if(ui.modal?.type==='card'){
   const box=document.querySelector('#modal-root .modal-content');if(box&&!box.querySelector('.rv1351-tags')){
     const name=ui.modal.name,p=printingsFor(name).find(x=>x.id===ui.modal.printingId)||printingsFor(name)[0];
     box.insertAdjacentHTML('beforeend',cardTags(name,p));
   }
  }return res;};
 document.addEventListener('input',event=>{if(event.target.id==='rv1351-search'){ux.query=event.target.value;ux.limit=60;drawResults();}},true);
 document.addEventListener('change',event=>{const target=event.target;const map={'rv1351-tag':'tag','rv1351-category':'category','rv1351-status':'show','rv1352-domain':'domain','rv1352-kind':'kind','rv1352-cost':'maxCost'};if(map[target.id]){ux[map[target.id]]=target.value;ux.limit=60;drawResults();}},true);
 document.addEventListener('click',event=>{
   const el=event.target.closest('[data-action^="rv1351-"]');if(!el)return;
   event.preventDefault();event.stopImmediatePropagation();
   try{const a=el.dataset.action;
     if(a==='rv1351-more'){ux.limit+=60;drawResults();}
     else if(a==='rv1351-evidence'||a==='rv1351-open-card')showModal('card',{name:el.dataset.name,printingId:el.dataset.id||null});
     else if(a==='rv1351-export')exportCSV();
   }catch(error){console.error('Riftbound Strategic Roles feature error',error);toast('Unable to complete tag action.',true);}
 },true);
 function csv(v){return '"'+String(v??'').replace(/"/g,'""')+'"';}
 function exportCSV(){
  const rows=[['Card name','Collector code','Selected strategic roles','Automatic suggested roles','Manual added','Manual removed','Keyword candidates','Review old roles','Ability status','Source','Evidence']];
  for(const g of catalogNames()){
    const {info,result}=cardResult(g.name,g.defaultPrint);
    rows.push([g.name,info.code,result.selected.join(' | '),result.automatic.map(t=>t.role).join(' | '),result.manualAdded.join(' | '),result.manualRemoved.join(' | '),result.keywords.join(' | '),result.needsReview?'Review needed':'',result.unclassified?'No reliable ability text':'Text available; not independently verified',info.source,result.automatic.map(t=>t.role+': '+t.evidence).join(' | ').slice(0,2000)]);
  }
  const blob=new Blob(['\ufeff'+rows.map(r=>r.map(csv).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='RiftArmoury-v1.35.2-Strategic-Roles.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
 }
 window.addEventListener('riftarmoury:roles-updated',()=>{cache.clear();cacheStamp='';if(ui.tab==='workshop'&&window.RiftArmoury134?.workshop?.mode==='tags')drawResults();});
 window.RiftArmouryTagExplorer={version:'1.35.2',cardResult,explorer,exportCSV,ui:ux,invalidate:()=>{cache.clear();cacheStamp='';}};
})();
