'use strict';
/* v1.35 non-destructive Deck Synergy Explorer, Comparison, Missing Cards and testing notes.
 * All analysis is informational. Does not mutate stock, allocations or saved decks
 * except explicitly submitted private notes (verified with the existing save()). */
(function(){
 const E=window.RiftArmourySynergy,RA=window.RiftArmouryRoles,V=window.RiftVault132;
 const W=window.RiftArmoury134?.workshop;
 if(!E||!W)return;
 const n=s=>normalizeName(String(s||'')),s=x=>escapeHtml(String(x??''));
 const ui135={deckA:'',deckB:'',query:'',focus:'',showAll:false,tab:'synergy'};
 let cached=new Map();
 const profile=(name,entry)=>{
  const source=RA?.lookup(name,entry),roleDetail=RA?.details(name,entry),meta=printingsFor(name).find(p=>!p.isAltArt&&!p.isVariant)||printingsFor(name)[0]||null;
  const cost=window.RiftArmouryAutoCosts?.lookup(name,entry);
  const text=source?.text||'';
  const roles=roleDetail?.selected||[];
  const manuallyEdited=Boolean(roleDetail?.note?.roleEditedAt);
  const key=[n(name),text,roles.join('|'),meta?.type,cost?.energy,cost?.power,manuallyEdited].join('\u0001');
  if(cached.has(key))return cached.get(key);
  if(cached.size>3000)cached.clear();
  const p=E.makeProfile({name,code:entry?.code||source?.code||meta?.code||'',type:meta?.type||'',text,roles,
   energy:cost?.energy??null,power:cost?.power??null,
   source:source?.text?`${RA?.status()?.source||'Community/catalogue'} — not independently verified`:'Ability text unavailable',manual:manuallyEdited});
  cached.set(key,p);return p;
 };
 const live=()=>state.decks||[];
 const selected=(key='deckA')=>live().find(d=>d.id===ui135[key])||live()[0]||null;
 const deckOption=(d,selectedId)=>`<option value="${s(d.id)}" ${d.id===selectedId?'selected':''}>${s(d.name)}</option>`;
 const legend=(d)=>d?.entries.find(e=>e.section==='Legend')?.name||'Unknown Legend';
 const entries=(d)=>d?.entries.filter(e=>['MainDeck','Champion'].includes(e.section))||[];
 const art=(name)=>{const p=printingsFor(name).find(p=>p.imageUrl)||null;
  return p?`<button class="rv135-thumb" data-action="rv134-card" data-name="${s(name)}" aria-label="Preview ${s(name)}">${cardArt(p)}</button>`:'';
 };
 const info=(type,txt)=>`<p class="rv135-${type} small">${s(txt)}</p>`;
 const ident=(name)=>{const p=printingsFor(name).find(x=>x.imageUrl)||printingsFor(name)[0];
  return `<button class="rv135-partner" data-action="rv134-card" data-name="${s(name)}" title="Preview ${s(name)}">
    ${p?.imageUrl?`<span>${cardArt(p)}</span>`:''}<span><b>${s(name)}</b><small>${s(p?.code||'Printing unknown')}</small></span></button>`;
 };
 const pairBox=(link)=>`<div class="rv135-link"><div class="row-between wrap"><strong>${s(link.type==='conflict'?'Possible conflict':'Possible interaction')}</strong><span class="rv135-kind ${s(link.type)}">${link.type==='direct'?'Text-linked · conditional':link.type==='conflict'?'Potential conflict':'Strategic · inferred'}</span></div><div class="rv135-partners">${ident(link.from)}<span>→</span>${ident(link.to)}</div><p class="muted small">${s(link.why)}</p><details><summary>See supporting evidence</summary>${link.evidence.map(x=>`<blockquote>${s(x)}</blockquote>`).join('')}<small class="muted">Ability source: ${s(link.source.join(' / '))}</small></details></div>`;
 function synergyView(){const d=selected();if(d)ui135.deckA=d.id;
  const a=d?E.analyse(d,profile):null;
  const all=entries(d);
  const relevant=(a?.links||[]).filter(x=>!ui135.focus||n(x.from)===n(ui135.focus)||n(x.to)===n(ui135.focus));
  return `<div class="rv135-head"><h2>Synergy Explorer</h2><p class="muted small">Understand how cards support one another, with explicit evidence and uncertainty. Card text is sourced from the available catalogue; Riot rulings must still be checked.</p></div>
  ${!d?'<div class="empty">Create or import a deck before exploring synergies.</div>':`<div class="panel rv135-controls"><label class="form-field"><span>Choose a deck</span><select class="select" id="rv135-deck-a">${live().map(x=>deckOption(x,d.id)).join('')}</select></label><label class="form-field"><span>Focus on a card</span><select class="select" id="rv135-focus"><option value="">All recognised relationships</option>${all.map(e=>`<option value="${s(e.name)}" ${n(ui135.focus)===n(e.name)?'selected':''}>${s(e.name)} (×${e.required})</option>`).join('')}</select></label></div>
  <div class="rv135-metrics"><div><b>${a.relationshipCount}</b><small>Potential connections</small></div><div><b>${a.chains.length}</b><small>Three-card chains</small></div><div><b>${a.unknown.length}</b><small>Ability data missing</small></div></div>
  <div class="rv135-grid"><div class="panel"><h3>Possible card relationships</h3>${relevant.length?relevant.slice(0,ui135.showAll?65:15).map(pairBox).join(''):'<p class="muted small">No supported interactions were found for this selection. That does not prove the cards have no synergy.</p>'}${relevant.length>15?`<button class="btn btn-ghost btn-small" data-action="rv135-more">${ui135.showAll?'Show fewer':'Show more'}</button>`:''}</div>
  <div class="panel"><h3>Data quality & strategy</h3><p class="muted small">${a.knownText} Legend/Main Deck/Champion card copies have ability text; the app does not certify the text as official errata.</p>${a.unknown.length?info('warn','Missing ability text: '+a.unknown.slice(0,12).join(', ')):info('ok','Ability text available for all recognised card rows.')}${a.missingCosts.length?info('warn','Unknown printed costs: '+a.missingCosts.slice(0,9).join(', ')):''}
  ${a.averageEnergy!==null?`<p class="muted small">Average known Energy cost: ${a.averageEnergy.toFixed(2)}. ${a.highEnergy} copies cost six or more.</p>`:''}${a.concerns.map(x=>info('warn',x)).join('')}<h4>Possible three-card chains</h4>${a.chains.length?a.chains.slice(0,4).map(x=>`<p class="muted small">${s(x.cards.join(' → '))}. ${s(x.why)}</p>`).join(''):'<p class="muted micro">No supported three-card chains yet; this does not rule out complex combos.</p>'}<h4>Strategic functions</h4><div class="rv135-chips">${Object.entries(a.roleCounts).sort((x,y)=>y[1]-x[1]).slice(0,15).map(([role,q])=>`<span>${s(role)} ×${q}</span>`).join('')||'<span>Unknown</span>'}</div><p class="muted micro">A multi-role card counts towards each applicable role, but remains only one physical card.</p><h4>Test a card pairing</h4><label class="form-field"><span>Search an additional catalogue card</span><input class="input" id="rv135-query" list="rv135-cardnames" value="${s(ui135.query)}" placeholder="Card name" maxlength="110"></label><datalist id="rv135-cardnames">${getNamesForSearch().slice(0,1800).map(x=>`<option value="${s(x.name)}"></option>`).join('')}</datalist><button class="btn btn-ghost" data-action="rv135-pair">Find interactions</button><div id="rv135-pair-result"></div></div></div>`}`;
 }
 function changes(a,b){const keys=new Map(),add=(d,field)=>{for(const row of d?.entries||[]){const key=[row.section,n(row.name)].join('|');if(!keys.has(key))keys.set(key,{section:row.section,name:row.name,a:0,b:0});keys.get(key)[field]+=Number(row.required)||0;}};add(a,'a');add(b,'b');return [...keys.values()].filter(x=>x.a!==x.b).sort((x,y)=>x.section.localeCompare(y.section)||x.name.localeCompare(y.name));}
 function costChart135(deck,field){
   const counts=new Map(), unknown=0;
   for(const e of entries(deck)){const c=profile(e.name,e)[field],key=c===null?'Unknown':String(c);
     counts.set(key,(counts.get(key)||0)+(Number(e.required)||0));}
   const rows=[...counts].sort((a,b)=>a[0]==='Unknown'?1:b[0]==='Unknown'?-1:Number(a[0])-Number(b[0]));
   const max=Math.max(1,...rows.map(x=>x[1]));
   return `<div class="rv135-cost-chart" aria-label="${s(field)} requirement distribution">${rows.map(([key,num])=>`<div><small>${s(key)}</small><span class="rv135-track"><b style="width:${(100*num/max).toFixed(1)}%"></b></span><strong>${num}</strong></div>`).join('')||'<p class="muted small">No main-deck cards.</p>'}</div>`;
 }
 function compareView(){let a=selected(),b=selected('deckB');if(a)ui135.deckA=a.id;if(b)ui135.deckB=b.id;
  const A=a?E.analyse(a,profile):null,B=b?E.analyse(b,profile):null;
  const differences=changes(a,b);
  return `<div class="rv135-head"><h2>Compare Decks</h2><p class="muted small">Compare requirements, curves, role coverage, and potential synergies. Comparisons are informational and do not change either deck.</p></div>
  ${!a?'<div class="empty">Create at least one deck to compare.</div>':`<div class="panel rv135-controls rv135-two"><label class="form-field"><span>Deck A</span><select class="select" id="rv135-deck-a">${live().map(x=>deckOption(x,a.id)).join('')}</select></label><label class="form-field"><span>Deck B</span><select class="select" id="rv135-deck-b">${live().map(x=>deckOption(x,b?.id)).join('')}</select></label></div>
  <div class="panel"><div class="rv135-table-scroller"><table class="rv135-table"><thead><tr><th>Metric</th><th>${s(a.name)}</th><th>${s(b?.name||'Deck B')}</th></tr></thead><tbody>
  ${[['Legend',legend(a),legend(b)],['Main + Champion cards',entries(a).reduce((q,x)=>q+x.required,0),entries(b).reduce((q,x)=>q+x.required,0)],['Potential interactions',A?.relationshipCount??0,B?.relationshipCount??0],['Available ability text (copies)',A?.knownText??0,B?.knownText??0],['Avg known Energy',A?.averageEnergy===null?'Unknown':A.averageEnergy.toFixed(2),B?.averageEnergy===null?'Unknown':B.averageEnergy.toFixed(2)],['Unknown printed costs',A?.missingCosts.length??0,B?.missingCosts.length??0]].map(row=>`<tr>${row.map(v=>`<td>${s(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <h3>Card quantity differences (${differences.length})</h3>${differences.length?differences.slice(0,100).map(x=>`<div class="rv135-diff"><span>${s(x.section)} · ${s(x.name)}</span><strong>${x.a} → ${x.b}</strong></div>`).join(''):'<p class="muted small">These decklists contain the same named card requirements. Exact printing variants and physical allocations are not compared.</p>'}
  <h3>Energy and Power distributions</h3><div class="rv135-two rv135-curves"><div><h4>Deck A · Energy</h4>${costChart135(a,'energy')}<h4>Power requirements</h4>${costChart135(a,'power')}</div><div><h4>Deck B · Energy</h4>${costChart135(b,'energy')}<h4>Power requirements</h4>${costChart135(b,'power')}</div></div>
  <h3>Role coverage</h3><div class="rv135-table-scroller"><table class="rv135-table"><thead><tr><th>Role</th><th>A</th><th>B</th></tr></thead><tbody>${[...new Set([...Object.keys(A?.roleCounts||{}),...Object.keys(B?.roleCounts||{})])].sort().map(role=>`<tr><td>${s(role)}</td><td>${A?.roleCounts[role]||0}</td><td>${B?.roleCounts[role]||0}</td></tr>`).join('')}</tbody></table></div>
  <p class="muted micro">Role totals can exceed Main Deck size because cards can have multiple strategic roles. Interaction counts are not win probabilities.</p></div>`}`;
 }
 function missingView(){const decks=live(),stockPool=new Map(Object.keys(state.stock||{}).map(key=>[key,bulkQty(key)]));
  const output=[];let totalNeed=0,totalReady=0,totalShort=0;
  for(const d of decks){let need=0,ready=0,short=0;const lines=[];
    for(const e of d.entries||[]){const assigned=entryAssigned(d,e),unfilled=Math.max(0,Number(e.required||0)-assigned);if(!unfilled)continue;
      let available=0;for(const key of ownedKeysByName(e.name,e.code,e.section)){
        const take=Math.min(unfilled-available,Math.max(0,stockPool.get(key)||0));if(take>0){stockPool.set(key,stockPool.get(key)-take);available+=take;}
        if(available>=unfilled)break;
      }
      const absent=unfilled-available;need+=unfilled;ready+=available;short+=absent;
      lines.push({name:e.name,section:e.section,required:e.required,assigned,available,short:absent});
    }
    totalNeed+=need;totalReady+=ready;totalShort+=short;output.push({deck:d,need,ready,short,lines});
  }
  return `<div class="rv135-head"><h2>Missing Cards Across Decks</h2><p class="muted small">Shows what's already assigned, what can be supplied from Bulk, and what's genuinely missing. One shared Bulk pool is counted only once across this report.</p></div>
  <div class="rv135-metrics"><div><b>${totalNeed}</b><small>Unfilled requirements</small></div><div><b>${totalReady}</b><small>Bulk ready</small></div><div><b>${totalShort}</b><small>Still missing</small></div></div>
  <p class="muted micro">Shared Bulk is estimated in current deck-library order, not automatically reserved. Changing that order can change which deck is considered ready first. No cards are moved.</p>
  ${output.length?output.map(o=>`<section class="panel rv135-missing"><div class="row-between wrap"><h3>${s(o.deck.name)}</h3><span class="rv135-kind ${o.short?'conditional':'direct'}">${o.short} missing</span></div><p class="muted small">${o.need} unfilled · ${o.ready} available from shared Bulk · ${o.short} insufficient</p><details ${o.short?'open':''}><summary>View card requirements</summary>${o.lines.map(line=>`<div class="rv135-diff"><span>${s(line.section)} · ${s(line.name)}</span><span><b>${line.assigned}/${line.required}</b> assigned · ${line.available} ready · <b>${line.short}</b> missing</span></div>`).join('')||'<p>Deck requirements fully allocated.</p>'}</details></section>`).join(''):'<div class="empty">No decks available.</div>'}`;
 }
 function notesView(deck){const rows=Array.isArray(deck?.riftArmoury135Notes)?deck.riftArmoury135Notes:[];
  return `<section class="panel rv135-notes"><h3>Private strategy and testing notes</h3><p class="muted small">Your own qualitative observations stay in the existing local JSON backup. No match simulation, win-rate tracking, or online upload.</p>
  <label class="form-field"><span>Add a note about an actual game or deck idea</span><textarea id="rv135-note" class="input" rows="3" maxlength="600" placeholder="For example: I struggled to draw enough low-cost units. Consider swapping ..."></textarea></label><button class="btn btn-primary" data-action="rv135-save-note">Save private note</button>
  ${rows.slice(-12).reverse().map((x,i)=>`<div class="rv135-note"><small>${s(x.at||'')}</small><p>${s(x.text||'')}</p></div>`).join('')}</section>`;
 }
 function reviewNotesView(){const d=selected();if(d)ui135.deckA=d.id;
  return `<div class="rv135-head"><h2>Deck Testing Journal</h2><p class="muted small">Keep private gameplay observations for each deck. These notes are not used as statistical proof of performance.</p></div>${d?`<div class="panel"><label class="form-field"><span>Deck</span><select id="rv135-deck-a" class="select">${live().map(x=>deckOption(x,d.id)).join('')}</select></label></div>${notesView(d)}`:'<div class="empty">Create a deck first.</div>'}`;
 }
 function cardImpact(deck,name){const p=profile(name),a=E.analyse(deck,profile);const related=a.links.filter(x=>n(x.from)===n(name)||n(x.to)===n(name)).slice(0,4);
  return related.length?related.map(x=>x.why).join(' '):'No specific supporting interaction detected from the available printed effect text and strategic roles.';
 }
 function newCardSynergy(deck,name,limit=7){const item=profile(name);let value=0;
  for(const e of entries(deck).filter(x=>n(x.name)!==n(name)).slice(0,25)){
    const links=E.relationship(item,profile(e.name,e));value+=Math.min(5,links.reduce((q,x)=>q+x.score,0))*Math.min(Number(e.required)||1,2);
    if(value>limit)return limit;
  }
  return Math.min(limit,value);
 }
 function ratingSwap(deck,from,to,goal){return E.swapImpact(deck,from,to,profile,goal);}
 const previous=render;
 render=function(){const result=previous();if(ui.tab==='workshop'){
   const mode=W.mode,main=document.getElementById('main');
   if(['synergy','compare','missing','notes'].includes(mode)){
    const nav=main.querySelector('.rv134-nav');
    const prefix=nav?nav.outerHTML:'';
    main.innerHTML=prefix+(mode==='synergy'?synergyView():mode==='compare'?compareView():mode==='missing'?missingView():reviewNotesView());
   }
  }return result;};
 document.addEventListener('change',event=>{
  if(event.target.id==='rv135-deck-a'){ui135.deckA=event.target.value;ui135.focus='';render();}
  if(event.target.id==='rv135-deck-b'){ui135.deckB=event.target.value;render();}
  if(event.target.id==='rv135-focus'){ui135.focus=event.target.value;render();}
 },true);
 document.addEventListener('click',event=>{
  const el=event.target.closest('[data-action^="rv135-"]');if(!el)return;
  event.preventDefault();event.stopImmediatePropagation();
  try{
   switch(el.dataset.action){
    case 'rv135-more':ui135.showAll=!ui135.showAll;render();break;
    case 'rv135-pair':{
     ui135.query=document.getElementById('rv135-query')?.value?.trim()||'';
     const candidate=ui135.query?printingsFor(ui135.query):[];
     if(!candidate.length){toast('Select a known catalogue card name.',true);return;}
     const deck=selected();const others=entries(deck).filter(e=>n(e.name)!==n(ui135.query));
     const links=others.flatMap(e=>E.relationship(profile(ui135.query),profile(e.name,e))).sort((a,b)=>b.score-a.score).slice(0,8);
     const area=document.getElementById('rv135-pair-result');if(area)area.innerHTML=`<h4>Potential partners: ${s(ui135.query)}</h4>${links.length?links.map(pairBox).join(''):'<p class="muted small">No supported interaction found. Check printed text and legality manually; this is not proof the card is weak.</p>'}`;
     break;}
    case 'rv135-save-note':{
     const d=selected(),text=document.getElementById('rv135-note')?.value.trim();if(!d||!text)return;
     const before=JSON.stringify(d.riftArmoury135Notes||[]);
     const notes=Array.isArray(d.riftArmoury135Notes)?d.riftArmoury135Notes:[];
     d.riftArmoury135Notes=[...notes,{at:new Date().toISOString(),text:text.slice(0,600)}].slice(-60);
     if(!save()){d.riftArmoury135Notes=JSON.parse(before);toast('Note was not saved. Please export a JSON backup before leaving.',true);return;}
     try{const saved=JSON.parse(localStorage.getItem(DATA_KEY)||'{}').decks?.find(x=>x.id===d.id);if(!saved||saved.riftArmoury135Notes?.length!==d.riftArmoury135Notes.length)throw Error('Readback mismatch');}
     catch(e){d.riftArmoury135Notes=JSON.parse(before);toast('Note save could not be verified. Do not refresh yet.',true);return;}
     toast('Private note saved and verified.');render();break;}
   }
  }catch(error){console.warn('v1.35 action failed',error);toast(error.message||'Action failed',true);}
 },true);
 rootFallback();
 function rootFallback(){window.RiftArmoury135={version:'1.35',profile,analyse:d=>E.analyse(d,profile),ratingSwap,newCardSynergy,cardImpact,missingReport:missingView,ui:ui135};}
})();
