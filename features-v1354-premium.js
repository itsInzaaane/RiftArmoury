'use strict';
/* v1.35.4 — Contextual help on every page and subtle motion. Presentation-only;
   no edits to the inventory/deck state or the existing DATA_KEY. */
(function(){
 const MOTION_KEY='riftarmoury-motion-v1354';
 let preference='subtle';
 try{preference=localStorage.getItem(MOTION_KEY)==='off'?'off':'subtle';}catch(e){}
 function motionMode(){return preference==='off'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'off':'subtle';}
 function applyMotion(){document.documentElement.dataset.motion=motionMode();}
 applyMotion();
 const pageId=()=>ui.deckId&&ui.tab==='decks'?'page-deck-detail':'page-'+ui.tab;
 function titleInfo(){
  const heading=document.getElementById('page-title');if(!heading)return;
  let line=heading.parentElement?.classList.contains('rv-title-line')?heading.parentElement:null;
  if(!line){line=document.createElement('div');line.className='rv-title-line';heading.parentNode.insertBefore(line,heading);line.appendChild(heading);}
  let button=line.querySelector('#rv-main-page-help');
  if(!button){button=document.createElement('button');button.type='button';button.className='rv-info-button';button.id='rv-main-page-help';button.textContent='i';line.appendChild(button);}
  let back=line.querySelector('#rv-main-page-back');
  if(!back){back=document.createElement('button');back.type='button';back.className='rv-header-back';back.id='rv-main-page-back';back.dataset.rvNavBack='';back.textContent='‹';back.title='Go back';back.setAttribute('aria-label','Go back to previous page');line.prepend(back);}
  back.hidden=!window.RiftArmouryNav132?.canGoBack?.();
  button.dataset.rvHelp=pageId();
  const title=window.rvUi1354Help?.info?.[pageId()]?.title||'Page information';
  button.title='About '+title;button.setAttribute('aria-label','About '+title);
 }
 function inlineContext(){
  const root=document.getElementById('main');if(!root)return;
  // Only add contextual helpers where they do not obscure existing controls.
  const hints={
   scan:['.scanner-controls','page-scan'],
   inventory:['.rv-inventory-head','inventory-search'],
   decks:['.rvdr-heading','deck-order'],
   artwork:['.rv134-art-shell h2','page-artwork'],
   settings:['.panel-heading','page-settings'],
   counter:['.rv-counter-header','page-counter'],
   workshop:['.rv133-workshop-banner','page-workshop']
  };
  const [selector,help]=hints[ui.tab]||[];
  if(!selector)return;
  const region=root.querySelector(selector);
  if(region&&!region.querySelector('[data-rv-help]')){
   const span=document.createElement('span');span.className='rv-inline-context';span.innerHTML=window.rvUi1354Help?.helpButton?.(help,'More information')||'';
   region.appendChild(span);
  }
 }
 function modalInfo(){
  const root=document.getElementById('modal-root');if(!root||!ui.modal)return;
  const header=root.querySelector('.modal-head, .art-preview-header');if(!header||header.querySelector('.rv-modal-info'))return;
  const id=window.rvUi1354Help?.info?.['modal-'+ui.modal.type]?'modal-'+ui.modal.type:pageId();
  const button=document.createElement('span');button.className='rv-modal-info';
  button.innerHTML=window.rvUi1354Help?.helpButton?.(id,'About this dialog')||'';
  const close=header.querySelector('[data-action="close-modal"], [data-action="art-preview-close"]');
  if(close)close.before(button);else header.appendChild(button);
 }
 const priorRender=render;
 render=function(){const r=priorRender();titleInfo();inlineContext();modalInfo();return r;};
 const priorModal=renderModal;
 renderModal=function(){const r=priorModal();modalInfo();window.RiftArmouryNav132?.track?.();return r;};
 const priorSettings=renderSettings;
 renderSettings=function(){
  const base=priorSettings();
  const mode=motionMode();
  return base+`<section class="panel mt16 rv-motion-settings"><div class="row-between wrap"><div><h3>App animations</h3><span class="muted small">Smooth, lightweight transitions. Your system's Reduce Motion setting is respected.</span></div><select id="rv-motion-setting" class="select" aria-label="App animation preference"><option value="subtle" ${preference==='subtle'?'selected':''}>Subtle & Premium</option><option value="off" ${preference==='off'?'selected':''}>Off</option></select></div>${mode==='off'&&preference!=='off'?'<p class="muted micro">Reduced motion is enabled in your device settings.</p>':''}</section>`;
 };
 window.riftarmouryCanNavigateBack=route=>{
  const leavingEditor=ui.modal?.type==='rv133-note-editor'&&(route.modal?.type!=='rv133-note-editor'||route.modal?.name!==ui.modal?.name);
  if(leavingEditor&&typeof window.riftarmouryRoleLeaveGuard==='function'&&!window.riftarmouryRoleLeaveGuard())return false;
  if(ui.tab==='artwork'&&route.tab!=='artwork'&&typeof window.riftarmouryCropLeaveGuard==='function'&&!window.riftarmouryCropLeaveGuard()){
   toast('Artwork changes are not saved. Use Retry Save or export your backup before leaving.',true);return false;
  }
  return true;
 };
 // Stop unwanted on-screen navigation BEFORE legacy click handlers perform it.
 document.addEventListener('click',event=>{
  const target=event.target.closest('[data-nav],[data-action]');if(!target)return;
  const action=target.dataset.action||'';
  const leave=['close-modal','close-modal-backdrop','back-to-decks','rv133-cancel','rv134-art-close'].includes(action)||!!target.dataset.nav;
  if(action==='close-modal-backdrop'&&event.target!==target)return;
  if(!leave)return;
  const next={tab:target.dataset.nav||ui.tab,modal:target.dataset.nav?null:action==='close-modal'||action==='close-modal-backdrop'||action==='rv133-cancel'?null:ui.modal};
  if(!window.riftarmouryCanNavigateBack(next)){event.preventDefault();event.stopImmediatePropagation();}
 },true);
 document.addEventListener('click',event=>{
  const back=event.target.closest('[data-rv-nav-back]');if(!back)return;
  event.preventDefault();event.stopImmediatePropagation();window.RiftArmouryNav132?.goBack?.();
 },true);
 document.addEventListener('change',event=>{
  if(event.target?.id!=='rv-motion-setting')return;
  const next=event.target.value==='off'?'off':'subtle';
  try{localStorage.setItem(MOTION_KEY,next);if(localStorage.getItem(MOTION_KEY)!==next)throw Error('write rejected');preference=next;applyMotion();toast(next==='off'?'Animations disabled.':'Subtle animations enabled.');}
  catch(e){event.target.value=preference;toast('Could not save animation preference. Your inventory is unchanged.',true);}
 },true);
 // Escape should close the topmost layer, not jump tabs or exit the app.
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.defaultPrevented)return;
  if(window.rvUi1354Help?.currentId?.()){event.preventDefault();window.rvUi1354Help.close();return;}
  if(ui.modal?.type==='image-preview')return; // existing image handler
  if(ui.modal){
   if(!window.riftarmouryCanNavigateBack({tab:ui.tab,modal:null}))return;
   event.preventDefault();closeModal();
  }
 },true);
 // The first content render occurred before this final extension loaded.
 titleInfo();inlineContext();modalInfo();
})();
