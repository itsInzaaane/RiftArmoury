"""Mobile interaction regression: deck refresh, artwork clipping, one-tap Strategic Role preview.
Runs actual application scripts in an isolated Chromium document with controlled browser storage.
Does not claim to test a real installed Android PWA or remote catalogue.
"""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
raw=(root/'index.html').read_text()
html=re.sub(r'<script[^>]*>.*?</script>','',raw,flags=re.S)
html=re.sub(r'<link[^>]*rel="stylesheet"[^>]*>','',html)
scripts=re.findall(r'<script src="([^"?]+)',raw)
styles=re.findall(r'<link rel="stylesheet" href="([^"?]+)',raw)
with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
  page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('about:blank')
  page.set_content(html,wait_until='domcontentloaded',timeout=15000)
  page.evaluate('''()=>{
    const db=new Map();
    Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,String(v)),removeItem:k=>db.delete(k),key:i=>[...db.keys()][i]||null,get length(){return db.size}}});
    Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});
    Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
    window.fetch=async()=>{throw Error('offline fixture')};
  }''')
  for css in styles: page.add_style_tag(content=(root/css).read_text())
  for script in scripts: page.add_script_tag(content=(root/script).read_text())
  assert not errors,errors
  page.evaluate('''()=>{
    const card={id:'qa-preview-1353',code:'TST-007',name:'RiftArmoury Test Unit',type:'Unit',rarity:'Common',set:'TST',setName:'Test Set',imageUrl:'https://example.invalid/artwork.png'};
    state.printings[card.id]=card;
    catalog.push(createMeta(card));rebuildIndexes();
    save();ui.tab='workshop';window.RiftArmoury134.workshop.mode='tags';render();
  }''')
  art=page.locator('.rv1351-art[data-action="image-preview"][data-id="qa-preview-1353"]')
  assert art.count()==1, 'Strategic Roles card tile must be one-tap full art'
  before=page.evaluate('JSON.stringify(state.stock)+JSON.stringify(state.decks)')
  for _ in range(2):
    art=page.locator('.rv1351-art[data-action="image-preview"][data-id="qa-preview-1353"]')
    art.click()
    assert page.evaluate('ui.modal?.type')=='image-preview'
    page.locator('.art-preview-header [data-action="art-preview-close"]').click()
    assert page.evaluate('ui.modal') is None
  page.locator('[data-action="rv1351-evidence"][data-id="qa-preview-1353"]').click()
  assert page.evaluate('ui.modal?.type')=='card'
  view=page.locator('#modal-root [data-action="image-preview"][data-id="qa-preview-1353"]')
  assert view.count()==1, 'Evidence modal must provide immediate full-art button'
  view.click()
  assert page.evaluate('ui.modal?.type')=='image-preview'
  page.locator('.art-preview-header [data-action="art-preview-close"]').click()
  assert page.evaluate('ui.modal?.type')=='card', 'Closing full art should return to Role Evidence'
  view=page.locator('#modal-root [data-action="image-preview"][data-id="qa-preview-1353"]')
  view.click()
  assert page.evaluate('ui.modal?.type')=='image-preview'
  page.locator('.art-preview-header [data-action="art-preview-close"]').click()
  page.evaluate('closeModal()')
  assert page.evaluate('JSON.stringify(state.stock)+JSON.stringify(state.decks)')==before
  page.evaluate('''()=>{ui.tab='overview';render();}''')
  page.locator('[data-action="rv134-art-manager"]').click()
  # Pick the test artwork before measuring the crop frame.
  page.evaluate("()=>{window.RiftArmoury134.workshop.selectedArtId='qa-preview-1353';render();}")
  # The dimming must be clipped by the image container, not the viewport.
  assert page.locator('.rv134-original-image').count()==1
  overflow=page.locator('.rv134-original-image').evaluate('e=>getComputedStyle(e).overflow')
  assert overflow=='hidden',overflow
  assert not errors,errors
  print('PASS v1.35.3: one-tap artwork preview, reopen after close, evidence return, crop clipping, stock unchanged')
  browser.close()
