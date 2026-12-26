'use strict';
/* v1.35.4 staged usability: display-only preferences, deep inventory filters and help dialogs.
   No deck, card or allocation data is modified by these features. */
(function(){
  const DECK_ORDER_KEY='riftarmoury-deck-order-v1354';
  const PRIMARY_DECK_KEY='riftarmoury-primary-deck-v1354';
  const DEFAULT_SECTIONS=['MainDeck','Legend','Champion','Runes','Battlefields','Sideboard'];
  const readList=(key)=>{try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[];}catch(e){return [];}};
  let deckOrder=readList(DECK_ORDER_KEY);
  let primaryDeckId=(()=>{try{return localStorage.getItem(PRIMARY_DECK_KEY)||'';}catch(e){return '';}})();
  const allSections=typeof SECTIONS!=='undefined'?SECTIONS:DEFAULT_SECTIONS;
  const normalizeOrder=(arr,valid)=>[...new Set([...arr.filter(v=>valid.includes(v)),...valid])];
  function livePrimaryId(decks=state.decks){return (decks||[]).some(d=>d.id===primaryDeckId)?primaryDeckId:'';}
  function sortedDecks(decks){const list=decks||[];const ids=normalizeOrder(deckOrder,list.map(d=>d.id));const main=livePrimaryId(list);if(main){const i=ids.indexOf(main);if(i>0){ids.splice(i,1);ids.unshift(main);}}return ids.map(id=>list.find(d=>d.id===id)).filter(Boolean);}
  function orderedSections(){return normalizeOrder(DEFAULT_SECTIONS,allSections);}
  function storeList(key,next){
    try{localStorage.setItem(key,JSON.stringify(next));if(localStorage.getItem(key)!==JSON.stringify(next))throw Error('Preference was not saved');return true;}
    catch(e){toast('Display order could not be saved. No deck or inventory data was changed.',true);return false;}
  }
  function changeOrder(which,key,dir){
    if(which==='deck'){
      const list=sortedDecks(state.decks).map(d=>d.id);const i=list.indexOf(key),j=i+dir;
      const primary=livePrimaryId();
      if(i<0||j<0||j>=list.length||key===primary||list[j]===primary)return;
      [list[i],list[j]]=[list[j],list[i]];
      if(storeList(DECK_ORDER_KEY,list)){deckOrder=list;render();}
    }
  }
  function setPrimaryDeck(id){
    if(!state.decks.some(d=>d.id===id))return;
    const nextPrimary=(primaryDeckId===id)?'':id;
    const oldOrder=deckOrder.slice();
    const oldPrimary=primaryDeckId;
    const ordered=sortedDecks(state.decks).map(d=>d.id);
    // Selecting a main deck also makes its manual order first; removing the star
    // leaves it in its current position until the user moves it manually.
    const nextOrder=nextPrimary?[nextPrimary,...ordered.filter(x=>x!==nextPrimary)]:ordered;
    const oldOrderValue=localStorage.getItem(DECK_ORDER_KEY);
    const oldPrimaryValue=localStorage.getItem(PRIMARY_DECK_KEY);
    try{
      localStorage.setItem(DECK_ORDER_KEY,JSON.stringify(nextOrder));
      localStorage.setItem(PRIMARY_DECK_KEY,nextPrimary);
      if(localStorage.getItem(DECK_ORDER_KEY)!==JSON.stringify(nextOrder)||localStorage.getItem(PRIMARY_DECK_KEY)!==nextPrimary)throw Error('Preference write verification failed');
      deckOrder=nextOrder;
      primaryDeckId=nextPrimary;
      render();
      // Restore active search/filter visibility after rerendering the library.
      document.getElementById('rvdr-deck-search')?.dispatchEvent(new Event('input',{bubbles:true}));
      toast(nextPrimary?'Main deck pinned to the top.':'Main deck star removed.');
    }catch(e){
      // Preferences are separate from inventory. Restore any partially written key.
      try{if(oldOrderValue===null)localStorage.removeItem(DECK_ORDER_KEY);else localStorage.setItem(DECK_ORDER_KEY,oldOrderValue);
          if(oldPrimaryValue===null)localStorage.removeItem(PRIMARY_DECK_KEY);else localStorage.setItem(PRIMARY_DECK_KEY,oldPrimaryValue);}catch(_e){}
      deckOrder=oldOrder;
      primaryDeckId=oldPrimary;
      toast('Main deck preference could not be saved. Your decks and inventory are unchanged.',true);
    }
  }
  window.rvUi1354={sortedDecks,orderedSections,primaryDeckId:()=>livePrimaryId()};
  // app.js uses this UI-only visual order when rendering the card tables.
  window.getVisualDeckSections=orderedSections;
  const info={
    'deck-counts':{title:'Deck counts',body:'Counters show planned card quantities, not how many physical cards you own. The fraction uses the standard 1v1 deck guide and does not certify tournament legality.'},
    'deck-status':{title:'Deck progress',body:'Assigned copies are reserved for this deck. Bulk cards are unreserved copies available to assign. Cards in other decks cannot be assigned twice. A decklist can exist without owning any of its cards.'},
    'deck-order':{title:'Arrange your decks',body:'Tap ☆ to mark one saved deck as your Main Deck; it moves straight to the top. Tap ★ to unmark it, or star a different deck to switch. Use ↑ and ↓ to arrange the others. These display preferences stay in this browser and never change inventory or card assignments.'},
    'inventory-search':{title:'Inventory filters',body:'Search by card name or collector code, then combine Set, Card type, Domain, Energy and Power filters. Every result is a physical printing/finish you own. A card with an unknown cost is excluded if you select a cost limit. Nothing is removed from your collection.'},
    'inventory-price':{title:'Inventory prices',body:'Prices are estimates from external market data and may be unavailable or outdated. A missing quote does not affect your physical collection or deck assignments.'},
    'storage-save':{title:'How saving works',body:'Deck changes save automatically to this browser. Use Save Deck to verify. Export JSON backups regularly, especially before replacing files. If a save fails, do not refresh until you have exported a backup.'}
  };
  Object.assign(info,{
    'page-overview':{title:'Home',body:'Your collection dashboard shows physical copies, available Bulk, assigned cards, quick actions and recent scans. Homepage artwork can be customised without changing inventory.'},
    'page-search':{title:'Card catalogue',body:'Search by name, set or collector code. Open a card to view its printings and where owned copies are stored. Catalogue data and prices may need an internet connection.'},
    'page-inventory':{title:'Your Inventory',body:'Inventory counts physical copies across Bulk, storage locations and decks. Advanced Search combines multiple sets, card type, domain, Energy and Power ranges; filtering never changes ownership.'},
    'page-scan':{title:'Card Scanner',body:'Keep the printed collector code sharp. Smart Scan may ask you to verify finish and exact artwork, especially for Runes and alternate prints. Leaving Scanner stops the camera.'},
    'page-decks':{title:'My Decks',body:'Create and manage saved decks and physical assignments. Tap a star to pin your main saved deck to the top; move other decks with arrows. Open a deck to see requirements and available Bulk.'},
    'page-deck-detail':{title:'Deck details',body:'Main Deck appears first. Needed quantities are decklist requirements; assigned quantities represent physical copies moved from available Bulk. A decklist can contain cards you do not own. Changes save automatically, and Save Deck verifies them.'},
    'page-workshop':{title:'Deck Workshop',body:'Existing generation, Deck Doctor, adaptation, strategic-role and synergy tools are available, but new Workshop development is paused. Proposed decks do not automatically allocate physical cards.'},
    'page-artwork':{title:'Homepage artwork',body:'Search and select card artwork. Move the crop frame or adjust the zoom and position, using the live homepage preview. Only the crop image should be dimmed outside the visible area. Save to keep your changes.'},
    'page-counter':{title:'Point Counter',body:'Track your points and your opponent’s points. Use + and −, Undo, or Reset. Choose 1v1 or 2v2; changing format may reset the counters.'},
    'page-settings':{title:'Settings & Backup',body:'Your inventory and decks are saved in this browser, not in a cloud account. Export JSON before updating or changing browsers. Settings include animation preferences and recovery options.'},
    'page-wishlist':{title:'Wishlist',body:'Track desired cards and compare them with your owned collection. Wishlist entries do not count as owned physical copies.'},
    'page-locations':{title:'Storage locations',body:'Keep physical cards organised across Bulk, assigned decks, and named storage locations. A physical copy must belong to only one location at a time.'},
    'page-sets':{title:'Card Sets',body:'Browse cards by release set. Exact printings and alternate art have their own collector codes and artwork.'},
    'page-history':{title:'Scan history',body:'Review previous scans and verify card identities or finishes. Recent scans on Home are visit-only; saved collection records remain unchanged.'},
    'page-rules':{title:'Rules Library',body:'Search bundled Riftbound rules and reference links. Check the official Rules Hub before competitive events, because bans and rulings can change.'},
    'page-banned':{title:'Banned cards',body:'The app displays format-specific restrictions from a dated snapshot. An old or unverified feed is not proof that a card is legal for an event.'},
    'page-roles':{title:'Strategic Roles',body:'The 56 Riftbound-specific roles describe what cards do. The app uses card text to suggest roles, but uncertain detections need review. Your manually assigned roles override suggestions.'},
    'modal-card':{title:'Card details',body:'Inspect each printing, available quantities and card locations. Tapping artwork opens a larger view. Physical copies can be added to Bulk by exact printing and finish.'},
    'modal-printing-detail':{title:'Printing details',body:'This view is for one exact collector-code printing. Its finish, artwork, quantity, and allocations may differ from other printings of the same card.'},
    'modal-image-preview':{title:'Full artwork preview',body:'Tap Close or use Android Back to return to your previous card screen. Zooming does not affect card inventory or saved artwork settings.'},
    'modal-rv133-note-editor':{title:'Edit Strategic Roles',body:'Automatically suggested roles use available ability text. Manual edits take priority and are shared by equivalent card identities. Save changes before leaving; Android Back warns if edits are unsaved.'},
    'modal-v132-deck-builder':{title:'Add required cards',body:'Add legal cards to a decklist requirement first. You can optionally assign compatible copies from Bulk afterward. Unassigned requirements do not change owned stock.'},
    'modal-v132-assign-prompt':{title:'Assign copies',body:'Choose how many compatible physical copies to move from Bulk into the selected deck. You cannot borrow cards reserved in other decks.'},
    'modal-import':{title:'Import a decklist',body:'Importing TXT defines planned card quantities. It does not create ownership or allocate physical cards unless you do so separately.'},
    'modal-menu':{title:'More pages',body:'Open secondary pages including Rules, Settings and history. Android Back closes this menu and returns to your previous page.'},
    'modal-confirm':{title:'Confirmation',body:'Review this action carefully. Destructive actions must not remove your physical inventory accidentally. Export a JSON backup before major changes.'},
    'modal-rv134-why':{title:'Recommendation explanation',body:'Suggestions are rules-based and may depend on incomplete card data. Review exact card text, legality, and resource requirements before accepting.'}
  });
  let helpCurrentId='';
  function helpButton(id,label='More information'){
    return `<button class="rv-info-button" type="button" data-rv-help="${escapeHtml(id)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">i</button>`;
  }
  function showHelp(id,fromHistory=false){
    const entry=info[id];if(!entry)return;
    helpCurrentId=id;
    let root=document.getElementById('rv1354-help-root');if(!root){root=document.createElement('div');root.id='rv1354-help-root';document.body.appendChild(root);}
    root.innerHTML=`<div class="rv-help-shade" data-rv-help-close="backdrop"><div class="rv-help-dialog" role="dialog" aria-modal="true" aria-labelledby="rv-help-title"><div class="rv-help-heading"><h3 id="rv-help-title">${escapeHtml(entry.title)}</h3><button type="button" class="rv-help-x" data-rv-help-close="button" aria-label="Close information">×</button></div><p>${escapeHtml(entry.body)}</p><button type="button" class="btn btn-primary btn-small" data-rv-help-close="button">Got it</button></div></div>`;
    root.querySelector('.rv-help-x')?.focus();
    if(!fromHistory)window.RiftArmouryNav132?.track?.();
  }
  function closeHelp(fromHistory=false){const root=document.getElementById('rv1354-help-root');if(root)root.innerHTML='';helpCurrentId='';if(!fromHistory)window.RiftArmouryNav132?.track?.();}
  window.rvUi1354Help={currentId:()=>helpCurrentId,open:showHelp,close:closeHelp,restore:id=>id?showHelp(id,true):closeHelp(true),helpButton,info};
  const filter={sets:[],type:'all',domain:'all',energyMin:'',energyMax:'',powerMin:'',powerMax:'',opened:false};
  const cardTypes=[['all','All types'],['Unit','Units'],['Gear','Gear'],['Spell','Spells'],['Rune','Runes'],['Legend','Legends'],['Champion','Champions'],['Battlefield','Battlefields'],['Other','Other']];
  const cardType=c=>{
    const s=normalizeName(c?.type||'');
    if(s.includes('unit'))return 'Unit';
    if(s.includes('gear')||s.includes('equipment'))return 'Gear';
    if(s.includes('spell'))return 'Spell';
    if(s.includes('rune'))return 'Rune';
    if(s.includes('legend'))return 'Legend';
    if(s.includes('champion'))return 'Champion';
    if(s.includes('battlefield'))return 'Battlefield';
    return 'Other';
  };
  const domainsOf=c=>Array.isArray(c?.domains)?c.domains.map(x=>String(x).trim()).filter(Boolean):[];
  const costOf=(c,field)=>{
    const v=c?.[field];
    if(v===null||v===undefined||v==='')return null;
    const n=Number(v);return Number.isFinite(n)?n:null;
  };
  const costPass=(value,min,max)=>{
    if(min===''&&max==='')return true;
    if(value===null)return false;
    return (min===''||value>=Number(min))&&(max===''||value<=Number(max));
  };
  function activeFilters(){return !!(filter.sets.length||filter.type!=='all'||filter.domain!=='all'||filter.energyMin!==''||filter.energyMax!==''||filter.powerMin!==''||filter.powerMax!=='');}
  function filteredEntries(){
    const q=normalizeName(ui.inventoryQuery);
    const matches=ownedEntries().filter(e=>{
      const c=e.card||{};
      if(q&&!normalizeName([c.name,c.code,e.finish,c.setName,c.set].join(' ')).includes(q))return false;
      if(filter.sets.length&&!filter.sets.includes(String(c.set||'').toUpperCase()))return false;
      if(filter.type!=='all'&&cardType(c)!==filter.type)return false;
      if(filter.domain!=='all'&&!domainsOf(c).some(d=>normalizeName(d)===normalizeName(filter.domain)))return false;
      if(!costPass(costOf(c,'energy'),filter.energyMin,filter.energyMax))return false;
      if(!costPass(costOf(c,'power'),filter.powerMin,filter.powerMax))return false;
      return true;
    });
    return sortEntries(matches,ui.inventorySort,{price:e=>priceQuoteByKey(e.key)?.amount??null,qty:e=>e.qty,card:e=>e.card,name:e=>e.card.name});
  }
  function selectField(id,label,items,value){return `<label class="rv-filter-field"><span>${label}</span><select id="${id}" class="select">${items.map(([key,label])=>`<option value="${escapeHtml(String(key))}" ${value===String(key)?'selected':''}>${escapeHtml(label)}</option>`).join('')}</select></label>`;}
  function costOptions(){return [['','Any'],...Array.from({length:13},(_,n)=>[String(n),String(n)])];}
  function setPicker(entries){
    const available=[...new Map(entries.map(e=>[String(e.card.set||'').toUpperCase(),e.card.setName||e.card.set||'Unknown set'])).entries()].filter(([v])=>v).sort((a,b)=>String(a[1]).localeCompare(String(b[1])));
    return `<div class="rv-sets-label">Sets <span class="rv-sets-hint">${filter.sets.length?filter.sets.length+' selected':'All sets'}</span></div><div class="rv-filter-set-grid">${available.map(([code,label])=>`<label class="rv-set-chip"><input type="checkbox" data-rv-inv-set="${escapeHtml(code)}" ${filter.sets.includes(code)?'checked':''}/><span>${escapeHtml(label)}</span></label>`).join('')}</div>`;
  }
  function inventoryPanel(){
    const owned=ownedEntries(),results=filteredEntries(),allDomains=[...new Set(owned.flatMap(e=>domainsOf(e.card)))].sort();
    const haveQuery=!!String(ui.inventoryQuery||'').trim();
    return `<section class="panel inventory-lookup rv-deep-inventory"><div class="rv-inventory-head"><h3>Find your cards</h3>${helpButton('inventory-search','How to use inventory filters')}<span class="rv-found-count">${results.length} found</span></div>
      <div class="toolbar sort-toolbar"><div class="search-wrap"><span class="search-icon">⌕</span><input id="inventory-search" class="input input-search" type="search" autocomplete="off" placeholder="Name or collector code…" value="${escapeHtml(ui.inventoryQuery||'')}" /></div>${sortWidget('inventory-sort',ui.inventorySort)}</div>
      <details class="rv-deep-filters" ${filter.opened?'open':''}><summary><span>⚑ Advanced filters ${activeFilters()?'<span class="rv-filter-active">Active</span>':''}</span><span class="rv-filter-chevron">⌄</span></summary><div class="rv-filter-body">${setPicker(owned)}<div class="rv-filter-grid">
      ${selectField('rv-inv-type','Card type',cardTypes,filter.type)}
      ${selectField('rv-inv-domain','Domain',[['all','All domains'],...allDomains.map(v=>[v,v])],filter.domain)}
      ${selectField('rv-inv-energy-min','Energy ≥',costOptions(),filter.energyMin)}
      ${selectField('rv-inv-energy-max','Energy ≤',costOptions(),filter.energyMax)}
      ${selectField('rv-inv-power-min','Power ≥',costOptions(),filter.powerMin)}
      ${selectField('rv-inv-power-max','Power ≤',costOptions(),filter.powerMax)}
      </div><div class="rv-filter-actions"><button type="button" class="btn btn-ghost btn-small" data-rv-inv-clear>Clear filters</button>${helpButton('inventory-search','Inventory filtering guide')}</div></div></details>
      ${(haveQuery||activeFilters()||ui.inventoryBrowseOwned)?ownedRowView(results):`<div class="rv-inventory-prompt"><span>Browse sets below or use search and filters.</span><button type="button" class="btn btn-ghost btn-small" data-rv-inv-show>Show all owned</button></div>`}
      </section>`;
  }
  const oldInventory=renderInventory;
  renderInventory=function(){
    if(ui.inventorySet)return oldInventory();
    const baseline=oldInventory();const start=baseline.indexOf('<div class="panel inventory-lookup">');const end=baseline.indexOf('<div class="section-title">',start);
    if(start<0||end<0)return baseline;
    const trimmed=baseline.slice(0,start).replace(/<p class="muted small">Choose a set to browse its cards, or search your owned collection\. Physical copies stay tracked by printing and finish\.<\/p>/,'');
    return trimmed+inventoryPanel()+baseline.slice(end);
  };
  const oldDeckDetail=renderDeckDetail;
  renderDeckDetail=function(deck){
    let html=oldDeckDetail(deck);
    html=html.replace(/<div class="info-note mb18"><strong>Location guide:<\/strong>[\s\S]*?<\/div>/,`<div class="rv-mini-hint">Card locations ${helpButton('deck-status','What do card statuses mean?')}</div>`);
    if(lastSaveOk){html=html.replace(/<div class="info-note mb18" role="status" id="deck-save-status">[\s\S]*?<\/div>/,`<div class="rv-mini-hint" role="status" id="deck-save-status">✓ Saved automatically ${helpButton('storage-save','How deck saving works')}</div>`);}
    return html;
  };
  const oldDecks=renderDecks;
  renderDecks=function(){
    if(ui.deckId)return oldDecks();
    let html=oldDecks();
    html=html.replace(/<p>Manage your decklists and physical card assignments in one place\.<\/p>/,'');
    html=html.replace(/<p class="rvdr-guide">[\s\S]*?<\/p>/,`<div class="rv-mini-hint">Deck counts ${helpButton('deck-counts','About deck counts')} · Change display order using ↑ ↓ ${helpButton('deck-order','How to arrange decks')}</div>`);
    return html;
  };
  document.addEventListener('click',e=>{
    const help=e.target.closest('[data-rv-help]');if(help){e.preventDefault();e.stopPropagation();showHelp(help.dataset.rvHelp);return;}
    const close=e.target.closest('[data-rv-help-close]');if(close){if(close.dataset.rvHelpClose==='backdrop'&&e.target!==close)return;e.preventDefault();closeHelp();return;}
    const primaryDeck=e.target.closest('[data-rv-primary-deck]');if(primaryDeck){e.preventDefault();e.stopPropagation();setPrimaryDeck(primaryDeck.dataset.rvPrimaryDeck);return;}
    const moveDeck=e.target.closest('[data-rv-move-deck]');if(moveDeck){e.preventDefault();e.stopPropagation();changeOrder('deck',moveDeck.dataset.rvMoveDeck,Number(moveDeck.dataset.rvDir));return;}
    if(e.target.closest('[data-rv-inv-clear]')){filter.sets=[];filter.type='all';filter.domain='all';filter.energyMin='';filter.energyMax='';filter.powerMin='';filter.powerMax='';render();return;}
    if(e.target.closest('[data-rv-inv-show]')){ui.inventoryBrowseOwned=true;render();return;}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('#rv1354-help-root .rv-help-shade'))closeHelp();});
  document.addEventListener('toggle',e=>{if(e.target.matches?.('.rv-deep-filters'))filter.opened=e.target.open;},true);
  document.addEventListener('change',e=>{
    const el=e.target;
    if(el.matches?.('[data-rv-inv-set]')){const value=el.dataset.rvInvSet;filter.sets=el.checked?[...new Set([...filter.sets,value])]:filter.sets.filter(x=>x!==value);filter.opened=true;render();return;}
    const map={'rv-inv-type':'type','rv-inv-domain':'domain','rv-inv-energy-min':'energyMin','rv-inv-energy-max':'energyMax','rv-inv-power-min':'powerMin','rv-inv-power-max':'powerMax'};
    if(map[el.id]){filter[map[el.id]]=el.value;filter.opened=true;render();}
  });
})();
