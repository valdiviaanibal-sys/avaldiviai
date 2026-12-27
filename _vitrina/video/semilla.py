RECS=[('Galletas de avena y chocolate',[(273,200),(309,150),(461,150),(341,150),(55,60),(477,100),(594,3)],720,30,'1 galleta',24,1,1,0),
('Granola de la casa',[(273,400),(461,60),(339,60),(674,80)],540,40,'1/2 taza',13,1,0,0),
('Pan integral artesanal',[(309,300),(308,200),(271,50),(339,20),(594,8)],760,50,'1 rebanada',15,0,0,1),
('Queque de zanahoria',[(309,250),(461,200),(402,200),(339,120),(55,180),(594,3)],850,60,'1 trozo',14,1,1,0),
('Sopa de verduras',[(402,300),(365,200),(594,4),(339,15)],1500,250,'1 plato',6,0,0,0)]
def estado(pg,KEY):
    pg.evaluate("""([R,K])=>{const S=__estado();S.rec=R.map((r,i)=>({id:i+1,nombre:r[0],estado:'nueva',tipo:'solido',pesoFinal:r[2],porcion:r[3],medida:r[4],porciones:r[5],azuAdd:!!r[6],grAdd:!!r[7],naAdd:!!r[8],ing:r[1].map(([a,g])=>({a,b:g,n:g})),ref:''}));S.sig=9;S.ali.forEach(a=>{a.n=a.n.replace(/_[0-9a-c]$/,'')});localStorage.setItem(K,JSON.stringify(S))}""",[RECS,KEY]); pg.reload(); pg.wait_for_timeout(400)
