from playwright.sync_api import sync_playwright
import json
fixture=[{'id':'l1','code':'TST-L01','name':'Jinx, Loose Cannon','type':'Legend','domains':['Fury','Chaos'],'imageUrl':'https://example.com/l1.jpg'},
 {'id':'c1','code':'TST-C01','name':'Jinx, Demolitionist','type':'Champion Unit','supertype':'Champion','domains':['Fury'],'tags':['Jinx'],'energy':2,'power':1,'imageUrl':'https://example.com/c1.jpg'}]
for i in range(70):
 fixture.append({'id':f'u{i}','code':f'TST-{i:03d}','name':f'Test Unit {i}', 'type':['Unit','Spell','Gear'][i%3],'domains':(['Fury'] if i%2 else ['Chaos']),'energy':(i%7),'power':i%3,'imageUrl':f'https://example.com/{i}.jpg'})
for i in range(3):fixture.append({'id':f'b{i}','code':f'TST-B{i}','name':f'Battlefield {i}','type':'Battlefield','imageUrl':f'https://example.com/b{i}.jpg'})
for i,domain in enumerate(['Fury','Chaos']):fixture.append({'id':f'r{i}','code':f'TST-R{i}','name':f'{domain} Rune','type':'Rune','domains':[domain],'imageUrl':f'https://example.com/r{i}.jpg'})
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':430,'height':900});errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 from pathlib import Path
 import re
 root=Path(__file__).resolve().parents[1]
 content=(root/'index.html').read_text()
 content=re.sub(r'<script[^>]*>.*?</script>','',content,flags=re.S)
 content=re.sub(r'<link[^>]*>','',content)
 page.set_content(content,wait_until='domcontentloaded')
 page.evaluate("""() => {const data={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=String(v),removeItem:k=>delete data[k]},configurable:true});window.fetch=async()=>{throw Error('offline fixture')};}""")
 for f in ['styles.css','features-v121.css','features-v132.css','features-v133.css','features-v134.css','features-v135.css']:page.add_style_tag(content=(root/f).read_text())
 for f in ['cache-store-v1342.js','app.js','features-v121.js','features-v132.js','costs-v1331.js','riftbound-tags-v1351.js','roles-v1352.js','features-v133.js','features-v134.js','synergy-engine-v135.js','features-v135.js']:page.add_script_tag(content=(root/f).read_text())
 page.wait_for_timeout(500)
 print('initial errors',errors[:5]);assert not errors,errors
 page.evaluate('''fixture => {catalog=fixture;catalogReady=true;rebuildIndexes();window.RiftArmouryRoles.ingest({cards:fixture.map(c=>({public_code:c.code,display_name:c.name,abilityEffective:(c.type==='Unit'?'Draw 1. Deal 2 damage.':'Ready a Rune.')}))});render();}''',fixture)
 page.evaluate("() => {ui.tab='workshop';render()}")
 assert page.get_by_text('Intelligent Deck Workshop').count()>=1
 page.locator('[data-action="rv134-mode"][data-mode="build"]').first.click()
 print('legend choices',page.locator('#rv134-legend option').count())
 page.locator('[data-action="rv134-generate"]').click(timeout=15000)
 page.wait_for_timeout(500)
 print('has draft',page.evaluate('window.RiftArmoury134.workshop.draft!==null'))
 if page.evaluate('window.RiftArmoury134.workshop.draft!==null'):
  draft=page.evaluate('''()=>({sections:Object.fromEntries(['Legend','Champion','MainDeck','Runes','Battlefields'].map(s=>[s,window.RiftArmoury134.workshop.draft.entries.filter(e=>e.section===s).reduce((t,e)=>t+e.required,0)])), issues:window.RiftArmoury134.assess(window.RiftArmoury134.workshop.draft).issues})''')
  print('draft',draft)
  assert draft['sections']=={'Legend':1,'Champion':1,'MainDeck':39,'Runes':12,'Battlefields':3},draft
  before=page.evaluate('JSON.stringify(state.stock)')
  page.locator('[data-action="rv134-save"]').click()
  assert page.evaluate('JSON.stringify(state.stock)')==before
  assert page.evaluate('state.decks.length')>=1
  print('saved success')
  page.locator('[data-action="rv134-diagnose"]').click(timeout=15000)
  print('doctor suggestions',page.evaluate('window.RiftArmoury134.workshop.compare?.changes.length'))
 page.evaluate('''() => {ui.tab='overview';render()}''')
 print('manager count',page.locator('[data-action="rv134-art-manager"]').count())
 page.locator('[data-action="rv134-art-manager"]').click()
 print('artworks',page.locator('.rv134-art-choice').count())
 page.locator('[data-action="rv134-art-toggle"]').first.click()
 print('selected',page.evaluate('window.RiftArmoury134.prefs().ids.length'))
 assert page.evaluate('window.RiftArmoury134.prefs().ids.length')==1
 page.locator('[data-action="rv134-art-save"]').click()
 print('v1.35 generated deck checks passed');print('final errors',errors[:8]);assert not errors,errors
 browser.close()
