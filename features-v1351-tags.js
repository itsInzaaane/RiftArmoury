'use strict';
/* RiftArmoury v1.35.1 — read-only Riftbound Tag Explorer and card-detail evidence.
   This additive layer does not write localStorage, inventory, roles or deck requirements. */
(function(){
 const tagger=window.RiftArmouryTags;
 if(!tagger)return;
 const safe=v=>escapeHtml(String(v??'')),norm=v=>normalizeName(String(v||''));
 const ux={query:'',tag:'',category:'',show:'all',limit:60};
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
   if(cache.has(key))return {info,result:cache.get(key)};
   if(cache.size>7000)cache.clear();
   const result=tagger.classify({text:info.text,source:info.source,keywords:info.keywords});
   cache.set(key,result);return {info,result};
 }
 function pill(label,cls=''){return `<span class="rv1351-pill ${cls}">${safe(label)}</span>`;}
 function cardTags(name,p,{compact=false}={}){
   const {info,result}=cardResult(name,p);
   const main=result.effectTags.map(t=>pill(t.name));
   const words=result.keywords.map(t=>pill(t,'official'));
   const details=compact?'':`<p class="muted micro">Ability source: ${safe(info.source)}. Matching is heuristic; printed keywords and official errata should be checked.</p>`;
   const evidence=compact?'':result.effectTags.map(t=>`<details class="rv1351-evidence"><summary>${safe(t.name)} · ${t.confidence==='conditional'?'Conditional':'Text-linked'}</summary><blockquote>${safe(t.evidence)}</blockquote></details>`).join('');
   return `<section class="rv1351-tags"><h3>Riftbound effect tags</h3>${main.length?`<div class="rv1351-pills">${main.join('')}</div>`:`<p class="muted small">${result.unclassified?'Ability text unavailable — not automatically classified.':'No confidently matched effect tags. This is not evidence the card has no useful ability.'}</p>`}
     ${result.keywords.length?`<h4>Printed keyword candidates</h4><div class="rv1351-pills">${words.join('')}</div>`:''}
     ${details}${evidence}</section>`;
 }
 function cardTile(g){const p=g.defaultPrint||printingsFor(g.name)[0],{info,result}=cardResult(g.name,p);
   const chips=result.effectTags.slice(0,4).map(t=>pill(t.name)).join('');
   return `<article class="rv1351-tile"><button type="button" class="rv1351-art" data-action="rv1351-open-card" data-name="${safe(g.name)}" data-id="${safe(p?.id||'')}">${p?cardArt(p):'◈'}</button><div class="rv1351-tile-body"><button type="button" class="rv1351-title" data-action="rv1351-open-card" data-name="${safe(g.name)}" data-id="${safe(p?.id||'')}">${safe(g.name)}</button><div class="muted micro">${safe(info.code||'Collector code unavailable')}</div><div class="rv1351-pills">${chips||pill(result.available?'No supported match':'Missing ability data','unknown')}${result.effectTags.length>4?pill('+'+(result.effectTags.length-4)+' more'):''}</div>${result.keywords.length?`<div class="muted micro">Keywords: ${safe(result.keywords.join(', '))}</div>`:''}<button type="button" class="btn btn-small btn-ghost" data-action="rv1351-evidence" data-name="${safe(g.name)}" data-id="${safe(p?.id||'')}">Tag evidence ›</button></div></article>`;
 }
 function entries(){
   const stamp=catalog.length+'|'+Object.keys(state.printings||{}).length;
   if(stamp!==cacheStamp){cache.clear();cacheStamp=stamp;}
   const q=norm(ux.query),tag=ux.tag,cat=ux.category;
   return catalogNames().filter(g=>{
     if(q&&!norm(g.name).includes(q)&&!norm(g.defaultPrint?.code||'').includes(q))return false;
     const {result}=cardResult(g.name,g.defaultPrint);
     if(tag&&!result.effectTags.some(t=>t.name===tag))return false;
     if(cat&&!result.effectTags.some(t=>t.category===cat))return false;
     if(ux.show==='classified'&&!result.effectTags.length)return false;
     if(ux.show==='missing'&&!result.unclassified)return false;
     return true;
   });
 }
 function explorer(){return `<div class="rv135-head"><h2>Riftbound Tags</h2><p class="muted small">Browse card-effect tags and supporting ability text. This is an automatic, non-authoritative classification layer; your existing 27 roles and manual overrides remain unchanged.</p></div>
   <div class="panel rv1351-filters"><label class="form-field"><span>Search cards or collector code</span><input id="rv1351-search" class="input" placeholder="Jinx, OGN-001..." value="${safe(ux.query)}"></label>
   <label class="form-field"><span>Effect category</span><select class="select" id="rv1351-category"><option value="">All categories</option>${Object.keys(tagger.groups).map(k=>`<option value="${safe(k)}" ${ux.category===k?'selected':''}>${safe(k)}</option>`).join('')}</select></label>
   <label class="form-field"><span>Effect tag</span><select class="select" id="rv1351-tag"><option value="">All effect tags</option>${tagger.ALL.map(k=>`<option value="${safe(k)}" ${ux.tag===k?'selected':''}>${safe(k)}</option>`).join('')}</select></label>
   <label class="form-field"><span>Data status</span><select class="select" id="rv1351-status"><option value="all">All cards</option><option value="classified" ${ux.show==='classified'?'selected':''}>With matched effects</option><option value="missing" ${ux.show==='missing'?'selected':''}>Missing ability text</option></select></label></div>
   <div class="row-between wrap mb18"><p class="muted small" id="rv1351-count" role="status">Evaluating loaded cards…</p><button class="btn btn-ghost" data-action="rv1351-export">↧ Export loaded mapping CSV</button></div>
   <div id="rv1351-results"></div><p class="muted micro">Each visible card is a catalogue card name with its default printing. Alternate-art printings retain their exact image and code; if ability text differs or is ambiguous, review the printed card. This screen does not change stock or deck requirements.</p>`;
 }
 function drawResults(){const node=document.getElementById('rv1351-results');if(!node)return;const cards=entries();const shown=cards.slice(0,ux.limit);
   node.innerHTML=shown.length?`<div class="rv1351-grid">${shown.map(cardTile).join('')}</div>${cards.length>shown.length?'<button type="button" class="btn btn-ghost rv1351-showmore" data-action="rv1351-more">Show more</button>':''}`:'<div class="empty"><h3>No matching cards</h3><p>Try a different tag, search or data-status filter.</p></div>';
   const status=document.getElementById('rv1351-count');if(status)status.textContent=`${cards.length} matching card names · ${shown.length} shown · ${catalog.length} catalogue printings loaded`;
 }
 // Wrap the existing Workshop render and card modal without changing either data model.
 const originalRender=render;
 render=function(){const res=originalRender();if(ui.tab==='workshop'){
   const nav=document.querySelector('#main .rv134-nav');if(nav&&!nav.querySelector('[data-mode="tags"]'))nav.insertAdjacentHTML('beforeend',`<button type="button" data-action="rv134-mode" data-mode="tags" class="btn ${window.RiftArmoury134?.workshop?.mode==='tags'?'btn-primary':'btn-ghost'}">Riftbound Tags</button>`);
   if(window.RiftArmoury134?.workshop?.mode==='home'){
     const tiles=document.querySelector('#main .rv134-home-grid');if(tiles&&!tiles.querySelector('[data-mode="tags"]'))tiles.insertAdjacentHTML('beforeend',`<button class="rv134-mode-card" data-action="rv134-mode" data-mode="tags"><span>⌗</span><strong>Riftbound Tags</strong><small>Explore card mechanics and evidence from the loaded catalogue.</small></button>`);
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
 document.addEventListener('change',event=>{const target=event.target;const map={'rv1351-tag':'tag','rv1351-category':'category','rv1351-status':'show'};if(map[target.id]){ux[map[target.id]]=target.value;ux.limit=60;drawResults();}},true);
 document.addEventListener('click',event=>{
   const el=event.target.closest('[data-action^="rv1351-"]');if(!el)return;
   event.preventDefault();event.stopImmediatePropagation();
   try{const a=el.dataset.action;
     if(a==='rv1351-more'){ux.limit+=60;drawResults();}
     else if(a==='rv1351-evidence'||a==='rv1351-open-card')showModal('card',{name:el.dataset.name,printingId:el.dataset.id||null});
     else if(a==='rv1351-export')exportCSV();
   }catch(error){console.error('Riftbound Tags feature error',error);toast('Unable to complete tag action.',true);}
 },true);
 function csv(v){return '"'+String(v??'').replace(/"/g,'""')+'"';}
 function exportCSV(){
  const rows=[['Card name','Collector code','Matched effect tags','Printed keyword candidates','Ability data status','Source','Evidence (abbreviated)']];
  for(const g of catalogNames()){
    const {info,result}=cardResult(g.name,g.defaultPrint);
    rows.push([g.name,info.code,result.effectTags.map(t=>t.name).join(' | '),result.keywords.join(' | '),result.unclassified?'No reliable ability text':'Text available; not independently verified',info.source,result.effectTags.map(t=>t.name+': '+t.evidence).join(' | ').slice(0,2000)]);
  }
  const blob=new Blob(['\ufeff'+rows.map(r=>r.map(csv).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='RiftArmoury-v1.35.1-Loaded-Card-Tags.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
 }
 window.RiftArmouryTagExplorer={version:'1.35.1',cardResult,explorer,exportCSV,ui:ux};
})();
