"""RiftArmoury v1.35.4 usability staged browser smoke and regression tests.
Runs app scripts in isolated Chromium with controlled localStorage; not an Android/PWA live test.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
raw=(root/'index.html').read_text()
html=re.sub(r'<script[^>]*>.*?</script>','',raw,flags=re.S)
html=re.sub(r'<link[^>]*rel="stylesheet"[^>]*>','',html)
scripts=re.findall(r'<script src="([^"?]+)',raw)
styles=re.findall(r'<link rel="stylesheet" href="([^"?]+)',raw)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,mobile in [(390,True),(1280,False)]:
  page=browser.new_page(viewport={'width':width,'height':844},is_mobile=mobile,has_touch=mobile)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('about:blank');page.set_content(html,wait_until='domcontentloaded')
  page.evaluate('''()=>{
   const cache=new Map();
   Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,String(v)),removeItem:k=>cache.delete(k),key:i=>[...cache.keys()][i]||null,get length(){return cache.size}}});
   Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});
   Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
   window.fetch=async()=>{throw Error('offline QA fixture')};
  }''')
  for f in styles:page.add_style_tag(content=(root/f).read_text())
  for f in scripts:page.add_script_tag(content=(root/f).read_text())
  assert not errors,errors
  # Use synthetic owned printings with known costs/domains/sets.
  page.evaluate('''()=>{
   const sample=[
    {id:'qa-unit',code:'OGN-001',name:'Test Fury Unit',set:'OGN',setName:'Origins',type:'Unit',domains:['Fury'],energy:2,power:1},
    {id:'qa-gear',code:'RAD-099',name:'Test Chaos Gear',set:'RAD',setName:'Radiance',type:'Gear',domains:['Chaos'],energy:3,power:2},
    {id:'qa-spell',code:'SFD-088',name:'Test Mind Spell',set:'SFD',setName:'Spiritforged',type:'Spell',domains:['Mind'],energy:5,power:3},
    {id:'qa-unknown',code:'RAD-100',name:'Test Unknown Unit',set:'RAD',setName:'Radiance',type:'Unit',domains:['Fury'],energy:null,power:null}];
   for(const raw of sample){const c=createMeta(raw);catalog.push(c);state.printings[c.id]=c;state.stock[keyFor(c.id,'Normal')]=2;}
   rebuildIndexes();save();ui.tab='inventory';ui.inventorySet=null;ui.inventoryBrowseOwned=true;render();
  }''')
  assert page.locator('.rv-deep-inventory .inventory-row').count()==4
  page.locator('.rv-deep-filters summary').click()
  page.locator('#rv-inv-type').select_option('Unit')
  assert page.locator('.rv-deep-inventory .inventory-row').count()==2
  page.locator('#rv-inv-energy-max').select_option('2')
  assert page.locator('.rv-deep-inventory .inventory-row').count()==1, 'Unknown costs cannot be treated as zero'
  page.locator('#rv-inv-domain').select_option('Fury')
  assert page.locator('.rv-deep-inventory .inventory-row').count()==1
  page.locator('[data-rv-inv-set="OGN"]').check()
  assert page.locator('.rv-deep-inventory .inventory-row').count()==1
  page.locator('[data-rv-inv-set="RAD"]').check()
  assert page.locator('.rv-deep-inventory .inventory-row').count()==1, 'Multiple sets AND type, domain, cost combine'
  page.locator('[data-rv-help="inventory-search"]').first.click()
  assert page.locator('.rv-help-dialog').count()==1
  page.locator('.rv-help-dialog [data-rv-help-close="button"]').first.click()
  assert page.locator('.rv-help-dialog').count()==0
  page.locator('[data-rv-inv-clear]').click()
  assert page.locator('.rv-deep-inventory .inventory-row').count()==4
  # Deck order, Main first, changes to view preferences only; stock and allocations unchanged.
  data=page.evaluate('''()=>{
    const a=createDeck('Alpha Test');addRequirement(a,'Legend','Jinx, Loose Cannon',1);addRequirement(a,'MainDeck','Test Fury Unit',3);
    const b=createDeck('Beta Test');addRequirement(b,'Legend','Viktor, Machine Herald',1);
    ui.tab='decks';ui.deckId=null;render();
    return {before:JSON.stringify(state),names:[...document.querySelectorAll('.rvdr-deck h3')].map(x=>x.textContent)};
  }''')
  assert data['names']==['Alpha Test','Beta Test'],data
  page.locator('[data-rv-move-deck][data-rv-dir="-1"]').last.click()
  assert page.locator('.rvdr-deck h3').first.inner_text()=='Beta Test', 'Deck order must change'
  assert page.evaluate('JSON.stringify(state)')==data['before'], 'Reordering must not change stored inventory/deck data'
  assert page.evaluate("JSON.parse(localStorage.getItem('riftarmoury-deck-order-v1354'))[0]")==page.evaluate('state.decks[1].id')
  page.locator('.rvdr-deck').last.click()
  assert page.locator('.section-bar').first.inner_text().lower().startswith('main deck'), 'Main Deck must be first card section'
  # Users reorder saved decks, NOT card sections within a deck.
  assert page.locator('.rv-section-order').count()==0
  assert page.evaluate('JSON.stringify(state)')==data['before']
  assert not errors,errors
  # No significant horizontal viewport overflow on mobile from the new controls.
  widthcheck=page.evaluate('({screen:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
  assert widthcheck['scroll']<=widthcheck['screen']+3,widthcheck
  print('PASS usability',width,'filter intersections, set multi-select, unknown costs, info popup, persisted visual order, deck data unchanged')
  page.close()
 browser.close()
