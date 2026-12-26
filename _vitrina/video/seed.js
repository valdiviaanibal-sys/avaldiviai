({prod})=>{ const D=RutaApp._test.db();
 D.productos=prod.map(([sku,desc,disp,precio,cat])=>({sku,desc,disp,precio,cat,fam:cat,venta:'ambos'}));
 const P=s=>D.productos.find(p=>p.sku===s);
 D.rutas=['R1','R2','R3'];
 const nv={v1:['Marcela Soto','R1'],v2:['Diego Vera','R2'],v3:['Paula Ruiz','R3'],adm:['Camila Torres','R2']};
 D.vendedores.forEach(v=>{const n=nv[v.id]; v.nombre=n[0]; v.ruta=n[1]; v.meta=v.meta?160000:0;});
 const hoyD=new Date().getDay()||7, noms=['Almacén Doña Rosa','Minimarket Las Lengas','Panadería San Miguel','Kiosco El Faro','Botillería Austral','Provisiones La Esquina','Minimarket El Coirón','Almacén Tres Hermanos','Quiosco Plaza','Emporio del Sur','Botillería Cabo de Hornos','Almacén Río Seco'];
 const dd=D.clientes[0].dias[0];
 D.clientes=noms.map((n,i)=>({...D.clientes[0],id:'c'+(i+1),codigo:String(2001+i),nombre:n,ruta:i<8?'R2':i<10?'R1':'R3',dias:[dd],credito:i%3===1?7:0,comuna:'Punta Arenas',rut:'',fono:'',dir:['Av. España','Calle Magallanes','Av. Bulnes','Calle Chiloé','Av. Colón','Calle Angamos'][i%6]+' '+(210+i*73)}));
 const T=(m)=>{const d=new Date();d.setMinutes(d.getMinutes()-m);return d.toISOString()};
 const tpl=D.pedidos[0]; let n=0; D.pedidos=[]; D.visitas={};
 const ped=(vid,cid,its,pago,fecha)=>{const items=its.map(([s,c])=>{const p=P(s);return{sku:s,desc:p.desc,cant:c,modo:'display',disp:p.disp,precio:p.precio}});
   const t=items.reduce((a,i)=>a+i.cant*i.disp*i.precio,0),neto=Math.round(t/1.19); n++; D.pedidos.push({id:'e'+n,nro:n,fecha,vendedorId:vid,clienteId:cid,items,neto,iva:t-neto,total:t,pago,doc:'factura',pagado:pago!=='credito'});};
 const S=prod.map(x=>x[0]), pg=['efectivo','transferencia','credito','efectivo','debito'];
 const hoyK=new Date(Date.now()-3*36e5).toISOString().slice(0,10);
 for(let d=20;d>=1;d--) for(let k=0;k<5;k++){const i=(d*3+k*5)%12, v=['v2','v1','v2','v3','v2'][k], cs=D.clientes.filter(c=>c.ruta==={v1:'R1',v2:'R2',v3:'R3'}[v]); ped(v,cs[(d+k)%cs.length].id,[[S[i],1+(d+k)%2],[S[(i+4)%12],1],[S[(i+7)%12],1]],pg[(d+k)%5],T(d*1440-k*37));}
 ped('v2','c1',[['1001',2],['1005',1],['1009',1]],'efectivo',T(55)); ped('v2','c2',[['1003',2],['1007',1]],'credito',T(42)); ped('v2','c4',[['1004',1],['1011',2],['1010',2]],'transferencia',T(20)); ped('v1','c9',[['1008',1],['1002',2]],'efectivo',T(30)); ped('v3','c11',[['1005',2],['1006',1]],'efectivo',T(25));
 D.visitas[hoyK]={c1:{estado:'venta',hora:T(55)},c2:{estado:'venta',hora:T(42)},c3:{estado:'nocompra',motivo:'Local cerrado',hora:T(35)},c4:{estado:'venta',hora:T(20)},c9:{estado:'venta',hora:T(30)},c11:{estado:'venta',hora:T(25)}};
 D.seq=n; D.abast=[]; D.traspasos=[]; D.caja.forEach(k=>{k.monto=k.monto>5000?20000:k.monto});
 D.stock=Object.fromEntries(D.vendedores.map(v=>[v.id,Object.fromEntries(D.productos.map((p,i)=>[p.sku,{fisico:(4+i%7)*p.disp,transito:0}]))])); D.movStock=[];
 D.productos[1].oferta=0;
 D.empresa={razon:'Distribuidora Ejemplo',rut:'76.000.000-0',giro:'Distribución de alimentos',dir:'Av. Ejemplo 123',comuna:'Punta Arenas',fono:''};
 D.ck.historial.push(...D.vendedores.map(v=>({id:'ck'+v.id,vendedorId:v.id,fecha:new Date().toISOString(),respuestas:{}})));
 D.productos[1].promo={n:3,m:2}; D.productos[4].promo={n:6,m:5}; D.ejemplo=false; D.jornadas=[{id:'j1',vendedorId:'v2',fecha:new Date().toISOString(),inicio:T(190)}]; D.actual='v2'; RutaApp._test.guardar(); }
