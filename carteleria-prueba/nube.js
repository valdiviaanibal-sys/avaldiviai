/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* Conexión con la nube e ingreso del personal. La llave de abajo es pública:
   los permisos los decide la base de datos con cada usuario. */
window.NUBE = (() => {
  const URL_N = 'https://wlryjhtwvmyoheddhggh.supabase.co', LLAVE = 'sb_publishable_BUEaRdK7CqLoDxlhxnVfXQ_moytoXLx';
  const sb = (window.crearNube || supabase.createClient)(URL_N, LLAVE, { auth: { storageKey: 'cartnube.sesion', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  const correo = u => u.trim().toLowerCase() + '@carteleria.avaldiviai.cl', $ = id => document.getElementById(id);
  let perfil = null; { const m = /^#activar=([\w-]{30,})$/.exec(location.hash); if (m) { sessionStorage.setItem('cartnube.token', m[1]); history.replaceState(null, '', location.pathname); } }
  const bien = ({ data, error }) => { if (error) { const e = new Error(error.message); e.permiso = error.code === '42501' || error.status === 403 || String(error.statusCode) === '403'; throw e; } return data; };
  const todo = async armar => { const o = []; for (let i = 0; ; i += 1000) { const d = bien(await armar().range(i, i + 999)); o.push(...d); if (d.length < 1000) return o; } };

  // ---------------------------------------------------------------- ingreso
  const caja = document.createElement('div'); caja.id = 'ingreso';
  caja.innerHTML = `<style>#ingreso{position:fixed;inset:0;z-index:20;background:var(--sup);color:var(--ink);overflow:auto;display:grid;place-items:center;padding:24px max(16px,env(safe-area-inset-left,0px))}#ingreso form{width:min(400px,100%);display:grid;gap:14px;background:var(--bg);border:1px solid var(--lin);border-radius:14px;padding:26px 20px 14px}#ingreso img{width:min(210px,70%);margin:0 auto;background:#fff;border-radius:12px;padding:6px 10px}#ingreso h1{font:700 23px/1.2 Barlow,sans-serif;text-align:center}#ingreso label{display:grid;gap:5px;font-weight:600}#ingreso button{min-height:50px;font-size:17px}#ingreso p{min-height:24px;text-align:center;font-weight:600}#ingreso .ver{background:none;color:var(--foco);min-height:44px;font-size:16px;margin:-6px 0}#ingreso .pie{margin:0}</style>
  <form><h1></h1><p id="i-sub" style="min-height:0;font-weight:500;color:var(--sua)"></p><label id="i-ln" hidden>Tu nombre<input id="i-nombre" autocomplete="name" maxlength="60"></label><label>Usuario<input id="i-usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>Clave<input id="i-clave" type="password" required></label><button type="button" class="ver">Mostrar clave</button><button class="pri"></button><p role="alert"></p><footer class="pie">© 2026 Anibal Valdivia.<br>Todos los derechos reservados.</footer></form>`;
  const formu = caja.querySelector('form'), aviso = t => caja.querySelector('p[role=alert]').textContent = t;
  caja.querySelector('.ver').onclick = e => { const c = caja.querySelector('#i-clave'), v = c.type === 'password'; c.type = v ? 'text' : 'password'; e.target.textContent = v ? 'Ocultar clave' : 'Mostrar clave'; };
  const errorIngreso = e => /invalid login|credentials/i.test(e.message) ? 'Usuario o clave incorrectos' : /banned/i.test(e.message) ? 'Tu acceso está desactivado. Habla con el administrador.' : /captcha/i.test(e.message) ? 'La nube pide una verificación adicional. Avísale al administrador.' : /rate|many/i.test(e.message) ? 'Muchos intentos seguidos. Espera un minuto.' : 'No hay conexión con la nube. Revisa el internet.';

  const corto = u => btoa(String.fromCharCode(...u.replace(/-/g, '').match(/../g).map(h => parseInt(h, 16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');   // 22 letras: QR más fácil de leer
  const listo = t => Object.assign(new Error(t), { listo: 1 }), hoyPA = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Punta_Arenas' }).format(new Date());
  async function leerPerfil() {
    const { data: { session } } = await sb.auth.getSession(); if (!session) return null;
    const f = bien(await sb.from('cart_personal').select('id,usuario,nombre,admin,p_carteles,p_catalogos,p_productos,activo,empresa,empresas(nombre,activa,vence)').eq('id', session.user.id).maybeSingle()); if (!f?.activo || !f.empresas) return null;
    const { empresas: e, ...p } = f; return { ...p, negocio: e.nombre, ...(!e.activa || (e.vence && e.vence < hoyPA()) ? { suspendida: true } : {}) };
  }
  // ---------------------------------------------------------------- un equipo nunca mezcla dos empresas
  const abrirFotos = () => new Promise(ok => { try { const r = indexedDB.open('cartnube-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
  const enFotos = async (modo, fn) => { const d = await abrirFotos(); if (!d) return null; try { return await new Promise(ok => { const t = d.transaction('f', modo), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q.result ?? null); t.onerror = t.onabort = () => ok(null); }); } finally { d.close(); } };
  const deEquipo = () => { try { return JSON.parse(localStorage.getItem('cartnube.emp')); } catch { return null; } };
  async function sinSubir() { let g = {}; try { g = JSON.parse(localStorage.getItem('cartnube.v1') || '{}'); } catch { } const o = await enFotos('readonly', s => s.get('estado')); if (o?.t > (g.t || 0)) g = o; const c = await enFotos('readonly', s => s.get('catalogo')), a = (g.items || []).filter(p => p.pend).length, b = (c?.pendientes || []).length + (c?.fuera || []).length; return [a && `${a} ${a === 1 ? 'cartel' : 'carteles'}`, b && `${b} ${b === 1 ? 'producto' : 'productos'}`].filter(Boolean).join(' y '); }
  const limpiarEquipo = async () => { const s = localStorage.getItem('cartnube.sesion'); for (const k of Object.keys(localStorage)) if (k.startsWith('cartnube')) localStorage.removeItem(k); if (s) localStorage.setItem('cartnube.sesion', s); await enFotos('readwrite', x => x.clear()); };
  async function revisar(p) {                       // después de entrar con usuario y clave
    const a = deEquipo(), q = a ? await sinSubir() : '';
    if (p.suspendida) throw listo(`El servicio de ${p.negocio} está suspendido. Los datos no se borraron.${q && a.id === p.empresa ? ` En este equipo quedan sin subir: ${q}.` : ''} Habla con tu proveedor.`);
    if (a && a.id !== p.empresa) { if (q) throw listo(`Este equipo tiene datos de ${a.nombre} sin subir: ${q}. Entra primero con una cuenta de ${a.nombre}.`); await limpiarEquipo(); }
    try { localStorage.setItem('cartnube.emp', JSON.stringify({ id: p.empresa, nombre: p.negocio })); } catch { }
  }
  const recordar = p => { perfil = p; if (p) window.NEGOCIO = p.negocio; try { p ? localStorage.setItem('cartnube.perfil', JSON.stringify(p)) : localStorage.removeItem('cartnube.perfil'); } catch { } };
  async function entrar() {
    const tk = sessionStorage.getItem('cartnube.token') || ''; let guardado = null; try { guardado = JSON.parse(localStorage.getItem('cartnube.perfil')); } catch { }
    if (!tk && guardado?.id && guardado.empresa) { perfil = guardado; window.NEGOCIO = guardado.negocio; vigilar(true); return guardado; }      // abre al tiro; el acceso se confirma detrás
    if (!tk) { try { const p = await Promise.race([leerPerfil(), new Promise((_, no) => setTimeout(() => no(new Error('lento')), 7000))]); if (p) { await revisar(p); recordar(p); vigilar(); return p; } } catch (e) { if (e.listo) { await sb.auth.signOut({ scope: 'local' }).catch(() => { }); sessionStorage.setItem('cartnube.aviso', e.message); } } }
    const freno = tk && (guardado || await sinSubir());
    return new Promise(ok => {
      document.body.append(caja); caja.querySelector('h1').textContent = tk ? 'Activar tu empresa' : 'Cartelería'; $('i-sub').textContent = tk ? 'Crea la cuenta del administrador. Con ella agregas a las demás personas. El enlace sirve una sola vez.' : '¿Empresa nueva? Abre el enlace de activación que recibiste.'; caja.querySelector('.pri').textContent = tk ? 'Activar' : 'Entrar'; caja.querySelector('#i-ln').hidden = !tk; caja.querySelector('#i-clave').autocomplete = tk ? 'new-password' : 'current-password'; if (tk) aviso('Elige una clave de 8 o más caracteres.'); { const v = sessionStorage.getItem('cartnube.aviso'); if (v && !tk) { aviso(v); sessionStorage.removeItem('cartnube.aviso'); } }
      if (freno) { const e = deEquipo(); caja.querySelector('h1').textContent = 'Este equipo ya está en uso'; $('i-sub').textContent = guardado ? `Hay una sesión abierta${e ? ' de ' + e.nombre : ''}. Ciérrala en Cuenta y abre el enlace otra vez, o úsalo en otro equipo. El enlace no se gastó.` : `Tiene datos${e ? ' de ' + e.nombre : ''} sin subir: ${freno}. Entra con una cuenta de esa empresa y abre el enlace después. El enlace no se gastó.`; aviso(''); caja.querySelectorAll('label,.ver').forEach(x => x.remove()); caja.querySelector('.pri').textContent = 'Volver'; formu.onsubmit = x => { x.preventDefault(); sessionStorage.removeItem('cartnube.token'); location.reload(); }; return; }
      formu.onsubmit = async e => {
        e.preventDefault(); const b = caja.querySelector('.pri'), u = $('i-usuario').value, c = $('i-clave').value; b.disabled = true; aviso(tk ? 'Activando' : 'Entrando');
        try {
          if (tk && !formu.dataset.hecho) { await accion({ accion: 'activar', token: tk, nombre: $('i-nombre').value, usuario: u, clave: c }); formu.dataset.hecho = 1; sessionStorage.removeItem('cartnube.token'); }
          const { error } = await sb.auth.signInWithPassword({ email: correo(u), password: c }); if (error) throw Object.assign(new Error(errorIngreso(error)), { listo: 1 });
          const p = await leerPerfil(); if (!p) { await sb.auth.signOut(); throw Object.assign(new Error('Este usuario no tiene acceso a la cartelería'), { listo: 1 }); } try { await revisar(p); } catch (x) { await sb.auth.signOut({ scope: 'local' }); throw x; }
          recordar(p); caja.remove(); vigilar(); ok(p);
        } catch (x) { aviso(x.listo ? x.message : errorIngreso(x)); b.disabled = false; }
      };
    });
  }
  const borrarLocal = () => { for (const k of Object.keys(localStorage)) if (k.startsWith('cartnube')) localStorage.removeItem(k); try { indexedDB.deleteDatabase('cartnube-fotos'); } catch { } };   // al quitar el acceso no quedan precios en el equipo
  let vigilando = false; function vigilar(ya) { if (vigilando) return; vigilando = true; const ver = async () => { try { const p = await leerPerfil(); if (p?.suspendida) { let m = ''; try { await revisar(p); } catch (x) { m = x.message; } await sb.auth.signOut({ scope: 'local' }); recordar(null); sessionStorage.setItem('cartnube.aviso', m); location.reload(); } else if (p) { const cambio = JSON.stringify(p) !== JSON.stringify(perfil); recordar(p); if (cambio) location.reload(); } else if (navigator.onLine) { const { data } = await sb.auth.getSession(); if (data.session) { await sb.auth.signOut({ scope: 'local' }); borrarLocal(); location.reload(); } else { const { data: d2, error } = await sb.auth.getSession(); if (!d2.session && !error) { recordar(null); location.reload(); } } } } catch { } }; if (ya) setTimeout(ver, 300); setInterval(() => document.visibilityState === 'visible' && ver(), 120000); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && ver()); }
  async function accion(d) {
    const { data: { session } } = await sb.auth.getSession(); let r; try { r = await (window.pedirNube || fetch)(URL_N + '/functions/v1/carteleria-personal', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: LLAVE, ...(session ? { Authorization: 'Bearer ' + session.access_token } : {}) }, body: JSON.stringify(d) }); } catch { throw Object.assign(new Error('No hay conexión con la nube'), { listo: 1 }); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'No se pudo completar'), { listo: 1 }); return j;
  }

  // ---------------------------------------------------------------- datos
  const foto = (id, d) => ({ id, exists: !!d, data: () => d });
  const db = {
    mezclar: async (id, base, mio) => {
      const f = bien(await sb.from('cart_carteles').select('datos').eq('id', id).maybeSingle()); let d = mio;
      if (f && base) { d = { ...f.datos }; for (const c of new Set([...Object.keys(base), ...Object.keys(mio)])) if (JSON.stringify(base[c]) !== JSON.stringify(mio[c])) { if (mio[c] === undefined) delete d[c]; else d[c] = mio[c]; } }
      bien(await sb.from('cart_carteles').upsert({ id, datos: d, publicar: d.web !== 'no' })); return d;
    },
    collection: () => ({ onSnapshot(cb, mal) { const ver = async () => { try { const l = await todo(() => sb.from('cart_carteles').select('id,datos').order('id')); cb({ docs: l.map(f => foto(f.id, f.datos)), metadata: { fromCache: false } }); } catch (e) { mal && mal(e); } }; ver(); setInterval(() => document.visibilityState === 'visible' && ver(), 45000); addEventListener('online', ver); } }),
    doc(ruta) {
      const [t, id] = ruta.split('/'); if (t === 'ajustes') return { get: async () => foto(id, bien(await sb.from('cart_ajustes').select('datos').eq('empresa', perfil.empresa).single()).datos), set: async d => { const f = bien(await sb.from('cart_ajustes').update({ datos: d }).eq('empresa', perfil.empresa).select('empresa')); if (!f.length) throw new Error('sin permiso'); } };
      return { set: async d => { bien(await sb.from('cart_carteles').upsert({ id, datos: d, publicar: d.web !== 'no' })); }, delete: async () => { bien(await sb.from('cart_carteles').delete().eq('id', id)); } };
    }
  };
  const assets = { async upload(b) { const e = { 'image/png': 'png', 'image/jpeg': 'jpg' }[b.type] || 'webp', id = `fotos/${crypto.randomUUID()}.${e}`; bien(await sb.storage.from('carteleria').upload(id, b, { contentType: b.type || 'image/webp', cacheControl: '31536000' })); return { id }; } };
  addEventListener('hashchange', () => /^#activar=/.test(location.hash) && location.reload());
  return {
    ajustar: async c => { const d = { ...(bien(await sb.from('cart_ajustes').select('datos').eq('empresa', perfil.empresa).single()).datos || {}), ...c }, f = bien(await sb.from('cart_ajustes').update({ datos: d }).eq('empresa', perfil.empresa).select('empresa')); if (!f.length) throw new Error('sin permiso'); return d; },
    entrar, db, assets, accion, ofertas: () => 'https://avaldiviai.cl/ofertas/?' + corto(perfil.empresa), urlFoto: id => `${URL_N}/storage/v1/object/public/carteleria/${id}`,
    productos: desde => todo(() => { let q = sb.from('cart_productos').select('clave,codigo,barra,producto,formato,precio,normal,categoria,incluye,caja,pack_tipo,pack_un,foto,activo,actualizado').order('actualizado').order('clave'); if (desde) q = q.gt('actualizado', new Date(new Date(desde) - 120000).toISOString()); else q = q.eq('activo', true); return q; }),
    guardarProductos: async l => { bien(await sb.from('cart_productos').upsert(l, { onConflict: 'empresa,clave' })); }, quitarProductos: async l => { bien(await sb.from('cart_productos').update({ activo: false }).in('clave', l)); },
    catalogos: async () => bien(await sb.from('cart_catalogos').select('id,nombre,datos').order('nombre')), guardarCatalogo: async g => { bien(await sb.from('cart_catalogos').upsert(g)); }, quitarCatalogo: async id => { bien(await sb.from('cart_catalogos').delete().eq('id', id)); },
    personal: async () => bien(await sb.from('cart_personal').select('*').order('nombre')), registro: async () => bien(await sb.from('cart_registro').select('cuando,nombre,accion,detalle').order('cuando', { ascending: false }).limit(60)),
    cambiarClave: async c => { if (c.length < 8) throw new Error('La clave debe tener al menos 8 caracteres'); const { error } = await sb.auth.updateUser({ password: c }); if (error) throw new Error(/different/i.test(error.message) ? 'La clave nueva debe ser distinta' : 'No se pudo cambiar la clave'); },
    salir: async () => { await sb.auth.signOut({ scope: 'local' }).catch(() => { }); borrarLocal(); location.href = location.pathname; }
  };
})();
