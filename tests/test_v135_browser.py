"""v1.35 Chromium UI, read-only synergy, cross-deck shortage and persistence tests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re
ROOT=Path(__file__).resolve().parents[1]
html=re.sub(r'<link[^>]*>','',re.sub(r'<script[^>]*>.*?</script>','',(ROOT/'index.html').read_text(),flags=re.S))
scripts=['cache-store-v1342.js','app.js','features-v121.js','features-v132.js','costs-v1331.js','riftbound-tags-v1351.js','roles-v1352.js','features-v133.js','features-v134.js','synergy-engine-v135.js','features-v135.js']
styles=['styles.css','features-v121.css','features-v132.css','features-v133.css','features-v134.css','features-v135.css']
fixture=[
 {'id':'leg','code':'TST-L01','name':'Tester, Legend','type':'Legend','domains':['Fury','Chaos']},
 {'id':'ch','code':'TST-C01','name':'Tester, Champion','type':'Champion Unit','supertype':'Champion','domains':['Fury']},
 {'id':'a','code':'TST-001','name':'Discard Agent','type':'Unit','domains':['Fury'],'energy':2,'power':1},
 {'id':'b','code':'TST-002','name':'Discard Payoff','type':'Unit','domains':['Chaos'],'energy':3,'power':1},
 {'id':'enemy','code':'TST-003','name':'Enemy Force','type':'Spell','domains':['Chaos'],'energy':1,'power':0},
 {'id':'control','code':'TST-004','name':'Control Defender','type':'Unit','domains':['Fury'],'energy':4,'power':2},
 {'id':'r','code':'TST-R01','name':'Fury Rune','type':'Rune','domains':['Fury']},
 {'id':'b1','code':'TST-B01','name':'Battlefield Alpha','type':'Battlefield'}]
for i in range(42):fixture.append({'id':f'u{i}','code':f'TST-X{i:03d}','name':f'Unit Fixture {i}','type':['Unit','Spell','Gear'][i%3],'domains':['Fury'],'energy':i%5,'power':1})
texts={'Tester, Legend':'Whenever you discard a card, deal 1 damage.',
       'Discard Agent':'Discard 1 card. Draw 1.',
       'Discard Payoff':'Whenever you discard a card, gain 1 Power.',
       'Enemy Force':'Make your opponent draw 1 card.',
       'Control Defender':'Defend a battlefield. Block an attack.'}

def start(browser,persist=None):
    page=browser.new_page(viewport={'width':390,'height':844});errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.set_content(html,wait_until='domcontentloaded')
    page.evaluate('''seed=>{
        const store={...seed};window.__store=store;
        Object.defineProperty(window,'localStorage',{configurable:true,value:{
            getItem:k=>Object.prototype.hasOwnProperty.call(store,k)?store[k]:null,
            setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]},
            key:i=>Object.keys(store)[i]||null,get length(){return Object.keys(store).length}
        }});
        window.fetch=async()=>{throw Error('offline fixture');}
        Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
    }''',persist or {})
    for style in styles:page.add_style_tag(content=(ROOT/style).read_text())
    for script in scripts:page.add_script_tag(content=(ROOT/script).read_text())
    assert not errors,errors
    return page,errors
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page,errors=start(browser)
    page.evaluate('''(args)=>{
      const [fixture,texts]=args;
      for(const x of fixture){const meta=createMeta({...x,imageUrl:'https://example.org/'+x.id+'.png',set:'TST',setName:'Test'});catalog.push(meta);state.printings[meta.id]=meta;}
      rebuildIndexes();catalogReady=true;
      window.RiftArmouryRoles.ingest({cards:fixture.filter(x=>texts[x.name]).map(x=>({public_code:x.code,display_name:x.name,abilityEffective:texts[x.name]}))});
      window.__a=createDeck('Deck Alpha',[
        {section:'Legend',name:'Tester, Legend',required:1},{section:'Champion',name:'Tester, Champion',required:1},
        {section:'MainDeck',name:'Discard Agent',required:3},{section:'MainDeck',name:'Discard Payoff',required:2},
        {section:'MainDeck',name:'Control Defender',required:2}]);
      window.__b=createDeck('Deck Beta',[
        {section:'Legend',name:'Tester, Legend',required:1},{section:'Champion',name:'Tester, Champion',required:1},
        {section:'MainDeck',name:'Discard Agent',required:3},{section:'MainDeck',name:'Enemy Force',required:2}]);
      state.stock[keyFor('a','Normal')]=4;
      save();ui.tab='workshop';window.RiftArmoury134.workshop.mode='synergy';render();
    }''',[fixture,texts])
    assert not errors,errors
    assert page.get_by_text('Synergy Explorer').count()>=1
    assert page.locator('.rv135-link').count()>0,'Expected direct or strategic relationships'
    page.screenshot(path=str(ROOT/'tests'/'v135-synergy-mobile.png'),full_page=True)
    relationships=page.locator('.rv135-link').all_inner_texts()
    assert any('Discard Agent' in x and 'Discard Payoff' in x for x in relationships),relationships
    assert not page.evaluate("window.RiftArmouryRoles.details('Enemy Force').selected.includes('Card Draw')"), 'Opponent draw detected as self draw'
    stock_before=page.evaluate('JSON.stringify(state.stock)')
    alloc_before=page.evaluate('JSON.stringify(state.decks.map(d=>d.allocations))')
    page.locator('#rv135-focus').select_option('')
    page.locator('#rv135-query').fill('Enemy Force')
    page.locator('[data-action="rv135-pair"]').click()
    assert 'Potential partners: Enemy Force' in page.locator('#rv135-pair-result').inner_text()
    page.locator('[data-action="rv134-mode"][data-mode="compare"]').click()
    page.locator('#rv135-deck-b').select_option(page.evaluate('state.decks[1].id'))
    assert page.get_by_text('Card quantity differences').count()>0
    assert 'Enemy Force' in page.locator('.rv135-diff').all_inner_texts()[-1] or page.locator('.rv135-diff').count()>1
    page.locator('[data-action="rv134-mode"][data-mode="missing"]').click()
    # Before counting the non-stock cards, each deck needs 3 Agent but only 4 are in Bulk.
    report=page.evaluate('''()=>({total:document.querySelector('.rv135-metrics').textContent,rows:[...document.querySelectorAll('.rv135-diff')].map(x=>x.textContent)})''')
    assert '4' in report['total'],report
    agent=[x for x in report['rows'] if 'Discard Agent' in x]
    assert len(agent)==2,agent
    assert ('2 ready' in agent[0] or '3 ready' in agent[0]),agent
    assert page.evaluate('JSON.stringify(state.stock)')==stock_before
    assert page.evaluate('JSON.stringify(state.decks.map(d=>d.allocations))')==alloc_before
    page.locator('[data-action="rv134-mode"][data-mode="notes"]').click()
    page.locator('#rv135-note').fill('More early pressure needed; preserve discard combo.')
    page.locator('[data-action="rv135-save-note"]').click()
    assert page.evaluate("state.decks[0].riftArmoury135Notes[0].text.includes('early pressure')")
    assert page.evaluate('JSON.stringify(state.stock)')==stock_before
    # Another automated recommendation must be allowed without stock transfer.
    page.locator('[data-action="rv134-mode"][data-mode="doctor"]').click()
    page.locator('[data-action="rv134-diagnose"]').click(timeout=30000)
    assert page.evaluate('window.RiftArmoury134.workshop.compare!==null')
    assert page.evaluate('JSON.stringify(state.stock)')==stock_before
    before=page.evaluate('window.__store')
    assert not errors,errors
    page.close()
    page,errors=start(browser,before)
    assert page.evaluate("state.decks.some(x=>x.name==='Deck Alpha')")
    assert page.evaluate("state.decks.find(x=>x.name==='Deck Alpha').riftArmoury135Notes[0].text.includes('early pressure')")
    assert page.evaluate('JSON.stringify(state.stock)')==stock_before
    assert not errors,errors
    print('PASS v1.35 browser: synergy links, actor distinction, pair search, deck comparison, shared Bulk missing cards, read-only analysis, note persistence after simulated reload, Doctor integration')
    browser.close()
