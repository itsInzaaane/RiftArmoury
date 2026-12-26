"""Main Deck star test. Isolated Chromium with persistable localStorage fixture."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
raw=(root/'index.html').read_text()
html=re.sub(r'<script[^>]*>.*?</script>','',raw,flags=re.S)
html=re.sub(r'<link[^>]*rel="stylesheet"[^>]*>','',html)
scripts=re.findall(r'<script src="([^"?]+)',raw)
styles=re.findall(r'<link rel="stylesheet" href="([^"?]+)',raw)

def boot(browser,width,mobile,saved=None):
    page=browser.new_page(viewport={'width':width,'height':844},is_mobile=mobile,has_touch=mobile)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('about:blank')
    page.set_content(html,wait_until='domcontentloaded')
    page.evaluate('''data=>{
       window.__storageMap=new Map(data||[]);
       Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>window.__storageMap.has(k)?window.__storageMap.get(k):null,setItem:(k,v)=>window.__storageMap.set(k,String(v)),removeItem:k=>window.__storageMap.delete(k),key:i=>[...window.__storageMap.keys()][i]||null,get length(){return window.__storageMap.size}}});
       Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});
       Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
       window.fetch=async()=>{throw Error('offline fixture')};
     }''',saved or [])
    for f in styles:page.add_style_tag(content=(root/f).read_text())
    for f in scripts:page.add_script_tag(content=(root/f).read_text())
    assert not errors,errors
    return page,errors

with sync_playwright() as p:
 browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,mobile in [(390,True),(1280,False)]:
    page,errors=boot(browser,width,mobile)
    baseline=page.evaluate('''()=>{
      createDeck('Alpha');createDeck('Beta');createDeck('Gamma');
      ui.tab='decks';ui.deckId=null;render();
      return {state:JSON.stringify(state),ids:state.decks.map(d=>d.id)};
    }''')
    assert page.locator('.rvdr-deck h3').all_text_contents()==['Alpha','Beta','Gamma']
    # Choose second deck as Main: top immediately, only one selected star.
    page.locator('[data-rv-primary-deck]').nth(1).click()
    assert page.locator('.rvdr-deck h3').all_text_contents()==['Beta','Alpha','Gamma']
    assert page.locator('.rvdr-primary-star[aria-pressed="true"]').count()==1
    assert page.locator('.rvdr-primary-star[aria-pressed="true"]').first.text_content()=='★'
    assert page.evaluate("localStorage.getItem('riftarmoury-primary-deck-v1354')")==baseline['ids'][1]
    assert page.locator('[data-rv-move-deck]').first.is_disabled(), 'Pinned deck cannot move down via arrows'
    assert page.evaluate('JSON.stringify(state)')==baseline['state']
    # Star different card: first pin removed, new main at top.
    page.locator('[data-rv-primary-deck]').last.click()
    assert page.locator('.rvdr-deck h3').all_text_contents()==['Gamma','Beta','Alpha']
    assert page.locator('.rvdr-primary-star[aria-pressed="true"]').count()==1
    assert page.evaluate("localStorage.getItem('riftarmoury-primary-deck-v1354')")==baseline['ids'][2]
    assert page.evaluate('JSON.stringify(state)')==baseline['state']
    # The Star can be used while filtering even if reordering arrows are disabled.
    page.locator('#rvdr-deck-search').fill('Alpha')
    page.locator('.rvdr-deck-shell:visible [data-rv-primary-deck]').click()
    assert page.locator('.rvdr-deck h3').all_text_contents()==['Alpha','Gamma','Beta']
    assert page.evaluate("localStorage.getItem('riftarmoury-primary-deck-v1354')")==baseline['ids'][0]
    # Unstar: keep its current position, leave all deck data untouched.
    page.locator('.rvdr-deck-shell:visible [data-rv-primary-deck]').click()
    assert page.evaluate("localStorage.getItem('riftarmoury-primary-deck-v1354')")==''
    assert page.locator('.rvdr-deck h3').all_text_contents()==['Alpha','Gamma','Beta']
    assert page.evaluate('JSON.stringify(state)')==baseline['state']
    # New star survives app reinitialisation (simulated refresh in isolated fixture).
    page.locator('.rvdr-deck-shell:visible [data-rv-primary-deck]').click()
    stored=page.evaluate('Array.from(window.__storageMap.entries())')
    page.close()
    next_page,next_errors=boot(browser,width,mobile,stored)
    next_page.evaluate("ui.tab='decks';ui.deckId=null;render()")
    assert next_page.locator('.rvdr-deck h3').all_text_contents()==['Alpha','Gamma','Beta']
    assert next_page.locator('.rvdr-primary-star[aria-pressed="true"]').count()==1
    assert next_page.evaluate('window.rvUi1354.primaryDeckId()')==baseline['ids'][0]
    assert len(next_errors)==0,next_errors
    # A storage-write failure should not pretend the primary selection was saved.
    next_page.evaluate('''()=>{
      const original=localStorage.setItem;
      localStorage.setItem=(key,value)=>{
        if(key==='riftarmoury-primary-deck-v1354')throw Error('QuotaExceededError');
        return original(key,value);
      };
    }''')
    next_page.locator('[data-rv-primary-deck]').last.click()
    assert next_page.evaluate('window.rvUi1354.primaryDeckId()')==baseline['ids'][0]
    assert next_page.evaluate('JSON.stringify(state)')==baseline['state']
    assert next_page.locator('.rvdr-primary-star[aria-pressed="true"]').count()==1
    assert not next_errors,next_errors
    print('PASS primary star',width,'single selection, reorder, filter, simulated reload, failed-save rollback, stock unchanged')
    next_page.close()
 browser.close()
