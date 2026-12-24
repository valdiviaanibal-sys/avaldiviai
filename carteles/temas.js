/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* CAMPAÑAS: toda la dirección de arte vive aquí. motor.js solo sabe dibujar; no trae colores propios.

   Para agregar una campaña basta con copiar esto y cambiar los valores:

     CYBER: { nombre: 'Cyber', sello: 'CYBER OFERTAS', fondo: ['#centro', '#medio', '#borde'],
              acento: '#...', profundo: '#...', forma: 'chapa', vectores: ['rocket'] }

   Obligatorio
     nombre     como se lee en la app
     sello      texto de la etiqueta superior (se puede cambiar en cada cartel)
     fondo      tres colores: donde está el producto, el medio y los bordes
     acento     color que manda (precio, píldora, luces)
     profundo   tono más oscuro de la campaña (contornos, pie, sombras)
   Opcional
     claro      true si el fondo es claro y los textos van oscuros
     forma      chapa | cinta | globo | flecha | neon | peligro | tabla | medallon
     metal      metal del podio: oro | plata | grafito | cobre | madera | nieve, o cuatro colores de claro a oscuro
     capas      efectos extra del fondo, en orden: haces, ondaDorada, rejilla, aro, circuito, sol, olas, hojas, luces, fuegos, confeti, franjas
     vectores   ilustraciones alrededor del producto (nombres de vec/iconos.json)
     rayos, trama, vineta     colores con transparencia para afinar el fondo
     muestra    dos colores del botón de la app
     precio, placa, texto, pildora, barra, pie, cant, ahorro, normal, giro     para ajustar una pieza puntual */
