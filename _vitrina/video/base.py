import sys,time
from playwright.sync_api import sync_playwright
def abrir(p,w=390,h=844,mobile=True,scheme='light',scale=2):
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=scale,is_mobile=mobile,has_touch=mobile,locale='es-CL',timezone_id='America/Punta_Arenas',color_scheme=scheme,service_workers='block')
    c.route('**/*',lambda r: r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith(('data:','blob:')) else r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:print('ERR',str(e)[:200])); return b,c,pg
