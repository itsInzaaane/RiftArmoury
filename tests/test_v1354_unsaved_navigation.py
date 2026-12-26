from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
raw=(root/'index.html').read_text();html=re.sub(r'<script[^>]*>.*?</script>','',raw,flags=re.S);html=re.sub(r'<link[^>]*rel="stylesheet"[^>]*>','',html)
scripts=re.findall(r'<script src="([^"?]+)',raw)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('about:blank');page.set_content(html,wait_until='domcontentloaded')
 page.evaluate('''()=>{const m=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}});window.fetch=async()=>{throw Error('QA fixture offline')};}''')
 for f in scripts:page.add_script_tag(content=(root/f).read_text())
 page.evaluate("showModal('card',{name:'Jinx, Loose Cannon'})")
 page.evaluate("showModal('rv133-note-editor',{name:'Jinx, Loose Cannon',origin:'inventory',returnType:'card'})")
 assert page.locator('#rv133-note-text').count()==1
 page.locator('#rv133-note-text').fill('Unsaved change QA')
 assert page.evaluate('window.riftarmouryRoleHasUnsaved()')
 count=[0]
 def discard(d):
  count[0]+=1
  if count[0]==1:d.dismiss()
  else:d.accept()
 page.on('dialog',discard)
 page.evaluate('history.back()')
 page.wait_for_timeout(500)
 assert count[0]==1,('missing discard prompt',count)
 assert page.evaluate("ui.modal?.type")=='rv133-note-editor',('closed despite unsaved',page.evaluate('ui.modal'))
 assert page.evaluate('window.riftarmouryRoleHasUnsaved()')
 page.evaluate('history.back()')
 page.wait_for_function("ui.modal?.type==='card'",timeout=4000)
 assert count[0]==2,('missing second prompt',count)
 assert not errors,errors
 print('PASS v1.35.4 unsaved edit: Back cancellation preserves draft; accepted Back returns to card')
 browser.close()
