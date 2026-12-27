import json,sys
sys.path.insert(0,'/home/claude/avaldiviai/_vitrina')
from generar import APPS
A={a['id']:a for a in APPS}
# paso: [toma, segundos, zoom, foco x, foco y, texto nuevo o None, entra 'n' navegación / 'c' cambio]
P=dict(
rumbo=[[0,2.3,1,.5,.5,'Parte el día sabiendo a quién visitar','c'],[1,1.7,1.4,.5,.42,'Elige al cliente y mira lo que debe','n'],[2,1.1,1.45,.5,.62,'Agrega productos con un toque','n'],[3,.9,1.45,.5,.66,None,'c'],[4,1.4,1.45,.5,.72,None,'c'],[5,1.2,1.35,.5,.35,'Revisa que todo vaya en el camión','n'],[6,1.1,1.35,.5,.45,None,'c'],[8,1.3,1.4,.5,.2,'Cobra como te paguen','n'],[9,1.3,1.4,.5,.62,None,'c'],[10,2,1.45,.5,.2,'Venta guardada, con señal o sin ella','n'],[11,2.8,1.45,.5,.38,'Y la meta del día avanza sola','n']],
catalogo=[[0,2.4,1,.5,.5,'Tu cliente abre el catálogo con un enlace o un QR','c'],[1,1.2,1.4,.5,.68,'Elige y el total se suma solo','c'],[2,1.4,1.4,.5,.75,None,'c'],[3,.8,1.2,.5,.5,None,'c'],[4,1.5,1.3,.5,.7,None,'c'],[5,2.2,1.3,.5,.42,'Revisa su pedido antes de enviarlo','n'],[6,1.5,1.35,.5,.5,'Pone sus datos una sola vez','n'],[7,2.8,1.35,.5,.68,'Y te llega escrito por WhatsApp','c']],
pos=[[0,2.2,1,.5,.5,'Toca los productos o pasa el lector','c'],[1,.9,2,.2,.4,None,'c'],[2,.8,2,.2,.55,None,'c'],[3,.8,2,.25,.6,None,'c'],[4,1.6,1.9,.72,.3,'El total siempre a la vista','c'],[5,1.2,1.3,.5,.5,'Cobra y mira el vuelto al instante','n'],[6,1.3,1.3,.5,.5,None,'c'],[7,2,2,.5,.5,None,'n'],[8,2.4,1.5,.36,.45,'Revisa cómo van las ventas','n'],[9,2.7,1.55,.62,.7,'Y qué comprar antes de que falte','n']],
agroscan=[[0,2.3,1.15,.5,.55,'Escanea la etiqueta de cada caja','c'],[1,2.3,1.4,.5,.4,'Toma el peso exacto','n'],[2,2.1,1.45,.5,.44,'Suma los kilos contra la factura','n'],[3,2.4,1.4,.5,.4,'Si una caja se repite, te avisa','n'],[4,1.7,1.4,.5,.5,'Sigue hasta la última caja','n'],[5,2.8,1.4,.5,.36,'Y cuadra con la factura','n'],[6,2,1.4,.5,.22,'Exporta todo a Excel','n']],
carteleria=[[0,2.2,1,.5,.5,'Carteles de oferta listos en minutos','c'],[1,1,1.25,.5,.34,'Escribe el producto','n'],[2,.4,1.25,.5,.34,None,'c'],[3,.4,1.25,.5,.34,None,'c'],[4,.4,1.25,.5,.34,None,'c'],[5,.8,1.25,.5,.34,None,'c'],[6,.6,1.25,.5,.34,'Pon el precio','c'],[7,.5,1.25,.5,.34,None,'c'],[8,1.3,1.25,.5,.34,None,'c'],[9,.8,1.4,.5,.3,'Elige entre 20 campañas','c'],[10,1.5,1.15,.5,.42,None,'n'],[11,1.4,1.45,.5,.24,None,'n'],[12,1.2,1.15,.5,.42,None,'n'],[13,2.8,1.5,.5,.22,'Y queda listo para imprimir','n']],
redes=[[0,2.4,1.1,.5,.5,'Un cliente llama: internet lento','c'],[1,1.2,1.4,.5,.55,'La guía te dice qué preguntar','n'],[2,.8,1.4,.5,.55,None,'c'],[3,.8,1.4,.5,.58,None,'c'],[4,1.1,1.4,.5,.6,None,'c'],[5,3,1.35,.5,.45,'Marca en color lo que hay que revisar','n'],[6,2.8,1.4,.5,.55,'Explica el riesgo y cómo corregirlo','n'],[7,2.5,1.4,.5,.6,'Y arma el informe en PDF','n']])
P['etiquetas']=[[0,2,1.1,.5,.4,'Elige la receta de tu producto','c'],[1,2.4,1.3,.5,.45,'Anota cuánto lleva de cada cosa','n'],[2,2.8,1.4,.5,.55,'La app te dice qué sellos lleva','n'],[3,2.8,1.25,.5,.42,'Y arma la etiqueta completa','n'],[4,2,1.4,.5,.4,'Prueba con menos azúcar','n'],[5,2.4,1.4,.5,.55,'Un sello menos, al instante','n'],[6,2.8,1.25,.5,.42,'Lista para tu impresora térmica','n']]
INTRO=dict(rumbo='Venta en ruta',catalogo='Pedidos por WhatsApp',pos='Caja para locales',agroscan='Recepción de mercadería',carteleria='Carteles y ofertas',redes='Soporte de redes',etiquetas='Sellos y tabla nutricional')
R=dict(rumbo=[4,8,10,11],catalogo=[1,2,7],pos=[3,4,7],agroscan=[1,3,5],carteleria=[5,8,13],redes=[0,5],etiquetas=[2,3])
def seg(i,pasos,intro=True):
    a=A[i]; T=json.load(open(f'toma/{i}.json')); return dict(id=i,n=a['n'],q=INTRO[i],f=a['f'],t=a['t'],a=a['a'],ancha=i=='pos',intro=intro,pasos=[dict(img=T[s[0]]['img'],tap=T[s[0]]['tap'],d=s[1],z=s[2],x=s[3],y=s[4],c=s[5],e=s[6]) for s in pasos])
RT=dict(rumbo='Vende y cobra, aunque no haya señal',catalogo='Tus clientes arman el pedido solos',pos='Cobra rápido en tu local',agroscan='Recibe y cuadra con la factura',carteleria='Haz tus carteles de oferta',redes='Atiende redes sin perder datos',etiquetas='Etiqueta lo que produces')
def film(k):
    if k!='todas': return dict(k=k,segs=[seg(k,P[k])])
    o=[]
    for i in P:
        ps=[list(s) for s in P[i] if s[0] in R[i]]
        for n,s in enumerate(ps): s[1]=1.35 if n<len(ps)-1 else 1.7; s[5]=RT[i] if n==0 else None
        o.append(seg(i,ps,False))
    return dict(k=k,segs=o)
