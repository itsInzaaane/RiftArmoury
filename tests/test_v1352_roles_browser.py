"""v1.35.2 local Chromium checks using isolated HTML injection; page refresh simulated by reloading persisted bytes in a new browser context."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re, json
ROOT=Path(__file__).resolve().parents[1]
raw=(ROOT/'index.html').read_text()
html=re.sub(r'<script[^>]*>.*?</script>','',raw,flags=re.S)
html=re.sub(r'<link[^>]*rel="stylesheet"[^>]*>','',html)
scripts=re.findall(r'<script src="([^"?]+)',raw)
styles=re.findall(r'<link rel="stylesheet" href="([^"?]+)',raw)
fixture=[
 {'name':'Jinx, Loose Cannon','public_code':'OGN-L01','text':{'plain':'If you have 1 or fewer cards in your hand, draw 1.'}},
 {'name':'Sona, Harmonious','public_code':'SFD-021','text':{'plain':'Ready a rune.'}},
 {'name':'Opponent Example','public_code':'TST-001','text':{'plain':'Your opponent draws 1 card.'}},
 {'name':'Conquer Agent','public_code':'TST-002','text':{'plain':'When you conquer a battlefield: Draw 1. Create a Recruit unit token.'}},
 {'name':'Missing Ability','public_code':'TST-003','text':{'plain':''}}
]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 def start(seed=None):
  page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('about:blank')
  # Use a controlled localStorage stub; no live CDN, and write-through on every save.
  page.add_init_script('window.__dummy=1')
  page.set_content(html,wait_until='domcontentloaded',timeout=15000)
  page.evaluate('''seed=>{
   let data=Object.assign({},seed);window.__testStorage=data;
   Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>Object.prototype.hasOwnProperty.call(data,k)?data[k]:null,
      setItem:(k,v)=>{if(window.__denySave&&k==='riftvault-local-v1')throw new DOMException('Quota exceeded','QuotaExceededError');data[k]=String(v)},removeItem:k=>{delete data[k]},key:i=>Object.keys(data)[i]||null,get length(){return Object.keys(data).length}}});
   Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});
   window.fetch=async()=>{throw Error('offline fixture')};
   Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
  }''',seed or {})
  for css in styles:page.add_style_tag(content=(ROOT/css).read_text())
  for script in scripts:page.add_script_tag(content=(ROOT/script).read_text())
  assert not errors,errors
  return page,errors
 page,errors=start()
 data=page.evaluate('''fixture=>{
   const test=window.RiftArmouryRoles;
   test.ingest({cards:fixture});
   const names=['Jinx, Loose Cannon','Sona, Harmonious','Opponent Example','Conquer Agent'];
   return {roleCount:test.roles.length,groupCount:test.groups.length,jinx:test.details(names[0]).selected,
    sona:test.details(names[1]).selected,opponent:test.details(names[2]).selected,conquer:test.details(names[3]).selected};
 }''',fixture)
 assert data['roleCount']==56 and data['groupCount']==7,data
 assert {'Card Draw','Hand Size Condition'}.issubset(data['jinx']),data
 assert 'Rune Refresh' in data['sona'],data
 assert 'Card Draw' not in data['opponent'],data
 assert {'Conquer Trigger','Card Draw','Unit Generation'}.issubset(data['conquer']),data
 print('TAGGER',data)
 # Save old 27-role overrides, verify safe mappings and ambiguous roles remain.
 migration=page.evaluate('''()=>{
  state.cardInsights={'jinx, loose cannon':{role:'Late Game',roles:['Card Draw','Synergy'],
     roleOverrides:{add:['Card Draw','Synergy'],remove:['Direct Damage']},note:'Keep old information',energy:2}};
  save();const api=window.RiftArmouryRoles;const before=api.details('Jinx, Loose Cannon');
  const selected=['Card Draw','Hand Size Condition','Conquer Trigger'];
  const result=api.saveSelection('Jinx, Loose Cannon',selected,'My saved note');
  return {beforeSelected:before.selected,legacy:before.legacy,needsReview:before.needsReview,saved:result.saved,
   selected:result.selected,stored:state.cardInsights['jinx, loose cannon'],savedBytes:localStorage.getItem(DATA_KEY)};
 }''')
 assert migration['needsReview'] and migration['saved'],migration
 assert 'Card Draw' in migration['beforeSelected'],migration
 assert 'Conquer Trigger' in migration['selected'],migration
 assert migration['stored']['note']=='My saved note' and migration['stored']['role']=='Late Game',migration
 assert migration['stored']['roleOverrides']['add']==['Card Draw','Synergy'],migration
 assert len(migration['savedBytes'])>100,migration
 # Use existing deck functionality; no physical inventory changed by role edits.
 stock=page.evaluate('''()=>{const d=createDeck('v1352 Safe Deck');return {id:d.id,stock:JSON.stringify(state.stock),allocations:JSON.stringify(state.decks.map(x=>x.allocations))}}''')
 # New filter/search UI loads and editor supports checking roles.
 page.evaluate("() => {ui.tab='workshop';window.RiftArmoury134.workshop.mode='tags';render();}")
 assert page.get_by_text('Riftbound Strategic Roles').count()>=1
 assert page.locator('#rv1351-tag option').count()==57
 for field in ['#rv1351-category','#rv1351-status','#rv1352-domain','#rv1352-kind','#rv1352-cost']:
  assert page.locator(field).count()==1,field
 # Real editor interaction, not just the API: all 56 checkboxes appear in seven expandable categories.
 page.evaluate("() => showModal('rv133-note-editor',{name:'Jinx, Loose Cannon',origin:'inventory'})")
 assert page.locator('#modal-root [data-rv1333-role]').count()==56
 assert page.locator('#modal-root .rv1352-role-group').count()==7
 assert page.locator('#modal-root .rv1352-migration').count()==1
 page.locator('#modal-root .rv1352-role-group').nth(1).locator('summary').click()
 page.locator('#modal-root [data-rv1333-role="Unit Removal"]').check()
 page.locator('#modal-root [data-action="rv133-save-note"]').click()
 assert page.evaluate("window.RiftArmouryRoles.details('Jinx, Loose Cannon').selected.includes('Unit Removal')")
 assert page.evaluate("state.cardInsights['jinx, loose cannon'].role==='Late Game'")
 # Simulated browser quota rejection must not destroy stored role entry.
 fail=page.evaluate('''()=>{window.__denySave=true;let result=window.RiftArmouryRoles.saveSelection('Jinx, Loose Cannon',['Unit Removal'],'Attempt failure');window.__denySave=false;
  return {saved:result.saved,stored:state.cardInsights['jinx, loose cannon'].note,readback:JSON.parse(localStorage.getItem(DATA_KEY)).cardInsights['jinx, loose cannon'].note};}''')
 assert not fail['saved'] and fail['stored']=='My saved note' and fail['readback']=='My saved note',fail
 print('SAVE_FAILURE',fail)
 assert not errors,errors
 # Persisted browser data must restore in a fresh page, including old role records.
 saved=page.evaluate('''() => ({...window.__testStorage})''')
 page.close()
 page2,errors2=start(saved)
 check=page2.evaluate('''fixture=>{window.RiftArmouryRoles.ingest({cards:fixture});const note=state.cardInsights['jinx, loose cannon'];
  return {version:window.RiftArmouryRoles.version,selected:window.RiftArmouryRoles.details('Jinx, Loose Cannon').selected,
    legacyNote:note.note,legacyRole:note.role,originalOldOverrides:note.roleOverrides,hasNew:!!note.riftboundRolesV1352,
    decks:state.decks.map(d=>d.name)};}''',fixture)
 assert check['version']=='1.35.2' and 'Conquer Trigger' in check['selected'] and 'Hand Size Condition' in check['selected'],check
 assert check['legacyRole']=='Late Game' and check['hasNew'] and 'v1352 Safe Deck' in check['decks'],check
 assert not errors2,errors2
 # Reset to suggestions must survive another save and discard manual add.
 reset=page2.evaluate('''()=>{const r=window.RiftArmouryRoles.reset('Jinx, Loose Cannon');return {saved:r.saved,selected:r.selected,legacy:state.cardInsights['jinx, loose cannon'].role};}''')
 assert reset['saved'] and 'Conquer Trigger' not in reset['selected'] and reset['legacy']=='Late Game',reset
 print('RELOAD_AND_RESET',check,reset)
 page2.evaluate("() => {ui.tab='workshop';window.RiftArmoury134.workshop.mode='tags';render();}")
 page2.screenshot(path=str(ROOT/'tests'/'v1352-strategic-roles-mobile.png'),full_page=True)
 assert not errors2,errors2
 browser.close()
print('PASS v1.35.2: 56 roles, 7 groups, legacy migration, override save/reload, quota failure rollback, mobile explorer')
