import re,sys,base64,os,shutil,json
sys.path.insert(0,'/home/claude/vl'); from logo import marca
R='/home/claude/repo/'; rd=lambda f:open(R+f,encoding='utf8').read()
def wr(f,s): open(R+f,'w',encoding='utf8').write(s)
# demostración
f='probar/agroscan/app/index.html'; s=rd(f)
G={'app: "AGROSCAN"':'\x01','r.app !== "AGROSCAN"':'\x02'}
for k,v in G.items(): assert k in s; s=s.replace(k,v)
s=s.replace('AGROSCAN','Veriload')
for k,v in G.items(): s=s.replace(v,k)
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 72" width="240" height="144"><rect width="120" height="72" rx="12" fill="#fff"/>{marca("#0d3b40","#0b7d6b",26,9,.68)}</svg>'; uri='data:image/svg+xml;base64,'+base64.b64encode(svg.encode()).decode()
s,n=re.subn(r'(<img class="lm logoapp" alt=")Logo(" src=")data:image/svg\+xml;base64,[^"]+',lambda m:m[1]+'Veriload'+m[2]+uri,s); assert n==2
s=s.replace('.sb-cab b{display:block;font-size:17px;letter-spacing:1.5px}','.sb-cab b{display:block;font-size:19px;letter-spacing:-.2px}').replace('.lg-marca b{display:block;font-size:20px;letter-spacing:2px}','.lg-marca b{display:block;font-size:25px;line-height:1.1;letter-spacing:-.4px}')
s=s.replace('agroscan_respaldo_','veriload_respaldo_'); wr(f,s)
for i in ('icon-192','icon-512','apple-touch-icon','maskable-512'): shutil.copy(R+f'veriload-prueba/icons/{i}.png',R+f'probar/agroscan/app/icons/{i}.png')
# página propia con puente
s=rd('apps/agroscan.html').replace('/apps/agroscan.html','/apps/veriload.html').replace('AGROSCAN','Veriload'); wr('apps/veriload.html',s)
wr('apps/agroscan.html','<!DOCTYPE html>\n<html lang="es-CL"><head><meta charset="utf-8"><title>Veriload</title><link rel="canonical" href="https://avaldiviai.cl/apps/veriload.html"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=veriload.html"></head><body><p>AGROSCAN ahora se llama <a href="veriload.html">Veriload</a>.</p><script>location.replace("veriload.html"+location.search+location.hash)</script></body></html>\n')
for f in ['index.html','sitemap.xml','probar/agroscan/index.html','probar/puerta.js','claves/index.html','anterior/index.html','_vitrina/dia.py','_vitrina/generar.py','_vitrina/escenas.py']+['apps/'+x for x in os.listdir(R+'apps') if x.endswith('.html') and x not in('agroscan.html','veriload.html')]:
    s=rd(f); s=s.replace('agroscan.html','veriload.html').replace('AGROSCAN','Veriload'); 
    if f=='claves/index.html': assert '/agroscan/i' in s; s=s.replace('/agroscan/i','/agroscan|veriload/i')
    wr(f,s)
