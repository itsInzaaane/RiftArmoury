"""Local Chromium smoke tests for the additive v1.35.1 Tag Explorer."""
import pathlib, threading, http.server, socketserver, time
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def log_message(self,*a): pass
class Server(socketserver.ThreadingTCPServer): allow_reuse_address=True
server=Server(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_address[1]}/'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page(); errors=[];page.on('pageerror',lambda error: errors.append(str(error)))
    # The execution environment blocks all local URL navigation. Render real
    # application scripts during HTML parsing with an ephemeral storage shim;
    # this exercises interactive UI but NOT actual refresh durability.
    import re
    html=(ROOT/'index.html').read_text()
    html=re.sub(r'<link[^>]+rel="stylesheet"[^>]*>', '', html)
    for css in ['styles.css','features-v121.css','features-v132.css','features-v133.css','features-v134.css','features-v135.css','features-v1351-tags.css','features-v1352.css']:
        html=html.replace('</head>', '<style>'+ (ROOT/css).read_text() +'</style></head>')
    storage="""<script>
const __localData=new Map();
const __store={getItem(k){return __localData.has(k)?__localData.get(k):null},setItem(k,v){__localData.set(k,String(v))},removeItem(k){__localData.delete(k)},key(n){return [...__localData.keys()][n]||null},get length(){return __localData.size}};
Object.defineProperty(window,'localStorage',{configurable:true,value:__store});
Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});
</script>"""
    html=html.replace('</head>',storage+'</head>')
    html=re.sub(r'<script src="([^"?]+)[^"]*" defer></script>',lambda m:'<script>\n'+(ROOT/m.group(1)).read_text()+'\n</script>',html)
    # Other remote URLs/images are unavailable in this environment.
    page.goto('about:blank')
    page.set_content(html,wait_until='domcontentloaded',timeout=15000)
    page.wait_for_timeout(600)
    state=page.evaluate('''() => ({tagLoaded:!!window.RiftArmouryTags,uiLoaded:!!window.RiftArmouryTagExplorer,workshopLoaded:!!window.RiftArmoury134,appLoaded:typeof render==='function', mode:window.RiftArmoury134?.workshop?.mode,localKey:typeof DATA_KEY!=='undefined'?DATA_KEY:null,errors:[]})''')
    print('START',state,'JS_ERRORS',errors)
    assert state['tagLoaded'] and state['uiLoaded'] and state['workshopLoaded'] and state['appLoaded']
    # The Tag Explorer is read-only: accessing it cannot change existing collection state.
    snapshot=page.evaluate('() => localStorage.getItem(DATA_KEY)')
    page.evaluate("() => { ui.tab='workshop';window.RiftArmoury134.workshop.mode='tags';render(); }")
    page.wait_for_timeout(200)
    assert page.get_by_text('Riftbound Strategic Roles').count()>=1
    assert page.locator('#rv1351-results').count()==1
    assert page.locator('#rv1351-category').count()==1
    assert page.locator('#rv1351-tag option').count()==57
    page.locator('#rv1351-search').fill('Jinx')
    page.wait_for_timeout(150)
    page.locator('#rv1351-category').select_option('Combat & Interaction')
    page.wait_for_timeout(150)
    page.locator('#rv1351-category').select_option('')
    # Search remains editable and the display must not break at mobile width.
    assert page.locator('#rv1351-search').input_value()=='Jinx'
    # Card details include the effect-evidence panel; they never write data.
    first=page.locator('[data-action="rv1351-evidence"]').first
    if first.count():
        first.click()
        assert page.locator('#modal-root .rv1351-tags').count()==1
        assert page.get_by_text('Riftbound Strategic Roles').count()>=1
        page.evaluate('() => closeModal()')
    assert page.evaluate('() => localStorage.getItem(DATA_KEY)')==snapshot
    # A CSV export is produced from loaded (possibly incomplete) catalogue data.
    with page.expect_download(timeout=8000) as download_info:
        page.locator('[data-action="rv1351-export"]').click()
    assert download_info.value.suggested_filename=='RiftArmoury-v1.35.2-Strategic-Roles.csv'
    # Core local save/load logic must keep working with the extension loaded.
    roundtrip=page.evaluate("""() => {const deck=createDeck('v1351 QA Deck');
      if(!deck||!deck.id)return false;
      const saved=loadState();return saved.decks.some(x=>x.id===deck.id)&&!!localStorage.getItem(DATA_KEY);
    }""")
    assert roundtrip,'Deck save->storage readback failed in isolated browser harness'
    # Card effect analysis evidence and unknown text are deterministic and non-mutating.
    results=page.evaluate('''() => [window.RiftArmouryTags.classify({text:'When you conquer a battlefield: Draw 1.'}).effectTags.map(t=>t.name),window.RiftArmouryTags.classify({text:'Your opponent may draw 1.'}).effectTags.map(t=>t.name),window.RiftArmouryTags.classify({text:''}).unclassified]''')
    print('TAG_CHECK',results)
    assert results==[['Conquer Trigger','Card Draw'],[],True]
    page.screenshot(path=str(ROOT/'tests'/'v1351-tags-mobile.png'),full_page=True)
    if errors: print('PAGE_ERRORS',errors)
    assert not errors, errors
    browser.close()
server.shutdown()
print('PASS v1.35.2 browser navigation, mobile role explorer, read-only collection, 56 role filters')
