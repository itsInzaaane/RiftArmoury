'use strict';
/* RiftArmoury v1.34 — local-first intelligent deck workshop & artwork manager.
   These recommendations are deterministic heuristics, NOT a remotely hosted AI.
   No generation/adaptation/doctor action ever modifies physical allocations.
   Actual card identity, domain/bans and meta data are checked against existing app APIs. */
(function(){
 const RA=window.RiftArmouryRoles, V=window.RiftVault132;
 const S=s=>escapeHtml(String(s??''));
 const N=s=>normalizeName(String(s||''));
 const C=o=>JSON.parse(JSON.stringify(o));
 const X=['Legend','Champion','MainDeck','Battlefields','Runes','Sideboard'];
 const styleWeights={
  aggro:{'Early Pressure':8,'Aggro Support':7,'Tempo':6,'Direct Damage':5,'Combat Buff':4,'Card Draw':2,'Battlefield Control':3},
  midrange:{'Midgame Threat':8,'Removal':5,'Card Draw':4,'Defence':3,'Synergy':5,'Utility':3,'Battlefield Control':4},
  control:{'Defence':7,'Removal':8,'Counterplay':6,'Card Draw':6,'Disruption':5,'Late Game':4,'Protection':3},
  combo:{'Combo Enabler':9,'Combo Payoff':8,'Synergy':7,'Card Draw':6,'Recursion':5,'Cost Reduction':4},
  balanced:{'Early Pressure':4,'Midgame Threat':4,'Late Game':3,'Card Draw':6,'Removal':6,'Defence':4,'Synergy':4,'Utility':3,'Battlefield Control':4}
 };
 const priorities={overall:'Overall improvement',aggressive:'More aggressive',defensive:'Stronger defence',consistent:'Better consistency',synergy:'Improve synergy',late:'Stronger late game',battlefield:'Battlefield control'};
 const goalStyle={overall:'balanced',aggressive:'aggro',defensive:'control',consistent:'balanced',synergy:'combo',late:'control',battlefield:'midrange'};
 const workshop={mode:'home',legend:'',style:'balanced',focus:'synergy',variant:'balanced',
   deckId:'',goal:'overall',maxChanges:3,locks:new Set(),exclusions:new Set(),required:new Map(),draft:null,
   source:'',creator:'',sourceUrl:'',reference:'',referenceDraft:null,loadedRef:null,
   artQuery:'',selectedArtId:'',cropMode:'mobile',status:'',changes:[],compare:null};
 const PENDING_DRAFT_KEY='riftarmoury-pending-deck-v1341';
 function rememberDraft(){try{if(workshop.draft?.entries?.length)sessionStorage.setItem(PENDING_DRAFT_KEY,JSON.stringify(workshop.draft));else sessionStorage.removeItem(PENDING_DRAFT_KEY);}catch(e){console.warn('Temporary deck draft could not be cached',e);}}
 try{const pending=JSON.parse(sessionStorage.getItem(PENDING_DRAFT_KEY)||'null');
  if(pending&&Array.isArray(pending.entries)&&pending.entries.length&&pending.entries.every(e=>e?.name&&e?.section)){
   workshop.draft=pending;workshop.mode='build';
  }
 }catch(e){console.warn('No restorable deck draft available',e);}
 let groupCache=[],groupCacheMap=new Map(),groupCacheKey='';
 function cachedGroups(){const stamp=catalog.length+'|'+Object.keys(state.printings||{}).length;
  if(stamp!==groupCacheKey){groupCache=getNamesForSearch().filter(g=>g.defaultPrint&&g.name);groupCacheMap=new Map(groupCache.map(g=>[N(g.name),g]));groupCacheKey=stamp;}return groupCache;}
 const all=()=>cachedGroups();
 const cardGroup=name=>{cachedGroups();return groupCacheMap.get(N(name));};
 function doc(entry){return (entry&&entry.name)?entry.name:'';}
 function cost(name,key,entry){const c=window.RiftArmouryAutoCosts?.lookup(name,entry);return c&&Number.isFinite(Number(c[key]))&&c[key]!==null?Number(c[key]):null;}
 function roles(name){return RA?.details(name)?.selected||[];}
 function record(name,entry){return RA?.lookup(name,entry)||null;}
 function extRoles(name,deck,style='balanced'){
   const found=new Set(roles(name)),g=cardGroup(name),p=g?.defaultPrint,energy=cost(name,'energy');
   const source=record(name),text=source?.text||'';
   if(p&&N(p.type).includes('unit')){
     // Cost is weak evidence; require a meaningful ability or offensive stat.
     const might=Number(p.might??priceRecord(p)?.might);
     if(energy!==null&&energy<=2&&(might>=3||/attack|accelerate|assault/i.test(text)))found.add('Early Pressure');
     if(energy!==null&&energy>=3&&energy<=5&&(might>=4||/attack|damage|ready/i.test(text)))found.add('Midgame Threat');
     if(energy!==null&&energy>=6&&(/for each|whenever|repeat|additional|draw|damage/i.test(text)||might>=7))found.add('Late Game');
   }
   if(/when(?:ever)? (?:a|your|you) (?:unit|card|attack)/i.test(text)&&deck)found.add('Synergy');
   if(/(?:each|every) (?:time|unit|spell|card)|for each/i.test(text)&&/(?:gain|deal|draw|create|play)/i.test(text))found.add('Combo Payoff');
   if(/(?:move|ready|return|play again|costs? less)/i.test(text)&&style==='aggro')found.add('Tempo');
   return [...found];
 }
 function confidence(name){const found=RA?.details(name);const r=record(name);return r?.text?'Ability text available':found?.selected.length?'Manual roles recorded':'Ability text missing / unverified';}
 function pool(){return all().map(g=>({name:g.name,card:g.printings.find(p=>!p.isVariant&&!p.isAltArt)||g.defaultPrint}));}
 function deckFrom(entries,name='Draft'){return {id:'draft',name,entries:C(entries),allocations:{}};}
 function entry(section,name,qty=1,code=''){return {id:uid(),section,name,code,required:qty};}
 function total(deck,section){return deck.entries.filter(e=>e.section===section).reduce((n,e)=>n+Number(e.required||0),0);}
 function assess(deck){
   const result=deckLegalReview(deck),issues=[...new Set(result.issues||[])],unknown=[];
   const legend=V.legendInfo(deck);
   if(!legend?.domains?.length)unknown.push('Legend domain metadata is unavailable; legal card eligibility cannot be verified.');
   for(const row of deck.entries){
     const g=cardGroup(row.name);
     if(!g){unknown.push('Unknown card: '+row.name);continue;}
     const print=(g.printings||[]).find(p=>N(p.type)===N(g.defaultPrint.type))||g.defaultPrint;
     if(row.section!=='Legend'&&row.section!=='Battlefields'&&V.domains(print).length===0&&N(print.type)!=='battlefield' && N(print.type)!=='unit'){
       unknown.push(row.name+': domain metadata missing or domainless (requires verification)');
     }
     // Check the row against the REST of the deck. The v1.32 validator treats
     // its input as a proposed addition, and must not double-count the row.
     const ghost=deckFrom(deck.entries.filter(e=>e.id!==row.id),deck.name);
     const result=V.status(ghost,print,row.section,Math.min(99,row.required));
     if(!result.ok)issues.push(row.name+': '+result.reasons.join('; '));
   }
   const main=total(deck,'MainDeck')+total(deck,'Champion');
   if(main>40)issues.push('Tournament-style Main Deck target is exactly 40 cards; this deck has '+main+'.');
   return {issues:[...new Set(issues)],unknown:[...new Set(unknown)],notes:result.notes||[],
     safe:!issues.length&&!unknown.length&&main===40};
 }
 function legal(deck,card,section,qty=1){try{return V.status(deck,card,section,qty);}catch(e){return {ok:false,reasons:['Cannot validate this card: '+e.message]};}}
 function weighted(name,style='balanced',focus='synergy',deck=null){
   const rr=extRoles(name,deck,style),energy=cost(name,'energy'),power=cost(name,'power');
   let score=0;const reasons=[];const weights=styleWeights[style]||styleWeights.balanced;
   for(const role of rr){const w=weights[role]||0;if(w){score+=w;reasons.push(role);}}
   if(focus==='synergy'&&rr.includes('Synergy'))score+=3;
   if(focus==='consistency'&&rr.includes('Card Draw'))score+=3;
   if(focus==='flexibility'&&(['Utility','Counterplay'].some(x=>rr.includes(x))))score+=3;
   if(energy!==null){score+=style==='aggro'?Math.max(0,6-energy):style==='control'?Math.min(energy,5)/3:Math.max(0,4-Math.abs(3-energy));}
   if(power!==null&&power>3)score-=Math.min(4,power-3);
   if(!record(name)?.text)score-=3;
   return {score,reasons,energy,power,roles:rr};
 }
 function tryAdd(deck,card,section,qty=1){
   const v=legal(deck,card,section,qty);if(!v.ok)return false;
   const found=deck.entries.find(x=>x.section===section&&N(x.name)===N(card.name)&&!x.code);
   if(found)found.required+=qty;else deck.entries.push(entry(section,card.name,qty));return true;
 }
 function chooseChampion(deck,choices){return choices.find(p=>N(p.type).includes('champion')&&legal(deck,p,'Champion',1).ok);}
 function buildDeck(legend,style,focus,variant){
   const groups=pool(), lg=groups.find(p=>p.card.id===legend||p.card.code===legend||p.name===legend);
   if(!lg||N(lg.card.type)!=='legend')throw Error('Select a Legend with complete card information.');
   const draft=deckFrom([],'Generated '+lg.name);draft.entries.push(entry('Legend',lg.name,1));
   const li=V.legendInfo(draft);if(!li?.domains.length)throw Error('Legend domains are unavailable. Refresh the card catalogue.');
   const champions=groups.filter(p=>N(p.card.type).includes('champion')||N(p.card.supertype).includes('champion'))
     .map(p=>p.card);const champ=chooseChampion(draft,champions);
   if(!champ)throw Error('No verified Chosen Champion matched this Legend. A legal deck cannot be generated yet.');
   draft.entries.push(entry('Champion',champ.name,1));
   for(const [name,qty] of workshop.required){
     const g=groups.find(g=>N(g.name)===name);if(!g)throw Error('Required card unavailable: '+name);
     for(let i=0;i<qty;i++)if(!tryAdd(draft,g.card,'MainDeck',1))throw Error('Required card cannot be added legally: '+g.name);
   }
   if(total(draft,'MainDeck')+total(draft,'Champion')>40)throw Error('Required cards exceed the deck size.');
   const base=groups.filter(g=>!workshop.exclusions.has(N(g.name)) &&['unit','spell','gear','champion unit'].includes(N(g.card.type)) && !N(g.card.supertype).includes('legend')
     && legal(draft,g.card,'MainDeck',1).ok).map(g=>({...g,rank:weighted(g.name,style,focus,draft)}));
   const ratios=style==='aggro'?[8,11,10,7,3]:style==='control'?[4,7,9,10,9]:style==='combo'?[5,9,11,8,6]:[6,9,11,9,4];
   const nTotal=()=>total(draft,'MainDeck')+total(draft,'Champion');
   let passes=0;
   while(nTotal()<40&&passes++<45){
     let selected=null,max=-1e10;
     const countAt=[0,0,0,0,0];let unknownCount=0;
     for(const row of draft.entries.filter(e=>e.section==='MainDeck')){
       const e=cost(row.name,'energy');if(e===null)unknownCount+=row.required;else countAt[Math.min(4,e<=1?0:e-1)]+=row.required;
     }
     for(const cand of base){
       if(!legal(draft,cand.card,'MainDeck',1).ok)continue;
       const curr=draft.entries.filter(e=>['MainDeck','Champion'].includes(e.section)&&N(e.name)===N(cand.name)).reduce((s,e)=>s+e.required,0);
       if(curr>=3)continue;
       const en=cand.rank.energy,bucket=en===null?-1:Math.min(4,en<=1?0:en-1);
       let score=cand.rank.score+Math.min(4,ratios[bucket]||0)- (bucket>=0?countAt[bucket]*1.7:unknownCount*2+7) - curr*1.2;
       if(variant==='aggressive'&&en!==null)score+=Math.max(0,5-en);
       if(variant==='synergy'&&cand.rank.roles.includes('Synergy'))score+=3;
       if(variant==='balanced'&&['Card Draw','Removal','Defence'].some(r=>cand.rank.roles.includes(r)))score+=1;
       if(nTotal()>4 && score>=max-9)score+=window.RiftArmoury135?.newCardSynergy(draft,cand.name,7)||0;
       if(score>max){max=score;selected=cand;}
     }
     if(!selected||!tryAdd(draft,selected.card,'MainDeck',1))break;
   }
   const battlefield=groups.filter(g=>N(g.card.type)==='battlefield'&&legal(draft,g.card,'Battlefields',1).ok);
   for(const g of battlefield){if(total(draft,'Battlefields')>=3)break;tryAdd(draft,g.card,'Battlefields',1);}
   const runeRows=groups.filter(g=>N(g.card.type)==='rune'&&legal(draft,g.card,'Runes',1).ok)
     .sort((a,b)=>Number(V.domains(b.card).some(d=>li.domains.includes(d)))-Number(V.domains(a.card).some(d=>li.domains.includes(d))));
   let tries=0;
   while(total(draft,'Runes')<12&&tries++<24){
     const index=tries%Math.min(runeRows.length,Math.max(1,li.domains.length));const item=runeRows[index];if(!item||!tryAdd(draft,item.card,'Runes',1))break;
   }
   return draft;
 }
 function previewCard(name){const p=cardGroup(name)?.card||cardGroup(name)?.defaultPrint;if(!p)return '<span class="muted">Unknown card</span>';return `<button class="rv134-card-thumb" data-action="rv134-card" data-name="${S(name)}" aria-label="View ${S(name)} card">${cardArt(p)}</button>`;}
 function stats(deck){const result=assess(deck);const en={},pw={},roleCounts=new Map();let missing=0;
   for(const e of deck.entries.filter(x=>['MainDeck','Champion'].includes(x.section))){
     const E=cost(e.name,'energy'),P=cost(e.name,'power');en[E===null?'?':E]=(en[E===null?'?':E]||0)+e.required;
     pw[P===null?'?':P]=(pw[P===null?'?':P]||0)+e.required;
     if(E===null||P===null)missing+=e.required;
     for(const role of extRoles(e.name,deck))roleCounts.set(role,(roleCounts.get(role)||0)+e.required);
   }
   return {result,en,pw,roleCounts,missing};
 }
 function curve(data,label){const vals=Object.entries(data).sort((a,b)=>a[0]==='?'?1:b[0]==='?'?-1:Number(a[0])-Number(b[0])),max=Math.max(1,...vals.map(x=>x[1]));return `<div class="rv134-bars" aria-label="${S(label)}">${vals.map(([k,n])=>`<div><span>${n}</span><b style="height:${Math.max(8,100*n/max)}%"></b><small>${S(k)}</small></div>`).join('')||'<span class="muted small">No data</span>'}</div>`;}
 function statusPanel(deck){const {result,missing}=stats(deck);return `<div class="rv134-status ${result.safe?'ok':'warn'}"><strong>${result.safe?'✓ Basic format checks passed':'⚠ Verification required'}</strong><p class="muted small">${result.issues.length?S(result.issues.slice(0,5).join(' · ')):'No known deck-size or ban violations.'}</p>${result.unknown.length?`<p class="muted small">${S(result.unknown.slice(0,4).join(' · '))}</p>`:''}<small>${missing} main-deck cards lack complete printed cost metadata. Rules snapshot: ${S(officialState.banEffective)} · ${officialFresh()?'recently checked':'check freshness before events'}.</small></div>`;}
 function deckContents(deck,editable=false,withWhy=false){if(!deck)return '';
   return X.map(section=>{const lines=deck.entries.filter(e=>e.section===section);return `<section class="rv134-section"><div class="row-between"><strong>${S(SECTION_LABEL[section])}</strong><span class="muted micro">${total(deck,section)}</span></div>${lines.length?lines.map(e=>`<div class="rv134-deck-row">${previewCard(e.name)}<div class="rv134-deck-name"><strong>${S(e.name)}</strong><small>${S(e.code||'')}${e.section==='MainDeck'?' · '+S(roles(e.name).slice(0,2).join(', ')||confidence(e.name)):''}</small></div><span class="rv134-qty">×${e.required}</span>${editable&&section==='MainDeck'?`<button class="btn btn-small btn-ghost" data-action="rv134-lock" data-name="${S(e.name)}">${workshop.locks.has(N(e.name))?'🔒 Locked':'Lock'}</button>`:''}${withWhy&&['MainDeck','Champion'].includes(section)?`<button class="btn btn-small btn-ghost" data-action="rv134-why" data-name="${S(e.name)}">Why?</button>`:''}</div>`).join(''):'<span class="muted micro">Empty</span>'}</section>`;}).join('');
 }
 function explain(deck,name,style='balanced'){const w=weighted(name,style,workshop.focus,deck);return `${w.reasons.length?'Supports '+w.reasons.slice(0,4).join(', '):'No strongly verified strategy-role match'}${w.energy!==null?' · '+w.energy+' Energy':''}${w.power!==null?' · '+w.power+' Power':''}. ${confidence(name)}. ${window.RiftArmoury135?.cardImpact(deck,name)||''}`;}
 function strategyGuide(deck,style){const {roleCounts}=stats(deck);const high=[...roleCounts].sort((a,b)=>b[1]-a[1]).slice(0,5);
   const has=r=>roleCounts.get(r)||0;
   const late=has('Late Game'),early=has('Early Pressure');
   return `<div class="rv134-strategy"><strong>Proposed game plan · ${S(style)}</strong><p>Early: ${early?`Use ${early} early-pressure role instances to contest objectives.`:'Early pressure is uncertain; review low-cost units.'} Midgame: aim to maintain battlefield presence with the listed interaction and support cards. Late: ${late?`Look for value from ${late} late-game role instances.`:'Review how the deck closes longer games.'}</p><p><strong>Most detected functions:</strong> ${S(high.map(([r,n])=>r+' ('+n+')').join(' · ')||'Insufficient card text to rank roles')}.</p><small>Role counts include multi-role cards. This is a heuristic guide, not an AI-generated match prediction.</small></div>`;
 }
 function summary(deck,style){const st=stats(deck);return `<div class="rv134-metrics"><div><b>${total(deck,'MainDeck')+total(deck,'Champion')}/40</b><small>Main + Champion</small></div><div><b>${total(deck,'Runes')}/12</b><small>Runes</small></div><div><b>${total(deck,'Battlefields')}/3</b><small>Battlefields</small></div><div><b>${st.roleCounts.size}</b><small>Role types</small></div></div>${statusPanel(deck)}<div class="rv134-two"><div class="panel"><h3>Energy Curve</h3>${curve(st.en,'Energy')}</div><div class="panel"><h3>Power Requirements</h3>${curve(st.pw,'Power')}</div></div>${strategyGuide(deck,style)}`;}
 function chooseLegendOptions(){return all().filter(g=>N(g.defaultPrint.type)==='legend').sort((a,b)=>a.name.localeCompare(b.name));}
 function sectionTitle(title,desc){return `<div class="rv134-title"><div class="eyebrow">RIFTARMOURY · INTELLIGENT DECKS</div><h2>${S(title)}</h2><p class="muted small">${S(desc)}</p></div>`;}
 function workshopNav(){return `<div class="rv134-nav">${[['home','Overview'],['build','Create Deck'],['adapt','Adapt Online'],['doctor','Deck Doctor'],['synergy','Synergy Explorer'],['compare','Compare Decks'],['missing','Missing Cards'],['notes','Testing Journal']].map(([id,label])=>`<button data-action="rv134-mode" data-mode="${id}" class="btn ${workshop.mode===id?'btn-primary':'btn-ghost'}">${S(label)}</button>`).join('')}</div>`;}
 function workshopHome(){return `${sectionTitle('Intelligent Deck Workshop','Choose how to build or improve a deck. All proposals are separate from your physical inventory.')}<div class="rv134-home-grid">${[['build','✦','Create Intelligent Deck','Build a new legal deck proposal from all available cards, independent of Bulk.'],['adapt','↗','Adapt an Online Deck','Import a public reference with source credit, then review strategic changes.'],['doctor','◈','Deck Doctor','Diagnose an existing deck and propose explainable card swaps.'],['synergy','⌁','Synergy Explorer','Discover card relationships with printed-text evidence.'],['compare','⇄','Compare Decks','Compare roles, requirements, curves and interactions.'],['missing','▤','Missing Cards','See what is allocated, available in Bulk, or missing.'],['notes','✎','Testing Journal','Keep private qualitative notes about your own decks.']].map(([id,icon,title,desc])=>`<button class="rv134-mode-card" data-action="rv134-mode" data-mode="${id}"><span>${icon}</span><strong>${title}</strong><small>${desc}</small></button>`).join('')}</div><div class="info-note mt16">All recommendations are local, rules-based heuristics, not online generative AI. Legality checks are best-effort; unknown data is explicitly flagged. Saving creates <strong>deck requirements only</strong>, with no Bulk allocation.</div>`;}
 function buildView(){const legend=chooseLegendOptions();if(!workshop.legend&&legend.length)workshop.legend=legend[0].defaultPrint.id;
   return `${sectionTitle('Create Intelligent Deck','Choose a Legend and strategy. The full legal catalogue is considered, regardless of your inventory.')}
   <div class="panel rv134-controls"><label class="form-field"><span>Legend</span><select class="select rv134-full" id="rv134-legend">${legend.map(g=>`<option value="${S(g.defaultPrint.id)}" ${g.defaultPrint.id===workshop.legend?'selected':''}>${S(g.name)}</option>`).join('')}</select></label>
   <div class="rv134-two"><label class="form-field"><span>Playstyle</span><select class="select rv134-full" id="rv134-style">${Object.keys(styleWeights).map(k=>`<option value="${k}" ${workshop.style===k?'selected':''}>${S(k[0].toUpperCase()+k.slice(1))}</option>`).join('')}</select></label><label class="form-field"><span>Strategic priority</span><select class="select rv134-full" id="rv134-focus">${[['synergy','Synergy'],['consistency','Consistency'],['flexibility','Flexibility']].map(([v,t])=>`<option value="${v}" ${workshop.focus===v?'selected':''}>${t}</option>`).join('')}</select></label></div>
   <label class="form-field"><span>Variation</span><select class="select rv134-full" id="rv134-variant">${[['balanced','Balanced'],['aggressive','More proactive'],['synergy','Synergy-focused']].map(([v,t])=>`<option value="${v}" ${workshop.variant===v?'selected':''}>${t}</option>`).join('')}</select></label>
   <div class="rv134-two"><div><label class="form-field"><span>Require a specific card</span><input id="rv134-require-card" class="input" list="rv134-names" placeholder="Exact card name"></label><label class="form-field"><span>Copies (1–3)</span><input id="rv134-require-qty" class="input" type="number" min="1" max="3" value="1"></label><button data-action="rv134-add-required" class="btn btn-small btn-ghost">＋ Require card</button><small class="rv134-constraint-line">${[...workshop.required].map(([n,q])=>`${S(n)} ×${q}`).join(' · ')||'No required cards'}</small></div><div><label class="form-field"><span>Exclude a card</span><input id="rv134-exclude-card" class="input" list="rv134-names" placeholder="Exact card name"></label><button data-action="rv134-add-exclusion" class="btn btn-small btn-ghost">Exclude card</button><small class="rv134-constraint-line">${[...workshop.exclusions].map(n=>S(n)).join(' · ')||'No excluded cards'}</small></div></div>
   <datalist id="rv134-names">${all().filter(g=>['unit','spell','gear','champion unit'].includes(N(g.defaultPrint.type))).slice(0,1600).map(g=>`<option value="${S(g.name)}"></option>`).join('')}</datalist>
   <button data-action="rv134-clear-constraints" class="btn btn-small btn-ghost">Clear required / excluded cards</button>
   <button data-action="rv134-generate" class="btn btn-primary">✦ Generate deck proposal</button><p class="muted micro">No Bulk inventory is consulted or changed. Some Legends cannot produce a verified build if the catalogue is incomplete.</p></div>
   ${workshop.draft?draftView(workshop.draft):''}`;
 }
 function draftView(deck){return `<section class="rv134-result"><div class="row-between wrap"><h3>${S(deck.name)}</h3><button data-action="rv134-save" class="btn btn-primary">Save as new decklist</button><small class="muted micro">Unsaved proposal · Save and verify before closing or refreshing</small></div>${summary(deck,workshop.style)}<div class="rv134-cards">${deckContents(deck,false,true)}</div><div class="rv134-check-other"><input id="rv134-why-not-name" class="input" list="rv134-names" placeholder="Why not this card? Enter card name"><button class="btn btn-ghost" data-action="rv134-why-not">Why not?</button></div><p class="muted small">Why these cards? Select a card to preview it; recommendations prefer detected strategic roles, resource fit, and known printed abilities. Final legality is checked independently, including unresolved metadata.</p></section>`;}
 function selectableDeck(){return state.decks.find(d=>d.id===workshop.deckId)||state.decks[0]||null;}
 function deckSelect(){const d=selectableDeck();if(d)workshop.deckId=d.id;return `<label class="form-field"><span>Deck to analyse</span><select class="select rv134-full" id="rv134-deck">${state.decks.map(x=>`<option value="${S(x.id)}" ${x.id===d?.id?'selected':''}>${S(x.name)}</option>`).join('')}</select></label>`;}
 function doctorSuggestions(deck){
   const style=goalStyle[workshop.goal]||'balanced',base=deck.entries.filter(e=>e.section==='MainDeck'&&e.required>0&&!workshop.locks.has(N(e.name)));
   const replacementPool=pool().filter(x=>['unit','spell','gear','champion unit'].includes(N(x.card.type)));
   const choices=[];
   for(const row of base){
     const old=weighted(row.name,style,workshop.focus,deck),temp=deckFrom(deck.entries,deck.name);
     const line=temp.entries.find(x=>x.id===row.id);if(!line)continue;line.required--;if(!line.required)temp.entries=temp.entries.filter(e=>e!==line);
     const candidates=[];
     for(const p of replacementPool){
       if(N(p.name)===N(row.name)||workshop.exclusions.has(N(p.name))||!legal(temp,p.card,'MainDeck',1).ok)continue;
       const newer=weighted(p.name,style,workshop.focus,temp),delta=newer.score-old.score;
       const oldCost=old.energy,newCost=newer.energy;
       let boost=0;if(workshop.goal==='consistent'&&oldCost!==null&&newCost!==null)boost=Math.max(-5,oldCost-newCost);
       if(workshop.goal==='overall'&&!newer.reasons.length)boost-=2;
       candidates.push({card:p.card,name:p.name,score:delta+boost});
     }
     // First shortlist by strategic fit, THEN score the whole-deck interaction
     // delta. Avoid comparing thousands of full decks for every card.
     candidates.sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
     const ranked=candidates.slice(0,75).map(c=>{
       const insight=window.RiftArmoury135?.ratingSwap(deck,row.name,c.name,workshop.goal);
       return {...c,score:c.score+(insight?.score||0),reason:(insight?.why||'')+' '+explain(temp,c.name,style),insight};
     }).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
     if(ranked.length&&ranked[0].score>0)choices.push({from:row.name,to:ranked[0].name,fromId:row.id,score:ranked[0].score,reason:ranked[0].reason});
   }
   // Never propose removing a locked or chosen Champion card; don't stack
   // several mutually exclusive suggestions from the same card row.
   return choices.sort((a,b)=>b.score-a.score).slice(0,Math.max(1,workshop.maxChanges));
 }
 function applySuggestedSwap(deck,suggestion){const cur=deck.entries.find(e=>e.id===suggestion.fromId);if(!cur||cur.required<=0)return false;
   const candidate=cardGroup(suggestion.to)?.defaultPrint;if(!candidate)return false;
   const testing=deckFrom(deck.entries,deck.name),from=testing.entries.find(e=>e.id===cur.id);
   from.required--;if(!from.required)testing.entries=testing.entries.filter(e=>e!==from);
   if(!legal(testing,candidate,'MainDeck',1).ok)return false;
   // No physical stock/allocation data touched in draft.
   cur.required--;if(!cur.required)deck.entries=deck.entries.filter(e=>e!==cur);
   const match=deck.entries.find(e=>e.section==='MainDeck'&&N(e.name)===N(candidate.name)&&!e.code);
   if(match)match.required++;else deck.entries.push(entry('MainDeck',candidate.name,1));return true;
 }
 function doctorView(){const deck=selectableDeck();return `${sectionTitle('Deck Doctor','Overall improvement is the default; analysis is independent of your card ownership.')}${!deck?'<div class="empty">Create a deck first.</div>':`<div class="panel rv134-controls">${deckSelect()}<div class="rv134-two"><label class="form-field"><span>Improvement goal</span><select class="select rv134-full" id="rv134-goal">${Object.entries(priorities).map(([v,t])=>`<option value="${v}" ${v===workshop.goal?'selected':''}>${t}</option>`).join('')}</select></label><label class="form-field"><span>Maximum one-card swaps</span><input class="input" id="rv134-max" type="number" min="1" max="12" value="${workshop.maxChanges}"></label></div><p class="muted small">Lock cards you want to keep. Locked cards won't be proposed for removal.</p>${deck.entries.filter(e=>e.section==='MainDeck').slice(0,60).map(e=>`<label class="rv134-check"><input type="checkbox" data-lock="${S(e.name)}" ${workshop.locks.has(N(e.name))?'checked':''}>Keep ${S(e.name)} (×${e.required})</label>`).join('')}<button data-action="rv134-diagnose" class="btn btn-primary">◈ Analyse and propose improvements</button></div>
   <section class="rv134-result"><h3>Current deck assessment</h3>${summary(deck,goalStyle[workshop.goal])}<p class="muted small">v1.35 evaluates individual roles alongside evidence-linked interactions. Missing ability text and potential timing restrictions remain uncertain. Explore pairings under <strong>Synergy Explorer</strong>.</p></section>${workshop.compare?reviewChanges():''}`}`;}
 function reviewChanges(){const c=workshop.compare;if(!c)return '';
   return `<section class="rv134-result"><div class="row-between wrap"><h3>Review proposed changes</h3><button data-action="rv134-save-proposal" class="btn btn-primary">Save revised copy</button></div>${c.changes.length?c.changes.map((x,i)=>`<div class="rv134-change"><strong>Suggestion ${i+1}</strong><div class="rv134-two"><div>− ${S(x.from)}${previewCard(x.from)}</div><div>+ ${S(x.to)}${previewCard(x.to)}</div></div><p class="muted small">${S(x.reason)}</p><label class="rv134-check"><input data-change="${i}" type="checkbox" ${x.accepted?'checked':''}>Accept this suggestion</label></div>`).join(''):'<div class="info-note">No supported improvement was found from the currently available card data and selected constraints. Nothing will be changed.</div>'}<button data-action="rv134-apply-changes" class="btn btn-ghost">Update proposed revision</button>${c.proposal?`${summary(c.proposal,goalStyle[workshop.goal])}<div class="rv134-cards">${deckContents(c.proposal)}</div>`:''}</section>`;
 }
 function updateProposal(){const current=selectableDeck();if(!current||!workshop.compare)return;
   const p=deckFrom(current.entries,current.name+' — Revised');
   for(const choice of workshop.compare.changes.filter(x=>x.accepted))applySuggestedSwap(p,choice);
   workshop.compare.proposal=p;
 }
 function adaptView(){return `${sectionTitle('Adapt an Online Deck','Import a published reference deck, credit its creator, and adapt it without assigning inventory.')}
 <div class="panel rv134-controls"><div class="rv134-two"><label class="form-field"><span>Source platform</span><select class="select rv134-full" id="rv134-source">${[['RiftAtlas','RiftAtlas'],['Riftools','Riftools'],['Riftbound Zone','Riftbound Zone'],['Other public source','Other public source']].map(([v,t])=>`<option value="${v}" ${v===workshop.source?'selected':''}>${t}</option>`).join('')}</select></label><label class="form-field"><span>Creator (if known)</span><input id="rv134-creator" class="input" maxlength="100" placeholder="Author / tournament player" value="${S(workshop.creator)}"></label></div>
 <label class="form-field"><span>Original source link (https://)</span><input id="rv134-url" class="input" type="url" placeholder="https://example.com/decks/..." value="${S(workshop.sourceUrl)}"></label>
 <label class="form-field"><span>Paste TXT decklist</span><textarea class="input" rows="9" id="rv134-ref" placeholder="Legend\n1 Jinx, Loose Cannon\n\nChampion\n1 Jinx, Demolitionist\n\nMainDeck\n3 ...">${S(workshop.reference)}</textarea></label>
 <label class="form-field"><span>Or upload decklist TXT</span><input id="rv134-import-file" type="file" accept=".txt,text/plain" class="input"></label>
 <p class="muted small">Shared links are saved as attribution; they are not scraped. Paste or upload the full list from the publisher. A URL by itself is not enough to identify cards safely.</p>
 <div class="rv134-two"><label class="form-field"><span>Adaptation approach</span><select id="rv134-adapt-kind" class="select rv134-full"><option value="balanced">Balanced changes</option><option value="preserve">Preserve original strategy</option><option value="significant">Explore larger changes</option></select></label><label class="form-field"><span>Improvement focus</span><select id="rv134-adapt-goal" class="select rv134-full">${Object.entries(priorities).map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label></div>
 <button class="btn btn-primary" data-action="rv134-parse-reference">Import reference deck</button></div>
 ${workshop.loadedRef?referenceReview():''}`;}
 function referenceReview(){const ref=workshop.loadedRef,original=deckFrom(ref.entries,'Original published deck'),adapted=workshop.referenceDraft||original;
   return `<section class="rv134-result"><div class="row-between wrap"><h3>${S(ref.title||'Reference Deck')}</h3><span class="pill">${S(ref.source)} · ${S(ref.creator||'Creator not specified')}</span></div><p class="muted small">Original: ${S(ref.url||'Local TXT')} · Imported ${S(ref.importedAt)}. Keep the source linked to any saved adaptation.</p>${statusPanel(original)}<div class="rv134-two"><div><h3>Original</h3>${deckContents(original,true)}</div><div><h3>Adapted proposal</h3>${deckContents(adapted)}</div></div><div class="row wrap"><button class="btn btn-ghost" data-action="rv134-adapt">Suggest adaptations</button><button class="btn btn-primary" data-action="rv134-save-adapted">Save adapted decklist</button></div><p class="muted micro">Locked card names are protected. Original list preserved. No stock moved.</p></section>`;
 }
 function captureInputs(){
   const input=(id,old)=>document.getElementById(id)?.value??old;
   workshop.legend=input('rv134-legend',workshop.legend);workshop.style=input('rv134-style',workshop.style);workshop.focus=input('rv134-focus',workshop.focus);
   workshop.variant=input('rv134-variant',workshop.variant);workshop.deckId=input('rv134-deck',workshop.deckId);
   workshop.goal=input('rv134-goal',workshop.goal);workshop.maxChanges=Math.min(12,Math.max(1,Number(input('rv134-max',workshop.maxChanges))||3));
   workshop.source=input('rv134-source',workshop.source);workshop.creator=input('rv134-creator',workshop.creator);
   workshop.sourceUrl=input('rv134-url',workshop.sourceUrl);workshop.reference=input('rv134-ref',workshop.reference);
 }
 function runAdapt(){const ref=workshop.loadedRef;if(!ref)return;
   const original=deckFrom(ref.entries,'Adapted '+(ref.title||'Deck'));const goal=document.getElementById('rv134-adapt-goal')?.value||'overall';const kind=document.getElementById('rv134-adapt-kind')?.value||'balanced';
   const prevGoal=workshop.goal,prevDeck=workshop.deckId,prevMax=workshop.maxChanges;
   const temp=original;const style=goalStyle[goal]||'balanced';const candidates=pool().filter(x=>['unit','spell','gear','champion unit'].includes(N(x.card.type)));
   const capacity=kind==='preserve'?2:kind==='significant'?7:4;let done=0;
   for(const row of [...temp.entries].filter(e=>e.section==='MainDeck')){
     if(done>=capacity)break;if(workshop.locks.has(N(row.name)))continue;
     const fromScore=weighted(row.name,style,workshop.focus,temp).score;
     const t=deckFrom(temp.entries,temp.name);const e=t.entries.find(x=>x.id===row.id);if(!e)continue;e.required--;if(!e.required)t.entries=t.entries.filter(x=>x!==e);
     const ranked=candidates.filter(x=>N(x.name)!==N(row.name)&&!workshop.exclusions.has(N(x.name))&&legal(t,x.card,'MainDeck',1).ok)
       .map(x=>({name:x.name,score:weighted(x.name,style,workshop.focus,t).score})).sort((a,b)=>b.score-a.score)
       .slice(0,60).map(x=>({...x,score:x.score+(window.RiftArmoury135?.ratingSwap(temp,row.name,x.name,goal)?.score||0)})).sort((a,b)=>b.score-a.score);
     if(ranked.length&&ranked[0].score>fromScore+2){if(applySuggestedSwap(temp,{fromId:row.id,to:ranked[0].name}))done++;}
   }
   workshop.referenceDraft=temp;workshop.goal=prevGoal;workshop.deckId=prevDeck;workshop.maxChanges=prevMax;
 }
 function ensureSafeUrl(str){if(!str)return '';try{const u=new URL(str);if(u.protocol!=='https:')throw Error();return u.href.slice(0,600);}catch(e){throw Error('Source URL must be a valid HTTPS link.');}}
 function saveDraft(deck,reference=null){
   if(!deck||!deck.entries.length){toast('Nothing to save.',true);return;}
   // Build the complete deck entry before a single durable save. A previous
   // version showed success even when localStorage rejected the write.
   const name=deck.name+' ('+new Date().toISOString().slice(0,10)+')';
   const fresh={id:uid(),name,createdAt:new Date().toISOString(),
    entries:deck.entries.map(e=>({...e,id:uid(),code:e.code||''})),allocations:{},
    riftArmoury134:{savedAt:new Date().toISOString(),mode:reference?'adapted':'generated',
     strategy:workshop.style,reference:reference?{source:reference.source,creator:reference.creator,url:reference.url,
      importedAt:reference.importedAt,title:reference.title,
      original:reference.entries.map(x=>({section:x.section,name:x.name,required:x.required,code:x.code||''}))}:null,
     rulesBanEffective:officialState.banEffective,roleSource:RA?.status()?.source||'Unavailable'}};
   state.decks.push(fresh);
   logActivity('Created deck: '+fresh.name,null,'deck');
   const persisted=save();
   if(!persisted){
    state.decks=state.decks.filter(d=>d.id!==fresh.id);
    state.activity=state.activity.filter(a=>a.message!=='Created deck: '+fresh.name);
    toast('Deck was NOT saved. Leave this screen open; free storage or export a JSON backup before trying again.',true);
    return;
   }
   // Verify that the deck ID was committed to persistent state.
   let verified=false;
   try{verified=JSON.parse(localStorage.getItem(DATA_KEY)||'{}').decks?.some(d=>d.id===fresh.id)===true;}catch(e){}
   if(!verified){toast('Could not verify the saved deck. Do not refresh; export your JSON backup.',true);return;}
   if(deck===workshop.draft){workshop.draft=null;rememberDraft();}
   toast('Decklist saved and verified. No physical cards were allocated.');
   workshop.deckId=fresh.id;workshop.mode='doctor';workshop.compare=null;render();
 }
 function runDoctor(){const deck=selectableDeck();if(!deck)return;
   const choices=doctorSuggestions(deck).map(x=>({...x,accepted:true}));workshop.compare={changes:choices,original:deck.entries.map(x=>C(x)),proposal:null};updateProposal();
 }
 const priorWorkshopRender=render;
 render=function(){const r=priorWorkshopRender();if(ui.tab==='workshop'){
   const block=document.getElementById('main');let content=workshopNav();
   if(workshop.mode==='home')content+=workshopHome();
   else if(workshop.mode==='build')content+=buildView();
   else if(workshop.mode==='adapt')content+=adaptView();
   else if(workshop.mode==='doctor')content+=doctorView();
   block.innerHTML=content;
 }else if(ui.tab==='artwork'){document.getElementById('main').innerHTML=artworkManager();document.getElementById('page-title').textContent='Artwork Manager';document.getElementById('breadcrumb').textContent='HOME / ARTWORK';initCropUI();}return r;};
 // Preserve v1.33 card editor and menus. Only extend the Workshop landing page and Home.
 const priorModal134=renderModal;
 renderModal=function(){if(ui.modal?.type==='rv134-why'){
   const name=ui.modal.name,g=cardGroup(name),p=g?.defaultPrint,deck=workshop.draft||selectableDeck(),w=weighted(name,workshop.style,workshop.focus,deck),
     isExcluded=workshop.exclusions.has(N(name)),v=p&&deck?legal(deck,p,'MainDeck',1):null;
   const reasons=[isExcluded?'Excluded by your preference.':'',v&&!v.ok?'Rules check: '+v.reasons.join(' · '):'',
     'Roles: '+(w.roles.join(', ')||'No confirmed roles'),`Energy ${w.energy??'Unknown'} · Power ${w.power??'Unknown'}`,
     confidence(name),`Strategy fit: ${w.reasons.join(', ')||'No high-confidence role match'}`,`v1.35 card relationships: ${window.RiftArmoury135?.cardImpact(deck,name)||'Unavailable'}`].filter(Boolean);
   document.getElementById('modal-root').innerHTML=modalShell('Why this card?',name,
     `<p class="muted small">${ui.modal.from==='rejected'?'Why this card may be excluded or ranked lower:':'Why this card may be useful:'}</p>${p?`<div class="rv134-why-art">${cardArt(p)}</div>`:''}${reasons.map(x=>`<p class="muted small">• ${S(x)}</p>`).join('')}<p class="muted micro">These explanations are heuristic. Unknown information is not inferred.</p>`,
     '<button class="btn btn-primary" data-action="rv134-close-why">Close</button>',true);return;
  }return priorModal134();};
 const priorHome=renderOverview;
 const prefs=()=>state.homeArtPrefs||(state.homeArtPrefs={ids:[],crops:{}});
 const priorHeroes=heroCandidates;
 heroCandidates=function(){const ids=prefs().ids||[];const chosen=ids.map(id=>getMeta(id)).filter(p=>p&&p.id&&p.imageUrl&&/^https:\/\//.test(p.imageUrl));return chosen.length?chosen:priorHeroes();};
 function currentCrop(id){const p=prefs(),a=p.crops[id]||{},r=a[workshop.cropMode]||{};return {x:typeof r.x==='number'?r.x:60,y:typeof r.y==='number'?r.y:34,zoom:typeof r.zoom==='number'?r.zoom:112};}
 renderOverview=function(){let html=priorHome();const pic=featuredArt();if(pic&&prefs().ids.includes(pic.id)){
   const c=(prefs().crops[pic.id]||{})[window.matchMedia('(max-width: 650px)').matches?'mobile':'desktop']||{x:60,y:34,zoom:112};
   html=html.replace('class="rv-home-art"',`class="rv-home-art rv134-custom-art" style="--ra-x:${Number(c.x)||0}%;--ra-y:${Number(c.y)||0}%;--ra-zoom:${(Number(c.zoom)||100)/100}"`);
   html=html.replace('Featured Overnumbered:', 'Featured Artwork:');
 }
 html=html.replace('</section>\n  <div class="rv-home-actions">',`<div class="rv134-hero-manage"><button class="btn btn-small btn-ghost" data-action="rv134-art-manager">✎ Customise artwork</button></div></section>\n  <div class="rv-home-actions">`);
 return html;};
 let editArt=null;
 function availableArt(){const q=N(workshop.artQuery);return all().flatMap(g=>g.printings).filter(p=>p.imageUrl&&/^https:\/\//.test(p.imageUrl) &&(!q||N(p.name).includes(q)||N(p.code).includes(q)||N(p.setName).includes(q))).slice(0,48);}
 function artworkManager(){const p=prefs(),selected=p.ids.map(id=>getMeta(id)).filter(x=>x?.imageUrl);
   if(!workshop.selectedArtId&&selected.length)workshop.selectedArtId=selected[0].id;
   const card=getMeta(workshop.selectedArtId),crop=currentCrop(workshop.selectedArtId);
   return `<div class="rv134-art-shell">${sectionTitle('Homepage Artwork Manager','Choose any card artworks, edit their crop area, and preview desktop/mobile banner framing.')}
   <div class="panel"><label class="form-field"><span>Search cards or collector codes</span><input id="rv134-art-search" class="input" value="${S(workshop.artQuery)}" placeholder="e.g. Jinx, OGN-301"></label>
   <div class="rv134-art-grid">${availableArt().map(p=>`<div class="rv134-art-choice"><button data-action="rv134-art-select" data-id="${S(p.id)}" aria-label="Edit ${S(p.name)}">${cardArt(p)}</button><small>${S(p.name)} · ${S(p.code)}</small><button data-action="rv134-art-toggle" data-id="${S(p.id)}" class="btn btn-small ${prefs().ids.includes(p.id)?'btn-primary':'btn-ghost'}">${prefs().ids.includes(p.id)?'✓ Selected':'Select'}</button></div>`).join('')||'<p class="muted small">No matching artworks yet. Load the card catalogue or try another search.</p>'}</div></div>
   <div class="panel"><h3>Selected artwork rotation (${selected.length})</h3><div class="rv134-chosen">${selected.map(x=>`<button class="btn ${workshop.selectedArtId===x.id?'btn-primary':'btn-ghost'}" data-action="rv134-art-select" data-id="${S(x.id)}">${S(x.name)} · ${S(x.code)}</button>`).join('')||'<span class="muted small">Choose artwork above. With no selection, the original automatic rotation remains active.</span>'}</div></div>
   ${card?.imageUrl?`<div class="panel rv134-crop-panel"><h3>Adjust visible area: ${S(card.name)} (${S(card.code)})</h3>
   <div class="rv134-tabs"><button class="btn ${workshop.cropMode==='mobile'?'btn-primary':'btn-ghost'}" data-action="rv134-crop-mode" data-mode="mobile">Mobile</button><button class="btn ${workshop.cropMode==='desktop'?'btn-primary':'btn-ghost'}" data-action="rv134-crop-mode" data-mode="desktop">Desktop</button></div>
   <p class="muted small">The outlined rectangle shows the portion of this card's artwork visible in the homepage banner. Drag it, or adjust the sliders. Preview updates immediately.</p>
   <div class="rv134-crop-layout"><div><div class="rv134-original-image"><img id="rv134-full" src="${S(card.imageUrl)}" alt="${S(card.name)} full card artwork"><div class="rv134-crop-frame" id="rv134-crop-frame" tabindex="0" aria-label="Visible area. Drag to position crop." role="slider" aria-valuetext="Visible region crop"><span>VISIBLE ON HOME</span></div></div></div>
   <div class="rv134-editor-controls">${[['zoom','Zoom',100,200],['x','Horizontal position',0,100],['y','Vertical position',0,100]].map(([k,label,min,max])=>`<label><span>${label}: <b id="rv134-val-${k}">${Math.round(crop[k])}</b>${k==='zoom'?'%':'%'}</span><input id="rv134-crop-${k}" type="range" min="${min}" max="${max}" value="${crop[k]}"></label>`).join('')}
   <button data-action="rv134-art-reset-crop" class="btn btn-ghost">Reset crop</button></div></div>
   <h3>Live homepage banner preview</h3><div class="rv134-live-banner ${workshop.cropMode==='mobile'?'mobile':'desktop'}" id="rv134-live-banner"><img id="rv134-live-image" src="${S(card.imageUrl)}" alt="Selected artwork live crop"><div class="rv134-live-shade"></div><div class="rv134-live-text"><small>MY RIFTBOUND COLLECTION</small><strong>Your cards. Your decks.</strong><span>Home statistics and text remain readable.</span></div></div>
   <p class="muted micro">Cropping is saved separately for mobile and desktop. Differences in screen dimensions can change the visible area slightly.</p></div>`:''}
   <div class="row wrap"><button class="btn btn-primary" data-action="rv134-art-save">Save artwork settings</button><button class="btn btn-ghost" data-action="rv134-art-default">Restore default rotation</button><button class="btn btn-ghost" data-action="rv134-art-close">Back to Home</button></div></div>`;
 }
 function showArtworkManager(){ui.modal=null;if(ui.tab!=='artwork')setTab('artwork');else render();}
 let cropSaveTimer=null;
 function queueCropSave(){clearTimeout(cropSaveTimer);cropSaveTimer=setTimeout(()=>{cropSaveTimer=null;save();},500);}
 function flushCropSave(){if(cropSaveTimer){clearTimeout(cropSaveTimer);cropSaveTimer=null;}return save();}
 function persistCrop(){if(!workshop.selectedArtId)return;const obj=prefs(),c=currentCrop(workshop.selectedArtId);obj.crops[workshop.selectedArtId]||(obj.crops[workshop.selectedArtId]={});obj.crops[workshop.selectedArtId][workshop.cropMode]=c;queueCropSave();}
 function updateCrop(){const card=getMeta(workshop.selectedArtId),c=currentCrop(workshop.selectedArtId);const frame=document.getElementById('rv134-crop-frame');const full=document.getElementById('rv134-full');const live=document.getElementById('rv134-live-image');
   if(!card||!frame||!full)return;
   const W=workshop.cropMode==='mobile'?350:720,H=workshop.cropMode==='mobile'?245:250;
   const iw=full.naturalWidth||300,ih=full.naturalHeight||420;
   const scale=Math.max(W/iw,H/ih)*c.zoom/100;
   const fw=Math.min(1,W/(iw*scale)),fh=Math.min(1,H/(ih*scale));
   frame.style.width=(100*fw)+'%';frame.style.height=(100*fh)+'%';
   frame.style.left=(100*(1-fw)*c.x/100)+'%';frame.style.top=(100*(1-fh)*c.y/100)+'%';
   if(live){live.style.objectPosition=c.x+'% '+c.y+'%';live.style.transform=`scale(${c.zoom/100})`;live.style.transformOrigin=c.x+'% '+c.y+'%';}
   for(const k of ['x','y','zoom']){const label=document.getElementById('rv134-val-'+k);if(label)label.textContent=Math.round(c[k]);}
 }
 function initCropUI(){const img=document.getElementById('rv134-full');if(img){img.onload=updateCrop;updateCrop();}}
 let pointerStart=null;
 document.addEventListener('pointerdown',e=>{const f=e.target.closest('#rv134-crop-frame');if(!f)return;pointerStart={startX:e.clientX,startY:e.clientY,...currentCrop(workshop.selectedArtId)};f.setPointerCapture?.(e.pointerId);e.preventDefault();},true);
 document.addEventListener('pointermove',e=>{if(!pointerStart)return;const f=document.getElementById('rv134-crop-frame'),img=document.getElementById('rv134-full');if(!f||!img)return;
   const c=currentCrop(workshop.selectedArtId),width=Math.max(1,img.getBoundingClientRect().width-f.getBoundingClientRect().width),height=Math.max(1,img.getBoundingClientRect().height-f.getBoundingClientRect().height);
   c.x=Math.round(Math.min(100,Math.max(0,pointerStart.x+(e.clientX-pointerStart.startX)*100/width)));
   c.y=Math.round(Math.min(100,Math.max(0,pointerStart.y+(e.clientY-pointerStart.startY)*100/height)));
   const stored=prefs().crops[workshop.selectedArtId]||(prefs().crops[workshop.selectedArtId]={});stored[workshop.cropMode]=c;
   for(const key of ['x','y']){const el=document.getElementById('rv134-crop-'+key);if(el)el.value=c[key];}updateCrop();},true);
 document.addEventListener('pointerup',()=>{if(pointerStart){pointerStart=null;flushCropSave();}},true);
 document.addEventListener('input',e=>{
   if(e.target.id==='rv134-art-search'){workshop.artQuery=e.target.value;const caret=e.target.selectionStart;showArtworkManager();const input=document.getElementById('rv134-art-search');input?.focus();input?.setSelectionRange(caret,caret);return;}
   const k=e.target.id?.match(/^rv134-crop-(x|y|zoom)$/)?.[1];if(k){const o=prefs(),id=workshop.selectedArtId;const c=currentCrop(id);c[k]=Number(e.target.value);o.crops[id]||(o.crops[id]={});o.crops[id][workshop.cropMode]=c;updateCrop();queueCropSave();}
 },true);
 document.addEventListener('change',e=>{
   if(e.target.id==='rv134-import-file'){
     const file=e.target.files?.[0];if(!file)return;if(file.size>200000){toast('TXT too large.',true);return;}
     file.text().then(t=>{workshop.reference=t;const input=document.getElementById('rv134-ref');if(input)input.value=t;toast('Reference TXT loaded. Review it before importing.');}).catch(()=>toast('Unable to read TXT file.',true));
   }
 },true);
 document.addEventListener('click',e=>{
   const btn=e.target.closest('[data-action^="rv134-"]');if(!btn)return;
   e.preventDefault();e.stopImmediatePropagation();const a=btn.dataset.action;
   try{
     if(a==='rv134-mode'){captureInputs();workshop.mode=btn.dataset.mode||'home';workshop.compare=null;render();return;}
     if(a==='rv134-generate'){captureInputs();workshop.draft=buildDeck(workshop.legend,workshop.style,workshop.focus,workshop.variant);rememberDraft();render();return;}
     if(a==='rv134-save'){saveDraft(workshop.draft);return;}
     if(a==='rv134-add-required'){
       const n=N(document.getElementById('rv134-require-card')?.value),qty=Number(document.getElementById('rv134-require-qty')?.value);
       const g=cardGroup(n);if(!g||!['unit','spell','gear','champion unit'].includes(N(g.defaultPrint.type)))throw Error('Select a known main-deck card.');
       if(!Number.isInteger(qty)||qty<1||qty>3)throw Error('Choose 1 to 3 copies.');
       if(workshop.exclusions.has(n))throw Error('This card is currently excluded.');
       workshop.required.set(n,qty);workshop.draft=null;rememberDraft();render();return;
     }
     if(a==='rv134-add-exclusion'){
       const n=N(document.getElementById('rv134-exclude-card')?.value);if(!cardGroup(n))throw Error('Select a known card.');
       if(workshop.required.has(n))throw Error('Remove the required-card constraint first.');
       workshop.exclusions.add(n);workshop.draft=null;rememberDraft();render();return;
     }
     if(a==='rv134-clear-constraints'){workshop.exclusions.clear();workshop.required.clear();workshop.draft=null;rememberDraft();render();return;}
     if(a==='rv134-why'){showModal('rv134-why',{name:btn.dataset.name,from:'selected'});return;}
     if(a==='rv134-why-not'){const name=document.getElementById('rv134-why-not-name')?.value;
       if(!name||!cardGroup(name))throw Error('Enter a card name from the catalogue.');
       showModal('rv134-why',{name,from:'rejected'});return;}
     if(a==='rv134-close-why'){closeModal();return;}
     if(a==='rv134-deck-picker'||a==='rv134-diagnose'){captureInputs();runDoctor();render();return;}
     if(a==='rv134-lock'){const key=N(btn.dataset.name);if(workshop.locks.has(key))workshop.locks.delete(key);else workshop.locks.add(key);render();return;}
     if(a==='rv134-apply-changes'){updateProposal();render();return;}
     if(a==='rv134-save-proposal'){if(!workshop.compare)return;updateProposal();saveDraft(workshop.compare.proposal);return;}
     if(a==='rv134-card'){showModal('card',{name:btn.dataset.name});return;}
     if(a==='rv134-parse-reference'){
       captureInputs();const url=ensureSafeUrl(workshop.sourceUrl),parsed=parseDeckText(workshop.reference);
       if(parsed.errors.length||!parsed.entries.length)throw Error('Decklist could not be parsed: '+parsed.errors.slice(0,3).join(' · '));
       const title=parsed.suggestedName||'Community Reference';
       workshop.loadedRef={entries:C(parsed.entries),source:workshop.source||'Other public source',creator:workshop.creator,url,importedAt:new Date().toISOString(),title};
       workshop.referenceDraft=deckFrom(parsed.entries,'Adapted '+title);workshop.locks.clear();render();return;
     }
     if(a==='rv134-adapt'){runAdapt();render();return;}
     if(a==='rv134-save-adapted'){saveDraft(workshop.referenceDraft,workshop.loadedRef);return;}
     if(a==='rv134-art-manager'){showArtworkManager();return;}
     if(a==='rv134-art-select'){if(cropSaveTimer&&!flushCropSave())return;workshop.selectedArtId=btn.dataset.id;showArtworkManager();return;}
     if(a==='rv134-art-toggle'){const id=btn.dataset.id,p=prefs();if(!Array.isArray(p.ids))p.ids=[];
       if(p.ids.includes(id)){p.ids=p.ids.filter(x=>x!==id);if(workshop.selectedArtId===id)workshop.selectedArtId=p.ids[0]||'';}
       else{p.ids.push(id);workshop.selectedArtId=id;}
       nextHeroArt(true);if(!flushCropSave())return;showArtworkManager();return;}
     if(a==='rv134-crop-mode'){if(cropSaveTimer&&!flushCropSave())return;workshop.cropMode=btn.dataset.mode==='desktop'?'desktop':'mobile';showArtworkManager();return;}
     if(a==='rv134-art-save'){if(!flushCropSave())return;setTab('overview');toast('Homepage artwork saved and verified.');return;}
     if(a==='rv134-art-default'){if(!confirm('Restore automatic homepage rotation? Your saved crops will remain available.'))return;prefs().ids=[];workshop.selectedArtId='';nextHeroArt(true);if(!flushCropSave())return;showArtworkManager();return;}
     if(a==='rv134-art-reset-crop'){const id=workshop.selectedArtId;if(id){prefs().crops[id]||(prefs().crops[id]={});delete prefs().crops[id][workshop.cropMode];if(!flushCropSave())return;showArtworkManager();}return;}
     if(a==='rv134-art-close'){if(cropSaveTimer&&!flushCropSave())return;setTab('overview');return;}
   }catch(err){console.warn('RiftArmoury 1.34 action failed',err);toast(err.message||'Action could not be completed.',true);}
 },true);
 document.addEventListener('change',e=>{if(e.target.dataset.lock){const k=N(e.target.dataset.lock);if(e.target.checked)workshop.locks.add(k);else workshop.locks.delete(k);}if(e.target.dataset.change&&workshop.compare){const n=Number(e.target.dataset.change);if(workshop.compare.changes[n])workshop.compare.changes[n].accepted=e.target.checked;}},true);
 // Keep a small, testable public API for future features; no private token or external AI calls.
 window.RiftArmoury134={version:'1.34.2',buildDeck,assess,weighted,roles:extRoles,doctorSuggestions,applySuggestedSwap,updateProposal,workshop,prefs,runAdapt};
})();
