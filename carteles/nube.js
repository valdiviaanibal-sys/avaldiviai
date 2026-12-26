/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* Conexión con la nube e ingreso del personal. La llave de abajo es pública:
   los permisos los decide la base de datos con cada usuario. */
window.NUBE = (() => {
  const URL_N = 'https://oefyzfggniaqpxyftbyh.supabase.co', LLAVE = 'sb_publishable_CTGXIDVEXo32ybJkH6kDPA_6BoHKj6s';
  const sb = (window.crearNube || supabase.createClient)(URL_N, LLAVE, { auth: { storageKey: 'dibi.sesion', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  const correo = u => u.trim().toLowerCase() + '@dibi.avaldiviai.cl', $ = id => document.getElementById(id);
  let perfil = null;
  const bien = ({ data, error }) => { if (error) { const e = new Error(error.message); e.permiso = error.code === '42501' || error.status === 403 || String(error.statusCode) === '403'; throw e; } return data; };
  const todo = async armar => { const o = []; for (let i = 0; ; i += 1000) { const d = bien(await armar().range(i, i + 999)); o.push(...d); if (d.length < 1000) return o; } };

  // ---------------------------------------------------------------- ingreso
  const caja = document.createElement('div'); caja.id = 'ingreso';
  caja.innerHTML = `<style>#ingreso{position:fixed;inset:0;z-index:20;background:var(--sup);color:var(--ink);overflow:auto;display:grid;place-items:center;padding:24px max(16px,env(safe-area-inset-left,0px))}#ingreso form{width:min(400px,100%);display:grid;gap:14px;background:var(--bg);border:1px solid var(--lin);border-radius:14px;padding:26px 20px 14px}#ingreso img{width:min(210px,70%);margin:0 auto;background:#fff;border-radius:12px;padding:6px 10px}#ingreso h1{font:700 23px/1.2 Barlow,sans-serif;text-align:center}#ingreso label{display:grid;gap:5px;font-weight:600}#ingreso button{min-height:50px;font-size:17px}#ingreso p{min-height:24px;text-align:center;font-weight:600}#ingreso .ver{background:none;color:var(--foco);min-height:44px;font-size:16px;margin:-6px 0}#ingreso .pie{margin:0}</style>
  <form><img src="img/logo.png?v=2.10.0" alt="Distribuidora Bianco"><h1></h1><label id="i-ln" hidden>Tu nombre<input id="i-nombre" autocomplete="name" maxlength="60"></label><label>Usuario<input id="i-usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>Clave<input id="i-clave" type="password" required></label><button type="button" class="ver">Mostrar clave</button><button class="pri"></button><p role="alert"></p><footer class="pie">© 2026 Anibal Valdivia.<br>Todos los derechos reservados.</footer></form>`;
  const formu = caja.querySelector('form'), aviso = t => caja.querySelector('p').textContent = t;
  caja.querySelector('.ver').onclick = e => { const c = caja.querySelector('#i-clave'), v = c.type === 'password'; c.type = v ? 'text' : 'password'; e.target.textContent = v ? 'Ocultar clave' : 'Mostrar clave'; };
  const errorIngreso = e => /invalid login|credentials/i.test(e.message) ? 'Usuario o clave incorrectos' : /banned/i.test(e.message) ? 'Tu acceso está desactivado. Habla con el administrador.' : /captcha/i.test(e.message) ? 'La nube pide una verificación adicional. Avísale al administrador.' : /rate|many/i.test(e.message) ? 'Muchos intentos seguidos. Espera un minuto.' : 'No hay conexión con la nube. Revisa el internet.';

  async function leerPerfil() { const { data: { session } } = await sb.auth.getSession(); if (!session) return null; const f = bien(await sb.from('dibi_personal').select('id,usuario,nombre,admin,p_carteles,p_catalogos,p_productos,activo').eq('id', session.user.id).maybeSingle()); return f?.activo ? f : null; }
  const recordar = p => { perfil = p; try { p ? localStorage.setItem('dibi.perfil', JSON.stringify(p)) : localStorage.removeItem('dibi.perfil'); } catch { } };
  async function entrar() {
    const tk = /^#activar=([\w-]{30,})$/.exec(location.hash)?.[1]; let guardado = null; try { guardado = JSON.parse(localStorage.getItem('dibi.perfil')); } catch { }
    if (!tk && guardado?.id) { perfil = guardado; vigilar(true); return guardado; }      // abre al tiro; el acceso se confirma detrás
    if (!tk) { try { const p = await Promise.race([leerPerfil(), new Promise((_, no) => setTimeout(() => no(new Error('lento')), 7000))]); if (p) { recordar(p); vigilar(); return p; } } catch { if (guardado) { perfil = guardado; vigilar(); return guardado; } } }
    return new Promise(ok => {
      document.body.append(caja); caja.querySelector('h1').textContent = tk ? 'Crea tu acceso de administrador' : 'Cartelería'; caja.querySelector('.pri').textContent = tk ? 'Activar' : 'Entrar'; caja.querySelector('#i-ln').hidden = !tk; caja.querySelector('#i-clave').autocomplete = tk ? 'new-password' : 'current-password'; if (tk) aviso('Elige una clave de 8 o más caracteres.');
      formu.onsubmit = async e => {
        e.preventDefault(); const b = caja.querySelector('.pri'), u = $('i-usuario').value, c = $('i-clave').value; b.disabled = true; aviso(tk ? 'Activando' : 'Entrando');
        try {
          if (tk && !formu.dataset.hecho) { await accion({ accion: 'activar', token: tk, nombre: $('i-nombre').value, usuario: u, clave: c }); formu.dataset.hecho = 1; history.replaceState(null, '', location.pathname); }
          const { error } = await sb.auth.signInWithPassword({ email: correo(u), password: c }); if (error) throw Object.assign(new Error(errorIngreso(error)), { listo: 1 });
          const p = await leerPerfil(); if (!p) { await sb.auth.signOut(); throw Object.assign(new Error('Este usuario no tiene acceso a la cartelería'), { listo: 1 }); }
          recordar(p); caja.remove(); vigilar(); ok(p);
        } catch (x) { aviso(x.listo ? x.message : errorIngreso(x)); b.disabled = false; }
      };
    });
  }
  const borrarLocal = () => { for (const k of Object.keys(localStorage)) if (k.startsWith('dibi.')) localStorage.removeItem(k); try { indexedDB.deleteDatabase('dibi-fotos'); } catch { } };   // al quitar el acceso no quedan precios en el equipo
  let vigilando = false; function vigilar(ya) { if (vigilando) return; vigilando = true; const ver = async () => { try { const p = await leerPerfil(); if (p) { const cambio = JSON.stringify(p) !== JSON.stringify(perfil); recordar(p); if (cambio) location.reload(); } else if (navigator.onLine) { const { data } = await sb.auth.getSession(); if (data.session) { await sb.auth.signOut({ scope: 'local' }); borrarLocal(); location.reload(); } else { const { data: d2, error } = await sb.auth.getSession(); if (!d2.session && !error) { recordar(null); location.reload(); } } } } catch { } }; if (ya) setTimeout(ver, 300); setInterval(() => document.visibilityState === 'visible' && ver(), 120000); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && ver()); }
  async function accion(d) {
    const { data: { session } } = await sb.auth.getSession(); let r; try { r = await (window.pedirNube || fetch)(URL_N + '/functions/v1/dibi-personal', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: LLAVE, ...(session ? { Authorization: 'Bearer ' + session.access_token } : {}) }, body: JSON.stringify(d) }); } catch { throw Object.assign(new Error('No hay conexión con la nube'), { listo: 1 }); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'No se pudo completar'), { listo: 1 }); return j;
  }

  // ---------------------------------------------------------------- datos
  const foto = (id, d) => ({ id, exists: !!d, data: () => d });
  const db = {
    mezclar: async (id, base, mio) => {
      const f = bien(await sb.from('dibi_carteles').select('datos').eq('id', id).maybeSingle()); let d = mio;
      if (f && base) { d = { ...f.datos }; for (const c of new Set([...Object.keys(base), ...Object.keys(mio)])) if (JSON.stringify(base[c]) !== JSON.stringify(mio[c])) { if (mio[c] === undefined) delete d[c]; else d[c] = mio[c]; } }
      bien(await sb.from('dibi_carteles').upsert({ id, datos: d, publicar: d.web !== 'no' })); return d;
    },
    collection: () => ({ onSnapshot(cb, mal) { const ver = async () => { try { const l = await todo(() => sb.from('dibi_carteles').select('id,datos').order('id')); cb({ docs: l.map(f => foto(f.id, f.datos)), metadata: { fromCache: false } }); } catch (e) { mal && mal(e); } }; ver(); setInterval(() => document.visibilityState === 'visible' && ver(), 45000); addEventListener('online', ver); } }),
    doc(ruta) {
      const [t, id] = ruta.split('/'); if (t === 'ajustes') return { get: async () => foto(id, bien(await sb.from('dibi_ajustes').select('datos').eq('id', 1).single()).datos), set: async d => { const f = bien(await sb.from('dibi_ajustes').update({ datos: d }).eq('id', 1).select('id')); if (!f.length) throw new Error('sin permiso'); } };
      return { set: async d => { bien(await sb.from('dibi_carteles').upsert({ id, datos: d, publicar: d.web !== 'no' })); }, delete: async () => { bien(await sb.from('dibi_carteles').delete().eq('id', id)); } };
    }
  };
  const assets = { async upload(b) { const e = { 'image/png': 'png', 'image/jpeg': 'jpg' }[b.type] || 'webp', id = `fotos/${crypto.randomUUID()}.${e}`; bien(await sb.storage.from('dibi').upload(id, b, { contentType: b.type || 'image/webp', cacheControl: '31536000' })); return { id }; } };
  return {
    ajustar: async c => { const d = { ...(bien(await sb.from('dibi_ajustes').select('datos').eq('id', 1).single()).datos || {}), ...c }, f = bien(await sb.from('dibi_ajustes').update({ datos: d }).eq('id', 1).select('id')); if (!f.length) throw new Error('sin permiso'); return d; },
    entrar, db, assets, accion, ofertas: 'https://avaldiviai.cl/o/', urlFoto: id => `${URL_N}/storage/v1/object/public/dibi/${id}`,
    productos: desde => todo(() => { let q = sb.from('dibi_productos').select('clave,codigo,barra,producto,formato,precio,normal,categoria,incluye,caja,pack_tipo,pack_un,foto,activo,actualizado').order('actualizado').order('clave'); if (desde) q = q.gt('actualizado', new Date(new Date(desde) - 120000).toISOString()); else q = q.eq('activo', true); return q; }),
    guardarProductos: async l => { bien(await sb.from('dibi_productos').upsert(l, { onConflict: 'clave' })); }, quitarProductos: async l => { bien(await sb.from('dibi_productos').update({ activo: false }).in('clave', l)); },
    catalogos: async () => bien(await sb.from('dibi_catalogos').select('id,nombre,datos').order('nombre')), guardarCatalogo: async g => { bien(await sb.from('dibi_catalogos').upsert(g)); }, quitarCatalogo: async id => { bien(await sb.from('dibi_catalogos').delete().eq('id', id)); },
    personal: async () => bien(await sb.from('dibi_personal').select('*').order('nombre')), registro: async () => bien(await sb.from('dibi_registro').select('cuando,nombre,accion,detalle').order('cuando', { ascending: false }).limit(60)),
    cambiarClave: async c => { if (c.length < 8) throw new Error('La clave debe tener al menos 8 caracteres'); const { error } = await sb.auth.updateUser({ password: c }); if (error) throw new Error(/different/i.test(error.message) ? 'La clave nueva debe ser distinta' : 'No se pudo cambiar la clave'); },
    salir: async () => { await sb.auth.signOut({ scope: 'local' }).catch(() => { }); borrarLocal(); location.href = location.pathname; }
  };
})();
