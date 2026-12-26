from r2 import *
import datetime
class Rec:
    def __init__(s,pg,app,limpia=None,w=390,h=844): s.pg=pg;s.app=app;s.E=[];s.l=limpia;s.w=w;s.h=h
    def foto(s,espera=600):
        s.pg.wait_for_timeout(espera)
        if s.l: s.pg.evaluate(s.l)
        n=f'toma/{s.app}{len(s.E):02d}.jpg'; s.pg.screenshot(path=n,type='jpeg',quality=93); s.E.append({'img':n,'tap':None}); return s
    def toca(s,loc,espera=700,foto=True,click=True):
        if isinstance(loc,str): loc=s.pg.locator(loc).first
        b=loc.bounding_box(); s.E[-1]['tap']=[(b['x']+b['width']/2)/s.w,(b['y']+b['height']/2)/s.h]
        if click: loc.click()
        if foto: s.foto(espera)
        return s
    def fin(s): json.dump(s.E,open(f'toma/{s.app}.json','w')); print(s.app,len(s.E))
