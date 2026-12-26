'use strict';
/* My Decks visual refresh — presentation-only. No deck state or storage changes. */
(function(){
  const originalRenderDecks = renderDecks;
  const view = { query: '', filter: 'all' };
  const esc = value => escapeHtml(String(value ?? ''));
  const groups = [
    ['Legend','Legend',1],
    ['Champion','Champion',1],
    ['MainDeck','Main',39],
    ['Runes','Runes',12],
    ['Battlefields','Fields',3]
  ];
  function needed(deck,section){
    return (deck.entries||[]).filter(e=>e.section===section).reduce((sum,e)=>sum+Math.max(0,Number(e.required)||0),0);
  }
  function stateOf(deck){
    const need=entriesNeeded(deck), assigned=entriesAssigned(deck), plan=deckAvailabilityPlan(deck);
    const outstanding=Math.max(0,need-assigned);
    let kind='empty',title='Not started';
    if(need>0&&outstanding===0){kind='complete';title='Fully assigned';}
    else if(need>0&&plan.short>0){kind='short';title=`${plan.short} missing`;}
    else if(need>0&&plan.ready>0){kind='ready';title=`${plan.ready} ready in Bulk`;}
    else if(need>0){kind='open';title='Needs assignment';}
    return {kind,title,need,assigned,outstanding,plan,pct:need?Math.min(100,Math.round(100*assigned/need)):0};
  }
  function breakdown(deck,compact=false){
    return `<div class="rvdr-breakdown ${compact?'rvdr-breakdown-compact':''}" aria-label="Decklist requirements by section">${groups.map(([section,label,target])=>{
      const count=needed(deck,section),correct=count===target;
      return `<div class="rvdr-section-count ${correct?'is-guide-match':count>target?'is-over':''}" title="${esc(label)}: ${count} requirement${count===1?'':'s'} (standard 1v1 guide ${target})"><span>${esc(label)}</span><strong>${count}<small>/${target}</small></strong></div>`;
    }).join('')}</div>`;
  }
  function cover(deck){return `<div class="rvdr-cover">${deckLegendArt(deck)}<span class="rvdr-cover-glow"></span><span class="rvdr-cover-caption">RIFTBOUND · DECK COLLECTION</span></div>`;}
  function deckTile(deck){
    const s=stateOf(deck);
    const legend=deck.entries.find(e=>e.section==='Legend');
    const primary=window.rvUi1354?.primaryDeckId?.()===deck.id;
    const all=window.rvUi1354?.sortedDecks?.(state.decks)||state.decks||[];
    const index=all.findIndex(d=>d.id===deck.id);
    const starMarkup=`<button type="button" class="rvdr-primary-star ${primary?'is-primary':''}" data-rv-primary-deck="${esc(deck.id)}" aria-label="${primary?'Remove Main Deck star from':'Make Main Deck:'} ${esc(deck.name)}" aria-pressed="${primary?'true':'false'}" title="${primary?'Main Deck (tap to unstar)':'Star as Main Deck'}">${primary?'★':'☆'}</button>`;
    return `<div class="rvdr-deck-shell ${primary?'rvdr-is-primary':''}"  data-rvdr-name="${esc(deck.name.toLocaleLowerCase())}" data-rvdr-status="${s.kind}" data-rvdr-ready="${s.plan.ready>0?'yes':'no'}"><button type="button" class="rvdr-deck" data-action="open-deck" data-id="${esc(deck.id)}" data-rvdr-name="${esc(deck.name.toLocaleLowerCase())}" data-rvdr-status="${s.kind}" data-rvdr-ready="${s.plan.ready>0?'yes':'no'}" aria-label="Open ${esc(deck.name)}, ${s.title}">
      ${cover(deck)}
      <div class="rvdr-deck-body">
        <div class="rvdr-name-row"><div class="rvdr-title-group"><h3>${esc(deck.name)}</h3><span class="rvdr-subtitle">${legend?`Legend · ${esc(legend.name)}`:'Legend not selected'}</span></div><span class="rvdr-chevron" aria-hidden="true">›</span></div>
        <div class="rvdr-state-line"><span class="rvdr-state rvdr-${s.kind}">${esc(s.title)}</span><span class="rvdr-ratio">${s.assigned} / ${s.need} assigned</span></div>
        <div class="rvdr-progress" role="progressbar" aria-label="Physical card allocation" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.pct}"><span style="width:${s.pct}%"></span></div>
        ${breakdown(deck,true)}
      </div>
    </button><div class="rvdr-move-actions">${starMarkup}<span>${primary?'Main Deck':'Star as main'}</span><button type="button" data-rv-move-deck="${esc(deck.id)}" data-rv-dir="-1" aria-label="Move ${esc(deck.name)} up" ${index<=0||primary||all[index-1]?.id===window.rvUi1354?.primaryDeckId?.()?'disabled':''}>↑</button><button type="button" data-rv-move-deck="${esc(deck.id)}" data-rv-dir="1" aria-label="Move ${esc(deck.name)} down" ${index>=all.length-1||primary?'disabled':''}>↓</button></div></div>`;
  }
  function listing(){
    const decks=window.rvUi1354?.sortedDecks?.(state.decks)||state.decks||[];
    const statuses=decks.map(d=>stateOf(d));
    const complete=statuses.filter(s=>s.kind==='complete').length;
    const ready=statuses.filter(s=>s.plan.ready>0).length;
    const short=statuses.filter(s=>s.plan.short>0).length;
    const issues=allocationWarning(inventoryAllocationIssues());
    return `<div class="rvdr-listing">
      <div class="rvdr-heading"><div><div class="eyebrow">YOUR COLLECTION</div><h2>Deck Library</h2><p>Manage your decklists and physical card assignments in one place.</p></div><div class="rvdr-actions"><button class="btn btn-ghost" data-action="new-empty-deck">＋ New deck</button><button class="btn btn-primary" data-action="open-import">↥ Import TXT</button></div></div>
      ${issues}
      <div class="rvdr-overview"><div><strong>${decks.length}</strong><span>Saved decks</span></div><div><strong>${complete}</strong><span>Fully assigned</span></div><div><strong>${ready}</strong><span>Bulk available</span></div><div><strong>${short}</strong><span>Needs cards</span></div></div>
      ${decks.length?`<div class="rvdr-controls"><label class="rvdr-search"><span aria-hidden="true">⌕</span><input id="rvdr-deck-search" type="search" placeholder="Search your decks…" value="${esc(view.query)}" aria-label="Search your decks" autocomplete="off" /></label><select id="rvdr-deck-filter" aria-label="Filter decks"><option value="all" ${view.filter==='all'?'selected':''}>All decks</option><option value="complete" ${view.filter==='complete'?'selected':''}>Fully assigned</option><option value="ready" ${view.filter==='ready'?'selected':''}>Bulk available</option><option value="short" ${view.filter==='short'?'selected':''}>Needs cards</option><option value="empty" ${view.filter==='empty'?'selected':''}>Not started</option></select></div><div class="rvdr-deck-grid">${decks.map(deckTile).join('')}</div><div class="rvdr-no-filter" hidden>No decks match this filter.</div><p class="rvdr-guide">Section counts indicate decklist requirements against a standard 1v1 guide; they are not an official legality verdict. Assignment progress refers only to physical copies reserved for this deck.</p>`:`<div class="rvdr-empty"><div class="rvdr-empty-icon">▤</div><h3>Your decks will appear here</h3><p>Create a deck or import a RiftAtlas TXT list to start tracking cards and allocations.</p><div class="rvdr-actions"><button class="btn btn-primary" data-action="new-empty-deck">＋ Create deck</button><button class="btn btn-ghost" data-action="open-import">↥ Import TXT</button></div></div>`}
    </div>`;
  }
  function detail(original,deck){
    const s=stateOf(deck),legend=deck.entries.find(e=>e.section==='Legend');
    const top=`<section class="rvdr-detail-hero">${cover(deck)}<div class="rvdr-detail-copy"><div class="eyebrow">MY DECKS / DECK MANAGER</div><h2>${esc(deck.name)}</h2><p>${legend?esc(legend.name):'Legend not selected'} · Created ${esc(shortDate(deck.createdAt))}</p><div class="rvdr-detail-progress-label"><span class="rvdr-state rvdr-${s.kind}">${esc(s.title)}</span><strong>${s.assigned} / ${s.need} assigned</strong></div><div class="rvdr-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.pct}" aria-label="Physical card allocation"><span style="width:${s.pct}%"></span></div>${breakdown(deck)}</div></section>`;
    // Preserve the original buttons, save status, allocation summary, and complete card tables.
    const anchor='<div class="deck-head">';
    if(!original.includes(anchor))return original;
    return original.replace(anchor,top+anchor).replace('<div class="deck-head">','<div class="deck-head rvdr-original-head">');
  }
  renderDecks=function(){
    if(ui.deckId){const deck=findDeck(ui.deckId);if(deck)return detail(originalRenderDecks(),deck);}
    return listing();
  };
  function applyFilters(){
    const cards=Array.from(document.querySelectorAll('.rvdr-deck-grid > .rvdr-deck-shell'));
    if(!cards.length)return;
    let visible=0;
    const query=view.query.trim().toLocaleLowerCase();
    for(const card of cards){
      const status=card.dataset.rvdrStatus||'';
      // The "Bulk available" filter includes incomplete decks even if some copies are missing.
      const show=(!query||(card.dataset.rvdrName||'').includes(query)) &&
        (view.filter==='all'||status===view.filter||(view.filter==='ready'&&card.dataset.rvdrReady==='yes'));
      card.hidden=!show;
      if(show)visible++;
    }
    const canMove=view.filter==='all'&&!query;
    const listed=window.rvUi1354?.sortedDecks?.(state.decks)||state.decks||[];
    const pinned=window.rvUi1354?.primaryDeckId?.()||'';
    for(const button of document.querySelectorAll('.rvdr-move-actions [data-rv-move-deck]')){
      const i=listed.findIndex(d=>d.id===button.dataset.rvMoveDeck),j=i+Number(button.dataset.rvDir);
      button.disabled=!canMove||i<0||j<0||j>=listed.length||listed[i]?.id===pinned||listed[j]?.id===pinned;
    }
    const empty=document.querySelector('.rvdr-no-filter');if(empty)empty.hidden=visible!==0;
  }
  document.addEventListener('input',event=>{
    if(event.target?.id!=='rvdr-deck-search')return;
    view.query=event.target.value||'';applyFilters();
  });
  document.addEventListener('change',event=>{
    if(event.target?.id!=='rvdr-deck-filter')return;
    view.filter=event.target.value;applyFilters();
  });
})();