const Campanas = (() => {
  const METALES = {
    oro: ['#FFF8DA', '#F6CC58', '#B47A17', '#4F3003'], plata: ['#FFFFFF', '#D3D9E1', '#838C99', '#333A45'],
    grafito: ['#A9AFB9', '#4A4F59', '#1D2026', '#050608'], cobre: ['#FFE6CF', '#E39A63', '#96501F', '#3F1B05'],
    madera: ['#FFE9C4', '#DDA75E', '#94612A', '#472A0C'], nieve: ['#FFFFFF', '#EAF1F8', '#A9B9CB', '#5C6E83']
  };

  const LISTA = {
    OFERTA: { nombre: 'Oferta', sello: 'SUPER OFERTA', claro: true, fondo: ['#FFF13D', '#FFDD00', '#FFB300'], acento: '#D90429', profundo: '#4A000D', forma: 'flecha', muestra: ['#FFE600', '#D90429'],
      metal: ['#FF9AA6', '#E3122F', '#8C0019', '#330009'], rayos: 'rgba(255,255,255,.95)', trama: 'rgba(245,110,0,.45)', vineta: 'rgba(255,106,0,.62)',
      texto: '#111111', normal: '#111111', barra: ['#111111', '#FFE600'], pie: ['#D90429', '#FFFFFF'], cant: ['#111111', '#FFE600'], ahorro: ['#111111', '#FFE600'],
      precio: { cara: ['#FF5468', '#E0062B', '#A5001C'], borde: '#FFFFFF', filete: '#4A000D', canto: '#2B0007' },
      placa: { cara: ['#FF5A6C', '#D90429', '#8E0018'], borde: '#FFFFFF', filete: '#FFC400', tinta: ['#FFFBC9', '#FFE600', '#FFB300'], linea: '#3D0009' } },
    MAYORISTA: { nombre: 'Mayorista', sello: 'PRECIO MAYORISTA', fondo: ['#2F86FF', '#0047BE', '#001A55'], acento: '#FDC500', profundo: '#00143A', forma: 'cinta', metal: 'oro', capas: ['haces', 'ondaDorada'], muestra: ['#00296B', '#FDC500'],
      rayos: 'rgba(150,200,255,.30)', trama: 'rgba(253,197,0,.26)', pildora: ['#FDC500', '#00296B'], barra: ['#FFFFFF', '#00296B'], pie: ['#FDC500', '#00296B'], cant: ['#FFFFFF', '#00296B'], ahorro: ['#FFFFFF', '#00296B'], giro: 0,
      precio: { cara: ['#FFF7C8', '#FDC500', '#E39300'], borde: '#00143A', filete: '#FFFFFF', canto: '#000A20' },
      placa: { cara: ['#1E62C9', '#00296B', '#000F2E'], borde: '#FFFFFF', filete: '#FDC500', tinta: ['#FFFBE0', '#FFD633', '#F2A900'], linea: '#00091E' } },
    FUTURO: { nombre: 'Futuro', sello: 'PRECIO ESPECIAL', fondo: ['#3E4A17', '#191C12', '#050605'], acento: '#CCFF00', profundo: '#0B0D06', forma: 'neon', metal: 'grafito', capas: ['rejilla', 'aro'], muestra: ['#121212', '#CCFF00'],
      rayos: 'rgba(204,255,0,.13)', trama: 'rgba(204,255,0,.16)', pildora: ['#CCFF00', '#121212'], barra: ['#CCFF00', '#121212'], pie: ['#1E1E1E', '#FFFFFF'], cant: ['#FFFFFF', '#121212'], ahorro: ['#FFFFFF', '#121212'], giro: 0,
      precio: { cara: ['#FAFFDD', '#CCFF00', '#93C400'], borde: '#0B0D06', filete: '#F4FFC4', canto: '#1B2400', luz: '#CCFF00' } },
    LIQUIDACION: { nombre: 'Liquidación', sello: 'LIQUIDACIÓN', fondo: ['#FFA23A', '#FF5A00', '#E03A00'], acento: '#111111', profundo: '#1A0600', forma: 'peligro', metal: 'grafito', capas: ['franjas'], muestra: ['#FF5A00', '#111111'],
      rayos: 'rgba(255,226,120,.62)', trama: 'rgba(130,20,0,.32)', vineta: 'rgba(150,16,0,.66)', pildora: ['#111111', '#FFFFFF'], barra: ['#111111', '#FFFFFF'], pie: ['#111111', '#FFFFFF'], cant: ['#FFFFFF', '#111111'], ahorro: ['#FFFFFF', '#111111'], normal: '#111111', giro: -2,
      precio: { cara: ['#FFFFFF', '#FFF6D6', '#FFD23F'], borde: '#111111', filete: '#FFFFFF', canto: '#000000' },
      placa: { cara: ['#3A3A3A', '#161616', '#000000'], borde: '#FFFFFF', filete: '#111111', tinta: ['#FFFFFF', '#FFF1C2', '#FFC72E'], linea: '#C23A00' } },
    FRESCO: { nombre: 'Frescos', sello: 'BIEN FRESCO', fondo: ['#C6F04E', '#22A83C', '#045222'], acento: '#FFD93B', profundo: '#052E12', forma: 'tabla', metal: 'madera', capas: ['hojas'], muestra: ['#1E8E3E', '#FFF3C4'],
      rayos: 'rgba(255,255,215,.5)', trama: 'rgba(255,255,190,.16)', pildora: ['#FFD93B', '#0B4A20'], barra: ['#FFD93B', '#0B4A20'], pie: ['#0B4A20', '#FFFFFF'], cant: ['#E4572E', '#FFFFFF'], ahorro: ['#E4572E', '#FFFFFF'],
      precio: { cara: ['#FFFFFF', '#FFF6CF', '#FFD84A'], borde: '#0B4A20', filete: '#FFFFFF', canto: '#03200B' } },
    FIESTAS: { nombre: 'Fiestas', sello: 'ESPECIAL FIESTAS', fondo: ['#FF3355', '#B80022', '#4E000F'], acento: '#FFD166', profundo: '#3A000B', forma: 'medallon', metal: 'oro', capas: ['luces', 'fuegos', 'confeti'], muestra: ['#A3001E', '#FFD166'],
      rayos: 'rgba(255,209,102,.24)', trama: 'rgba(255,209,102,.16)', pildora: ['#FFD166', '#6B0014'], barra: ['#FFD166', '#6B0014'], pie: ['#4A000E', '#FFFFFF'], cant: ['#FFD166', '#6B0014'], ahorro: ['#FFFFFF', '#A3001E'],
      precio: { cara: ['#FFFFFF', '#FFEDB5', '#FFC23D'], borde: '#4A000E', filete: '#FFE9B0', canto: '#200006' } },

    CYBER: { nombre: 'Cyber', sello: 'CYBER OFERTAS', fondo: ['#7A3BFF', '#2A0E78', '#07031F'], acento: '#22F0FF', profundo: '#0A0530', forma: 'neon', metal: ['#D9C9FF', '#7650E0', '#2A1478', '#090326'], capas: ['rejilla', 'circuito', 'aro'], muestra: ['#2A0E78', '#22F0FF'],
      vectores: ['headphone', 'mobile-phone', 'high-voltage', 'computer-mouse', 'rocket', 'high-voltage'], rayos: 'rgba(255,60,220,.22)', trama: 'rgba(255,60,220,.30)', giro: 0,
      precio: { cara: ['#FFFFFF', '#9CF8FF', '#12CFEA'], borde: '#0A0530', filete: '#FF3CDC', canto: '#05021A', luz: '#22F0FF' } },
    VERANO: { nombre: 'Verano', sello: 'OFERTAS DE VERANO', claro: true, fondo: ['#D6FAFF', '#2CCBEE', '#0089CC'], acento: '#F0440A', profundo: '#04395E', forma: 'globo', metal: 'madera', capas: ['sol', 'olas'],
      vectores: ['beach-with-umbrella', 'watermelon', 'pineapple', 'shaved-ice', 'tropical-drink', 'coconut'], rayos: 'rgba(255,255,255,.7)', trama: 'rgba(255,255,255,.55)' },
    ASADO: { nombre: 'Asado', sello: 'PARA EL ASADO', fondo: ['#FF8F2E', '#D63A0C', '#5A1004'], acento: '#FFC93C', profundo: '#3A0A03', forma: 'chapa', metal: 'cobre', capas: ['luces'], vectores: ['fire', 'cut-of-meat', 'meat-on-bone', 'hot-pepper', 'beer-mug', 'fire'], rayos: 'rgba(255,200,80,.38)' },
    DIECIOCHO: { nombre: 'Fiestas Patrias', sello: 'FIESTAS PATRIAS', fondo: ['#4F8DFF', '#0A45C4', '#04205F'], acento: '#FFFFFF', profundo: '#B3121D', forma: 'cinta', metal: 'plata', capas: ['confeti'], vectores: ['kite', 'wine-glass', 'meat-on-bone', 'guitar', 'confetti-ball', 'kite'], rayos: 'rgba(255,255,255,.3)', trama: 'rgba(255,255,255,.14)',
      precio: { cara: ['#FFFFFF', '#FFFFFF', '#CFDDF7'], borde: '#B3121D', filete: '#FFFFFF', canto: '#3D0208' }, placa: { cara: ['#F0384A', '#C4141F', '#7E0610'], borde: '#FFFFFF', filete: '#0B3FA8', tinta: ['#FFFFFF', '#FFFFFF', '#DCE6FB'], linea: '#4B0208' } },
    NAVIDAD: { nombre: 'Navidad', sello: 'OFERTA NAVIDEÑA', fondo: ['#35C96C', '#08793A', '#023A1A'], acento: '#FFD84D', profundo: '#9C0F1E', forma: 'cinta', metal: 'oro', capas: ['luces'], vectores: ['christmas-tree', 'wrapped-gift', 'star', 'snowflake', 'evergreen-tree', 'wrapped-gift'], rayos: 'rgba(255,255,255,.24)', vineta: 'rgba(0,20,8,.75)',
      precio: { cara: ['#FFFFFF', '#FFF6CC', '#FFCB2E'], borde: '#9C0F1E', filete: '#FFFFFF', canto: '#36030A' },
      placa: { cara: ['#E22338', '#A80F20', '#5C0410'], borde: '#FFFFFF', filete: '#FFD84D', tinta: ['#FFFFFF', '#FFE88A', '#FFC21F'], linea: '#3A0209' } },
    ESCOLAR: { nombre: 'Vuelta a clases', sello: 'VUELTA A CLASES', claro: true, fondo: ['#DDF4FF', '#6CC8FF', '#1E93E6'], acento: '#E4460B', profundo: '#0B2F66', forma: 'globo', metal: 'nieve', vectores: ['pencil', 'backpack', 'books', 'crayon', 'triangular-ruler', 'graduation-cap'] },
    MAMA: { nombre: 'Con cariño', sello: 'PARA MAMÁ', claro: true, fondo: ['#FFE9F1', '#FFA6C6', '#F2598E'], acento: '#D01257', profundo: '#6E0A33', forma: 'globo', metal: ['#FFFFFF', '#FFD9E5', '#E08BA9', '#8A3353'], capas: ['luces'], vectores: ['bouquet', 'red-heart', 'tulip', 'rose', 'heart-with-ribbon', 'red-heart'] },
    HALLOWEEN: { nombre: 'Halloween', sello: 'NOCHE DE DULCES', fondo: ['#B568FF', '#43157A', '#12032A'], acento: '#FF9A1F', profundo: '#1C0636', forma: 'chapa', metal: ['#D9B3FF', '#7B3FB8', '#331061', '#0D0220'], vectores: ['jack-o-lantern', 'ghost', 'candy', 'bat', 'lollipop', 'black-cat'], rayos: 'rgba(255,154,31,.28)' },
    FRIO: { nombre: 'Bajo cero', sello: 'BAJO CERO', claro: true, fondo: ['#F0FBFF', '#86D9FA', '#1A9BDC'], acento: '#0067B8', profundo: '#062F5C', forma: 'chapa', metal: 'plata', vectores: ['snowflake', 'ice', 'soft-ice-cream', 'snowman', 'penguin', 'snowflake'] },
    LIMPIEZA: { nombre: 'Hogar limpio', sello: 'HOGAR LIMPIO', fondo: ['#6FF5E8', '#06AEB4', '#02535F'], acento: '#FFF07A', profundo: '#033E47', forma: 'globo', metal: 'plata', vectores: ['bubbles', 'soap', 'sponge', 'broom', 'sparkles', 'bubbles'], rayos: 'rgba(255,255,255,.38)' },
    DESAYUNO: { nombre: 'Desayuno', sello: 'RICO DESAYUNO', claro: true, fondo: ['#FFF3CF', '#FFCB62', '#F7931E'], acento: '#C2410C', profundo: '#4A1D06', forma: 'cinta', metal: 'madera', vectores: ['croissant', 'hot-beverage', 'bread', 'glass-of-milk', 'egg', 'pancakes'] },
    NUEVO: { nombre: 'Nuevo', sello: '¡LLEGÓ LO NUEVO!', fondo: ['#FF9BE6', '#C01AA0', '#3A0448'], acento: '#FFE83D', profundo: '#3B0647', forma: 'globo', metal: ['#FFD9F6', '#D65CC0', '#7A1470', '#2A0230'], capas: ['confeti'], vectores: ['sparkles', 'party-popper', 'glowing-star', 'rocket', 'star', 'confetti-ball'], rayos: 'rgba(255,255,255,.32)' },
    MASCOTAS: { nombre: 'Mascotas', sello: 'PARA TU MASCOTA', claro: true, fondo: ['#F8FBE0', '#B9E37E', '#6FB52C'], acento: '#D9480F', profundo: '#23410C', forma: 'globo', metal: 'madera', vectores: ['paw-prints', 'dog', 'bone', 'cat', 'paw-prints', 'bone'] },
    FUTBOL: { nombre: 'Día de fútbol', sello: 'DÍA DE FÚTBOL', fondo: ['#8DF05E', '#17993A', '#064A19'], acento: '#FFF05A', profundo: '#06300F', forma: 'chapa', metal: 'plata', capas: ['haces'], vectores: ['soccer-ball', 'beer-mug', 'popcorn', 'trophy', 'pizza', 'soccer-ball'], rayos: 'rgba(255,255,255,.2)' }
  };

  /* Completa lo que la campaña no define, para que con cinco valores ya se vea terminada. */
  function preparar(t) {
    const a = t.acento, o = t.profundo, k = !!t.claro, B = '#FFFFFF';
    const base = {
      forma: 'chapa', metal: k ? 'nieve' : 'plata', capas: [], vectores: [], muestra: [t.fondo[1], a], oscuro: !k,
      rayos: k ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.26)', trama: k ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.20)', vineta: null,
      texto: k ? o : B, normal: k ? o : B, giro: k ? -2 : -1, pildora: k ? [a, B] : [a, o], barra: k ? [o, B] : [a, o], pie: [o, B], cant: k ? [o, B] : [a, o], ahorro: k ? [o, B] : [B, o],
      precio: k ? { cara: [a, a, o], borde: B, filete: o, canto: o } : { cara: [B, '#FFFBE6', a], borde: o, filete: a, canto: o },
      placa: k ? { cara: [a, a, o], borde: B, filete: o, tinta: [B, B, '#FFF3D6'], linea: o } : { cara: [t.fondo[1], o, o], borde: B, filete: a, tinta: [B, a, a], linea: '#000000' }
    };
    const r = { ...base, ...t };
    r.metal = Array.isArray(r.metal) ? r.metal : METALES[r.metal] || METALES.plata; r.v = r.vectores;
    return r;
  }
  return { LISTA: Object.fromEntries(Object.entries(LISTA).map(([k, t]) => [k, preparar(t)])), METALES, preparar };
})();
if (typeof module !== 'undefined') module.exports = Campanas;
