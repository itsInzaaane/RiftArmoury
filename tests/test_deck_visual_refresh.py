"""Isolated mobile/desktop UI check for a presentation-only deck refresh."""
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
 browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
 for width, height, mobile in [(390,844,True),(1280,900,False)]:
  page=browser.new_page(viewport={'width':width,'height':height}, is_mobile=mobile, has_touch=mobile)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('about:blank')
  page.set_content(html,wait_until='domcontentloaded',timeout=15000)
  page.evaluate('''()=>{
    const cache=new Map();window.__deckQATestStorage=cache;
    Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,String(v)),removeItem:k=>cache.delete(k),key:i=>[...cache.keys()][i]||null,get length(){return cache.size}}});
    Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});
    window.fetch=async()=>{throw Error('offline test fixture');};
    Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
  }''')
  for css in styles:page.add_style_tag(content=(root/css).read_text())
  for js in scripts:page.add_script_tag(content=(root/js).read_text())
  assert not errors,errors
  data=page.evaluate('''()=>{
    const before=JSON.stringify(state.stock);
    const deck=createDeck('Jinx Tempo');
    addRequirement(deck,'Legend','Jinx, Loose Cannon',1);
    addRequirement(deck,'Champion','Jinx, Demolitionist',1);
    addRequirement(deck,'MainDeck','Get Excited!',3);
    addRequirement(deck,'Runes','Chaos Rune',12);
    addRequirement(deck,'Battlefields','The Arena',3);
    const other=createDeck('Viktor Control');
    addRequirement(other,'Legend','Viktor, Machine Herald',1);
    state.decks=state.decks;
    ui.tab='decks';ui.deckId=null;render();
    return {stockUntouched:before===JSON.stringify(state.stock),cardCount:document.querySelectorAll('.rvdr-deck').length,saved:loadState().decks.length,main:document.querySelector('#main').textContent.slice(0,100)};
  }''')
  assert data['cardCount']==2,data
  assert data['stockUntouched'] and data['saved']==2,data
  assert page.locator('.rvdr-deck').count()==2
  assert page.locator('.rv133-workshop-banner').count()==0
  assert page.locator('.rvdr-overview').count()==1
  page.locator('#toast-container').evaluate('(e)=>{e.style.display="none"}')
  page.screenshot(path=str(root/'tests'/f'decks-library-{width}.png'),full_page=True)
  page.locator('#rvdr-deck-search').fill('Viktor')
  assert page.locator('.rvdr-deck:visible').count()==1
  page.locator('#rvdr-deck-search').fill('')
  assert page.locator('.rvdr-deck:visible').count()==2
  page.locator('.rvdr-deck').first.click()
  assert page.locator('.rvdr-detail-hero').count()==1
  assert page.locator('[data-action="save-deck"]').count()>=1
  assert page.locator('[data-action="auto-assign"]').count()>=1
  assert page.locator('[data-action="back-to-decks"]').count()==1
  assert 'Runes' in page.locator('.rvdr-detail-hero').inner_text()
  page.screenshot(path=str(root/'tests'/f'decks-refresh-{width}.png'),full_page=True)
  page.locator('[data-action="back-to-decks"]').click()
  assert page.locator('.rvdr-deck').count()==2
  assert page.evaluate('JSON.stringify(state.stock)')==page.evaluate('JSON.stringify(loadState().stock)')
  assert not errors,errors
  print('PASS',width,data)
  page.close()
 browser.close()
