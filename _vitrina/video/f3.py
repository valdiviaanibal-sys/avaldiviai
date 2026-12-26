from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.connect_over_cdp('http://127.0.0.1:9333'); c=b.contexts[0]; pg=c.pages[0]
    if 'settings' in pg.url: 
        pg.evaluate("document.getElementById('btn-open-pos').click()"); import time; time.sleep(4)
    pg=[x for x in c.pages if 'pos/ui' in x.url][0]; pg.evaluate("async()=>{await window.pos['demo:open']({})}"); pg.reload(); pg.wait_for_timeout(1800)
    s=c.new_cdp_session(pg); W,H=1180,820; s.send('Emulation.setDeviceMetricsOverride',{'width':W,'height':H,'deviceScaleFactor':2,'mobile':False}); pg.wait_for_timeout(800)
    E=[]
    def foto(t=500):
        pg.wait_for_timeout(t); pg.evaluate("()=>{const c=document.querySelector('.clock');if(c)c.textContent='11:40'; document.querySelectorAll('.toast').forEach(e=>e.remove())}"); n=f'film/pos{len(E):02d}.jpg'; pg.screenshot(path=n,type='jpeg',quality=93); E.append({'img':n,'tap':None})
    def toca(l,t=500):
        q=l.bounding_box(); E[-1]['tap']=[(q['x']+q['width']/2)/W,(q['y']+q['height']/2)/H]; l.click(); foto(t)
    foto()
    for n in ['Bebida cola 1,5 L','Yogur batido','Papas fritas 180','Fideos spaghetti']: toca(pg.get_by_text(n).first)
    toca(pg.get_by_text('COBRAR').first,900); toca(pg.locator('.overlay button',has_text='$10.000').first,500); toca(pg.locator('.overlay button',has_text='Efectivo').first,1200)
    print(pg.locator('.overlay').first.inner_text()[:300] if pg.locator('.overlay').count() else pg.inner_text('body')[:200]); pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    if pg.locator('.overlay').count(): pg.locator('.overlay button').last.click(); pg.wait_for_timeout(500)
    toca(pg.locator('.tab[data-view=panel]'),1800); toca(pg.locator('.tab[data-view=compras]'),1500); json.dump(E,open('film/pos.json','w')); print(len(E))
