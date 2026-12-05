"""v1.34.2 offline Chromium persistence/quota tests.
Browser origin navigation is unavailable in this test environment; these tests
use a realistic in-page localStorage shim with quota and reconstruct the page
from the persisted bytes to test reload behavior.
"""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
HTML=re.sub(r'<link[^>]*>','',re.sub(r'<script[^>]*>.*?</script>','',(ROOT/'index.html').read_text(),flags=re.S))
SCRIPTS=['cache-store-v1342.js','app.js','features-v121.js','features-v132.js','costs-v1331.js','riftbound-tags-v1351.js','roles-v1352.js','features-v133.js','features-v134.js']
STYLES=['styles.css','features-v121.css','features-v132.css','features-v133.css','features-v134.css']

QUOTA_IMPL='''(init) => {
  const values=init||{};
  window.__testStorage=values;
  window.__maxStorage=5*1024*1024;
  window.__forceDataFailure=false;
  Object.defineProperty(window,'localStorage',{configurable:true,value:{
    getItem(k){return Object.prototype.hasOwnProperty.call(values,k)?values[k]:null;},
    removeItem(k){delete values[k];},
    key(n){return Object.keys(values)[n]||null;},
    get length(){return Object.keys(values).length;},
    setItem(k,v){
      if(window.__forceDataFailure&&k==='riftvault-local-v1')throw new DOMException('Forced quota failure','QuotaExceededError');
      const proposed={...values,[k]:String(v)};
      const size=Object.entries(proposed).reduce((sum,[key,val])=>sum+key.length+val.length,0);
      if(size>window.__maxStorage)throw new DOMException('5 MiB storage full','QuotaExceededError');
      values[k]=String(v);
    }
  }});
  // In this sandbox IndexedDB cannot work without a real web origin. The
  // app must still preserve user state by evicting ONLY reloadable caches.
  Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
  window.fetch=async()=>{throw Error('Simulated offline catalogue')};
}'''

def open_app(browser, initial=None):
    page=browser.new_page(viewport={'width':410,'height':850})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(HTML)
    page.evaluate(QUOTA_IMPL,initial or {})
    for s in STYLES:page.add_style_tag(content=(ROOT/s).read_text())
    for s in SCRIPTS:page.add_script_tag(content=(ROOT/s).read_text())
    assert not errors,errors
    return page,errors

with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
  # Legacy oversized, replaceable card-data cache consumes almost all quota.
  legacy={'riftvault-rifthunt-catalogue-v113':'["'+'z'*5_242_500+'"]'}
  page,errors=open_app(browser,legacy)
  page.evaluate('''() => {
   state.printings['test-x']={id:'test-x',code:'TST-001',name:'Save Test Card',type:'Unit',rarity:'Common',imageUrl:'https://example.org/example.png'};
   state.stock['test-x~~Normal']=2;
   window.__savedInitial=save();
  }''')
  assert page.evaluate('window.__savedInitial')
  page.once('dialog',lambda d:d.accept('Durable Test Deck'))
  page.evaluate("() => {ui.tab='decks';ui.deckId=null;render();}")
  page.locator('[data-action="new-empty-deck"]').first.click()
  page.evaluate('''() => {const d=state.decks.find(x=>x.name==='Durable Test Deck');addRequirement(d,'MainDeck','Save Test Card',2);}''')
  assert page.evaluate('lastSaveOk')
  assert page.evaluate("!localStorage.getItem('riftvault-rifthunt-catalogue-v113')"),'Only replaceable metadata should have been evicted'
  assert page.evaluate('state.stock["test-x~~Normal"]')==2
  before=page.evaluate('window.__testStorage')
  page.close()
  page,errors=open_app(browser,before)
  assert page.evaluate("state.decks.some(x=>x.name==='Durable Test Deck')")
  assert page.evaluate("state.decks.find(x=>x.name==='Durable Test Deck').entries.some(x=>x.name==='Save Test Card'&&x.required===2)")
  assert page.evaluate('state.stock["test-x~~Normal"]')==2
  print('PASS quota: re-downloadable cache evicted; deck/card/physical stock survived simulated reload')
  page.evaluate('''() => {
   catalog.push(createMeta(state.printings['test-x']));rebuildIndexes();ui.tab='overview';render();
  }''')
  page.locator('[data-action="rv134-art-manager"]').click()
  page.locator('[data-action="rv134-art-toggle"][data-id="test-x"]').click()
  for v in range(10,90,7):
    page.locator('#rv134-crop-x').evaluate('''(el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));}''',v)
  page.locator('[data-action="rv134-art-save"]').click()
  assert page.evaluate('lastSaveOk')
  assert page.locator('#storage-warning').is_hidden()
  expected_crop=page.evaluate('state.homeArtPrefs.crops["test-x"].mobile.x')
  before=page.evaluate('window.__testStorage')
  page.close()
  page,errors=open_app(browser,before)
  assert page.evaluate('state.homeArtPrefs.ids.includes("test-x")')
  assert page.evaluate('state.homeArtPrefs.crops["test-x"].mobile.x')==expected_crop
  print('PASS artwork: card selection and last crop survived simulated reload')
  page.evaluate('''() => {catalog.push(createMeta(state.printings['test-x']));rebuildIndexes();ui.tab='overview';render();window.__forceDataFailure=true;}''')
  page.locator('[data-action="rv134-art-manager"]').click()
  for v in range(10,90,3):
    page.locator('#rv134-crop-x').evaluate('''(el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));}''',v)
  page.wait_for_timeout(750)
  assert page.locator('#storage-warning').is_visible()
  assert page.locator('#toast-container .toast').count()<=2
  page.locator('[data-action="rv134-art-save"]').click()
  assert page.evaluate("ui.tab==='artwork'"),'Never navigate away or say Saved on save failure'
  assert page.locator('#storage-warning').is_visible()
  assert page.locator('#storage-warning [data-action="backup"]').is_visible()
  print('PASS forced failure: slider does not flood toasts, warning visible, save blocked')
  page.evaluate('window.__forceDataFailure=false')
  page.locator('[data-action="storage-retry"]').click()
  assert page.evaluate('lastSaveOk')
  assert page.locator('#storage-warning').is_hidden()
  before=page.evaluate('window.__testStorage')
  page.close()
  page,errors=open_app(browser,before)
  assert page.evaluate('state.homeArtPrefs.crops["test-x"].mobile.x')==88
  assert page.evaluate('state.decks.some(d=>d.name==="Durable Test Deck")')
  assert not errors,errors
  print('PASS retry: save resumes and deck+art settings survive another reload')
  browser.close()
print('All v1.34.2 storage-quota Chromium fixture tests PASS')
