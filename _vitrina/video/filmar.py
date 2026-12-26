import sys,subprocess,json,os
from playwright.sync_api import sync_playwright
from guion import film
modo,ks=sys.argv[1],sys.argv[2:]
srv=subprocess.Popen(['python3','-m','http.server',str(8200+os.getpid()%700)],cwd='/home/claude',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); port=8200+os.getpid()%700
import time; time.sleep(1)
with sync_playwright() as p:
    b=p.chromium.launch()
    for k in ks:
        pg=b.new_page(viewport={'width':1080,'height':1920}); pg.on('pageerror',lambda e:print('ERR',e)); pg.goto(f'http://127.0.0.1:{port}/vit/film.html'); m=pg.evaluate("F=>armar(F)",film(k)); json.dump(m,open(f'toma/m_{k}.json','w')); n=int(m['dur']*30); print(k,round(m['dur'],1),'s',flush=True)
        if modo=='prueba':
            ts=[.3,1.5]+[x-.1 for x in m['taps']]+[x-.15 for x in m['cortes']]+[m['dur']-.3]
            ts+= [m['dur']*q/16 for q in range(3,15)]
            for j,x in enumerate(sorted(ts)): pg.evaluate("x=>ver(x)",x); pg.screenshot(path=f'toma/t_{k}_{j:02d}.jpg',type='jpeg',quality=80)
        else:
            f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-c:v','libx264','-crf','22','-preset','medium','-tune','animation','-color_range','tv','-movflags','+faststart',f'toma/v_{k}.tmp.mp4'],stdin=subprocess.PIPE)
            for j in range(n): pg.evaluate("x=>ver(x)",j/30+.001); f.stdin.write(pg.screenshot(type='jpeg',quality=92))
            f.stdin.close()
            if f.wait()==0: os.replace(f'toma/v_{k}.tmp.mp4',f'toma/v_{k}.mp4'); print('ok',k,flush=True)
        pg.close()
    b.close()
srv.terminate()
