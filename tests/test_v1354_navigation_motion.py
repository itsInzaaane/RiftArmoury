"""v1.35.4 offline browser navigation/motion regressions with real History API."""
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
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,mobile in [(390,True),(1280,False)]:
  page=browser.new_page(viewport={'width':width,'height':844},is_mobile=mobile,has_touch=mobile)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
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
  assert page.locator('#rv-main-page-help').count()==1
  assert page.locator('#rv-main-page-help').get_attribute('data-rv-help')=='page-overview'
  page.locator('#rv-main-page-help').click()
  assert page.locator('.rv-help-dialog').count()==1
  assert page.evaluate('history.state.route.help')=='page-overview'
  page.evaluate('history.back()')
  page.wait_for_function("window.rvUi1354Help.currentId()===''",timeout=3000)
  assert page.locator('.rv-help-dialog').count()==0
  # Open menu (modal via renderModal), then hardware Back closes only the modal.
  page.evaluate("showModal('menu')")
  assert page.evaluate("history.state.route.modal.type")=='menu'
  page.evaluate('history.back()')
  page.wait_for_function('ui.modal===null',timeout=3000)
  assert page.evaluate('ui.tab')=='overview'
  # Tabs and decks are native app History entries.
  page.evaluate("setTab('decks')")
  page.wait_for_function("ui.tab==='decks'",timeout=3000)
  assert page.locator('#rv-main-page-help').get_attribute('data-rv-help')=='page-decks'
  page.evaluate('history.back()')
  page.wait_for_function("ui.tab==='overview'",timeout=3000)
  page.evaluate('history.forward()')
  page.wait_for_function("ui.tab==='decks'",timeout=3000)
  # Deck detail Back restores My Decks; then an info dialog remains independent.
  page.evaluate("()=>{let d=createDeck('QA Saved Deck');addRequirement(d,'MainDeck','QA Card',3);ui.deckId=null;render();}")
  page.locator('.rvdr-deck').first.click()
  assert page.evaluate('!!ui.deckId')
  assert page.locator('.section-bar').first.inner_text().lower().startswith('main deck')
  page.evaluate('history.back()')
  page.wait_for_function('ui.deckId===null',timeout=3000)
  assert page.locator('.rvdr-deck').count()==1
  # The same help icon works after returning from a child page.
  page.locator('#rv-main-page-help').click()
  assert page.locator('.rv-help-dialog').count()==1
  page.locator('.rv-help-x').click()
  page.wait_for_function('window.rvUi1354Help.currentId()===""',timeout=3000)
  # Every app page is documented, with a visible info button.
  for tab in ['overview','search','inventory','scan','decks','settings','wishlist','locations','sets','history','rules','counter','workshop','artwork']:
   page.evaluate('(t)=>setTab(t)',tab)
   assert page.locator('#rv-main-page-help').count()==1,(tab,'missing info button')
   actual=page.evaluate('ui.tab')
   assert page.locator('#rv-main-page-help').get_attribute('data-rv-help')=='page-'+actual,(tab,actual,'wrong page topic')
   if actual=='counter':
    assert page.locator('.rv-counter-header [data-rv-help]').count()>=1
    assert page.locator('.rv-counter-header [data-rv-help]').first.is_visible()
   else:
    assert page.locator('#rv-main-page-help').is_visible()
  page.evaluate("setTab('settings')")
  page.locator('#rv-motion-setting').select_option('off')
  assert page.evaluate("document.documentElement.dataset.motion")=='off'
  page.locator('#rv-motion-setting').select_option('subtle')
  assert page.evaluate("document.documentElement.dataset.motion")=='subtle'
  # Distinctly styled modal has a contextual info action, not only global page help.
  page.evaluate("showModal('card',{name:'Jinx, Loose Cannon'})")
  assert page.locator('.rv-modal-info [data-rv-help]').count()==1
  assert page.locator('.rv-modal-info [data-rv-help]').get_attribute('data-rv-help')=='modal-card'
  page.locator('.rv-modal-info [data-rv-help]').click()
  assert page.locator('.rv-help-dialog').count()==1
  page.evaluate('history.back()')
  page.wait_for_function("window.rvUi1354Help.currentId()===''",timeout=3000)
  assert page.evaluate("ui.modal?.type")=='card'
  # Reduced motion should apply even if the app is configured to animate.
  page.emulate_media(reduced_motion='reduce')
  page.evaluate('render()')
  assert page.evaluate('document.documentElement.dataset.motion')=='subtle' # CSS media takes precedence
  assert page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
  assert not errors,errors
  viewport=page.evaluate('({w:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth})')
  assert viewport['sw']<=viewport['w']+3,viewport
  print('PASS v1.35.4 navigation + motion',width,'help, modal, browser Back/Forward, decks, all pages, settings, reduced motion')
  page.close()
 browser.close()
