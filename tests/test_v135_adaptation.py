"""v1.34 integration: TXT attribution, adaptation and crop, no physical allocation."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
src=re.sub(r'<link[^>]*>','',re.sub(r'<script[^>]*>.*?</script>','',(ROOT/'index.html').read_text(),flags=re.S))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':850})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(src)
    page.evaluate('''() => {let s={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>s[k]??null,setItem:(k,v)=>s[k]=String(v),removeItem:k=>delete s[k]},configurable:true});window.fetch=async()=>{throw Error('offline')};}''')
    for f in ['styles.css','features-v121.css','features-v132.css','features-v133.css','features-v134.css','features-v135.css']:page.add_style_tag(content=(ROOT/f).read_text())
    for f in ['cache-store-v1342.js','app.js','features-v121.js','features-v132.js','costs-v1331.js','riftbound-tags-v1351.js','roles-v1352.js','features-v133.js','features-v134.js','synergy-engine-v135.js','features-v135.js']:page.add_script_tag(content=(ROOT/f).read_text())
    page.evaluate('''() => {
        catalog=[{id:'l1',name:'Jinx, Loose Cannon',shortName:'Jinx, Loose Cannon',code:'TST-L01',type:'Legend',domains:['Fury','Chaos'],imageUrl:'https://example.com/card1.jpg'},
        {id:'c1',name:'Jinx, Demolitionist',code:'TST-C01',type:'Champion Unit',supertype:'Champion',domains:['Fury'],tags:['Jinx'],imageUrl:'https://example.com/card2.jpg'},
        ...Array.from({length:40},(_,i)=>({id:'s'+i,name:'Card '+i,code:'TST-'+String(i).padStart(3,'0'),type:'Unit',domains:['Fury'],energy:i%5,power:i%2,imageUrl:'https://example.com/card'+i+'.jpg'})),
        ...Array.from({length:3},(_,i)=>({id:'b'+i,name:'Battlefield '+i,code:'TST-B'+i,type:'Battlefield',imageUrl:'https://example.com/b'+i+'.jpg'})),
        {id:'r0',name:'Fury Rune',code:'TST-R0',type:'Rune',domains:['Fury'],imageUrl:'https://example.com/rune.jpg'}];
        rebuildIndexes();
        window.RiftArmouryRoles.ingest([{cardCode:'TST-000',fullName:'Card 0',abilityEffective:'Draw 1.'}]);
        ui.tab='workshop';window.RiftArmoury134.workshop.mode='build';render();
    }''')
    assert 'Card Draw' in page.evaluate("window.RiftArmouryRoles.details('Card 0').selected")
    page.locator('#rv134-require-card').fill('Card 0')
    page.locator('#rv134-require-qty').fill('3')
    page.locator('[data-action="rv134-add-required"]').click()
    page.locator('#rv134-exclude-card').fill('Card 2')
    page.locator('[data-action="rv134-add-exclusion"]').click()
    page.locator('[data-action="rv134-generate"]').click()
    assert page.evaluate("window.RiftArmoury134.workshop.draft.entries.find(e=>e.name==='Card 0')?.required")==3
    assert not page.evaluate("window.RiftArmoury134.workshop.draft.entries.some(e=>e.name==='Card 2')")
    page.locator('[data-action="rv134-why"]').first.click()
    assert page.locator('#modal-root').get_by_text('Why this card?',exact=True).count()>=1
    page.locator('[data-action="rv134-close-why"]').click()
    draft=page.evaluate('''() => ['Legend','Champion','MainDeck','Battlefields','Runes','Sideboard'].map(s=>s+String.fromCharCode(10)+window.RiftArmoury134.workshop.draft.entries.filter(e=>e.section===s).map(e=>e.required+' '+e.name).join(String.fromCharCode(10))).join(String.fromCharCode(10,10))''')
    page.evaluate('''() => {window.RiftArmoury134.workshop.mode='adapt';render();}''')
    page.locator('#rv134-creator').fill('Community Deck Builder')
    page.locator('#rv134-url').fill('https://riftatlas.com/decks/sample')
    page.locator('#rv134-ref').fill(draft)
    page.locator('[data-action="rv134-parse-reference"]').click()
    assert page.evaluate('window.RiftArmoury134.workshop.loadedRef.creator')=='Community Deck Builder'
    before=page.evaluate('JSON.stringify(state.stock)')
    page.locator('[data-action="rv134-adapt"]').click()
    page.locator('[data-action="rv134-save-adapted"]').click()
    assert page.evaluate('JSON.stringify(state.stock)')==before
    assert page.evaluate("state.decks.at(-1).riftArmoury134.reference.url")=='https://riftatlas.com/decks/sample'
    assert page.evaluate("Object.keys(state.decks.at(-1).allocations).length")==0
    page.evaluate("() => {ui.tab='overview';render()}")
    page.locator('[data-action="rv134-art-manager"]').click()
    page.locator('[data-action="rv134-art-toggle"]').first.click()
    assert page.locator('#rv134-crop-frame').count()==1
    page.screenshot(path=str(ROOT/'tests'/'v135-crop-mobile.png'),full_page=True)
    page.locator('#rv134-crop-x').fill('75')
    assert page.evaluate('''() => {const a=window.RiftArmoury134;return a.prefs().crops[a.workshop.selectedArtId].mobile.x}''')==75
    page.locator('[data-action="rv134-art-save"]').click()
    assert page.evaluate('window.RiftArmoury134.prefs().ids.length')==1
    assert page.evaluate('DATA_KEY')=='riftvault-local-v1'
    assert not errors,errors
    browser.close()
print('PASS v1.35: required/excluded cards, short-form roles, card explanation, online attribution, saved deck independence, crop persistence')
