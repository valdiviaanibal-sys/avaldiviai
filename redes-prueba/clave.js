'use strict';
/* Clave maestra. Los datos se cifran con una llave al azar (AES-GCM 256). Esa llave se guarda
   envuelta dos veces: con la clave de la persona y con el código de recuperación (PBKDF2).
   La clave nunca se guarda ni se envía. */
const ITER = 600000, enc = new TextEncoder(), dec = new TextDecoder();
let DEK = null, reg = null; // llave abierta en memoria / registro 'llave' guardado
const azar = n => crypto.getRandomValues(new Uint8Array(n));
const b64 = u => { let s = ''; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const normCod = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
const nuevoCod = () => [...azar(20)].map(x => '0123456789ABCDEFGHJKMNPQRSTVWXYZ'[x & 31]).join('').replace(/(.{4})(?=.)/g, '$1-');
async function kek(secreto, salt, iter) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secreto.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, { name: 'AES-GCM', length: 256 }, false, ['wrapKey', 'unwrapKey']);
}
async function envolver(llave, secreto) { const salt = azar(16), iv = azar(12), w = await crypto.subtle.wrapKey('raw', llave, await kek(secreto, salt, ITER), { name: 'AES-GCM', iv }); return { salt: b64(salt), iv: b64(iv), w: b64(w), it: ITER }; }
async function desenvolver(e, secreto, ext = false) { return crypto.subtle.unwrapKey('raw', u8(e.w), await kek(secreto, u8(e.salt), Math.min(e.it, 5e6)), { name: 'AES-GCM', iv: u8(e.iv) }, 'AES-GCM', ext, ['encrypt', 'decrypt']); }
async function cifrar(o, k = DEK) { if (!k) throw new Error('bloqueada'); const iv = azar(12); return { id: o.id, x: 1, iv, c: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(o))) }; }
async function descifrar(r, k = DEK) { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, k, r.c))); }

// Clave de administrador (segunda clave) para funciones intrusivas. Verifica sin guardar la clave.
let adminUnlocked = false;
async function kdfAES(pass, salt, iter) { const k = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
async function adminSet(pass) { const salt = azar(16), iv = azar(12), k = await kdfAES(pass, salt, ITER); const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode('ok')); return { salt: b64(salt), iv: b64(iv), c: b64(c), it: ITER }; }
async function adminOk(v, pass) { try { const k = await kdfAES(pass, u8(v.salt), Math.min(v.it, 5e6)); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(v.iv) }, k, u8(v.c))) === 'ok'; } catch (e) { return false; } }

/* ---------- Pantallas ---------- */
const heroAuth = sub => `<div class="auth-hero"><div class="net"></div><div class="glow"></div><div class="z"><div class="badge">${typeof MARCA === 'string' ? MARCA : ''}</div><h1 class="auth-h">Maletín de Redes</h1><p class="auth-sub">${sub}</p></div></div>`;
const sinMenu = t => { delete document.documentElement.dataset.auth; $('#tit').textContent = t; $('#top').innerHTML = `<span class="vv">v${VERSION}</span>`; pintaNueva(); $('#nav').innerHTML = ''; $('nav').hidden = true; $('#est').textContent = ''; scrollTo(0, 0); };
const campo = (id, l, ac) => `<label for="${id}">${l}</label><input id="${id}" type="password" autocomplete="${ac}" autocapitalize="off" spellcheck="false" required>`;
const ver = '<label style="display:flex;gap:12px;align-items:center;font-weight:500"><input type="checkbox" data-c="ver">Mostrar lo que escribo</label>';
const usuario = '<input type="text" name="username" autocomplete="username" value="Clave maestra" hidden>';
const malo = '<p class="n3" id="mal" role="alert"></p>';
const pieAuth = () => `<div class="auth-pie"><span>Versión ${VERSION}</span><button data-a="actEntrada" id="actE">${NUEVAV ? 'Instalar versión nueva' : 'Buscar actualización'}</button></div>`;
function vCrear(hay) {
  sinMenu('Crea tu clave maestra'); document.documentElement.dataset.auth = '1';
  m.innerHTML = `<div class="auth">${heroAuth('Protege los datos de tus clientes')}<div class="auth-card"><h2>${hay ? 'Protege tus datos' : 'Crea tu clave maestra'}</h2><p class="mut ch">${hay ? 'Tus datos actuales se conservan y quedan cifrados con esta clave.' : 'Protege las fichas, firmas y escaneos de tus clientes en este equipo.'}</p>
  <form data-form="crear">${usuario}${campo('p1', 'Clave maestra', 'new-password')}<p class="mut ch">Mínimo 10 caracteres. Sirve una frase corta que recuerdes, distinta de tus otras claves.</p>${campo('p2', 'Repite la clave', 'new-password')}${ver}${malo}<button class="b p w">Crear clave y entrar</button></form></div>${pieAuth()}</div>`;
}
function vEntrar() {
  sinMenu('Maletín de Redes'); document.documentElement.dataset.auth = '1';
  m.innerHTML = `<div class="auth">${heroAuth('Herramientas de red y seguridad')}<div class="auth-card"><h2>Hola de nuevo</h2><p class="mut ch">Escribe tu clave maestra. Tiene 10 caracteres o más: no es el PIN ni la clave de administrador.</p><form data-form="entrar">${usuario}${campo('p1', 'Clave maestra', 'current-password')}${ver}${malo}<button class="b p w">Entrar</button></form><button class="b auth-link" data-a="olvide">Olvidé mi clave</button></div>${pieAuth()}</div>`;
}
function vRecuperar() {
  sinMenu('Recuperar acceso'); document.documentElement.dataset.auth = '1';
  m.innerHTML = `<div class="auth">${heroAuth('Recuperar acceso')}<div class="auth-card"><form data-form="recuperar">${usuario}<label for="cod">Código de recuperación</label><input id="cod" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" required>${campo('p1', 'Clave nueva', 'new-password')}${campo('p2', 'Repite la clave nueva', 'new-password')}${ver}${malo}<button class="b p w">Cambiar clave y entrar</button></form>
  <button class="b auth-link" data-a="volverE">Volver</button>
  <h2>Sin clave ni código</h2><p>Los datos de este equipo no se pueden recuperar. Puedes borrarlos, empezar de cero y restaurar un respaldo si recuerdas la clave con que lo hiciste.</p>
  <label for="bor">Escribe BORRAR para confirmar</label><input id="bor" autocomplete="off" autocapitalize="characters"><p><button class="b d" data-a="deCero">Borrar todo en este equipo</button></p></div></div>`;
}
function vCodigo(c) {
  sinMenu('Guarda este código');
  m.innerHTML = `<p>Es la única forma de entrar si olvidas tu clave. No se vuelve a mostrar.</p>${cmdHtml(c)}<p class="mut ch">Anótalo en papel o en tu gestor de contraseñas, no en este celular sin protección.</p>
  <label style="display:flex;gap:12px;align-items:center"><input type="checkbox" id="okc">Ya lo guardé en un lugar seguro</label><button class="b p w" data-a="codOk">Continuar</button>`;
}
const otpHtml = () => `<div class="otp">${Array.from({length:6},(_,i)=>`<input class="otp-b" inputmode="numeric" autocomplete="one-time-code" maxlength="1" aria-label="Dígito ${i+1}">`).join('')}</div>`;
const otpVal = sel => [...document.querySelectorAll(sel + ' .otp-b')].map(x => x.value).join('');
const ajClave = () => `<h2>Clave maestra</h2><label for="blo">Bloquear si no uso la app durante</label><select id="blo" data-c="bloqueo">${[5, 15, 30, 60].map(x => `<option value="${x}"${x === D.conf.bloqueo ? ' selected' : ''}>${x} minutos</option>`).join('')}</select>
  <p><button class="b w" data-a="bloquear">Bloquear ahora</button></p>
  <details class="nota"><summary><b>Cambiar clave o código</b></summary><form data-form="cambiar">${usuario}${campo('p0', 'Clave actual', 'current-password')}<label for="p1">Clave nueva</label><input id="p1" type="password" autocomplete="new-password"><label for="p2">Repite la clave nueva</label><input id="p2" type="password" autocomplete="new-password">${ver}${malo}<button class="b p w" value="clave">Cambiar clave</button><p><button class="b w" value="codigo">Crear un código de recuperación nuevo</button></p></form></details>
  <h2>Modo administrador</h2>${D.conf.admin ? `<p class="ver0">Activado.${adminUnlocked ? ' Desbloqueado en esta sesión.' : ''} La revisión profunda queda solo para quien tenga esta clave.</p><details class="nota"><summary><b>Quitar modo administrador</b></summary><form data-form="adminoff"><label for="aq">Clave de administrador</label><input id="aq" type="password" autocomplete="one-time-code">${malo}<button class="b d w">Quitar</button></form></details>` : `<p class="mut">Pon una segunda clave para que solo tú actives la revisión profunda. Útil si otro técnico usa la app con la clave maestra.</p><details class="nota"><summary><b>Activar modo administrador</b></summary><form data-form="adminset"><label for="aa1">Clave de administrador</label><input id="aa1" type="password" autocomplete="one-time-code"><label for="aa2">Repite la clave</label><input id="aa2" type="password" autocomplete="one-time-code">${malo}<button class="b p w">Activar</button></form></details>`}
  <h2>PIN de acceso rápido</h2>${D.conf.pin ? `<p class="ver0">Activado. Tras el bloqueo por inactividad entras con 6 dígitos. Al cerrar la app o errar 3 veces, pide la clave maestra.</p><p><button class="b d" data-a="pinoff">Quitar PIN</button></p>` : `<p class="mut">Un PIN de 6 dígitos para re-entrar rápido tras el bloqueo. No reemplaza tu clave maestra: al cerrar la app o errar el PIN 3 veces, pide la clave.</p><form data-form="pinset">${otpHtml()}${malo}<button class="b p w">Activar PIN</button></form>`}`;

/* ---------- Entrar, crear y bloquear ---------- */
let canal; try { canal = new BroadcastChannel('maletin-redes'); canal.onmessage = () => location.reload(); } catch (e) {}
const val = id => $('#' + id)?.value || '';
const validar = () => val('p1').length < 10 ? 'La clave debe tener al menos 10 caracteres.' : /^(.)\1+$|^0?123456789/.test(val('p1')) ? 'Esa clave es muy fácil de adivinar.' : val('p1') !== val('p2') ? 'Las claves no coinciden.' : '';
async function cargarTodo() {
  let malas = 0; const abre = async (s, r) => { if (r.x) return descifrar(r); const c = await cifrar(r); await tx(t => t.objectStore(s).put(c)); return r; };
  for (const s of ['clientes', 'trabajos']) for (const r of await leer(s)) try { const o = await abre(s, r); D[s].set(o.id, o); } catch (e) { malas++; }
  const c = (await leer('conf')).find(x => x.id === 'conf'); if (c) try { Object.assign(D.conf, await abre('conf', c)); } catch (e) { malas++; }
  if (malas) setTimeout(aviso, 300, `${malas} fichas no se pudieron abrir. No se borraron.`);
  $('nav').hidden = false; activo(); retomar(); retomarAf();
}
const guardaReg = r => tx(t => t.objectStore('conf').put(r));
let fallos = 0, hasta = 0; try { [fallos, hasta] = JSON.parse(localStorage.getItem('mrp-f') || '[0,0]'); } catch (e) {}
const anota = (f, h) => { fallos = f; hasta = h; try { localStorage.setItem('mrp-f', JSON.stringify([f, h])); } catch (e) {} };
const FORM = {
  async adminset() {
    const a = $('#aa1').value, b2 = $('#aa2').value;
    if (a.length < 6) return 'La clave de administrador debe tener al menos 6 caracteres.';
    if (a !== b2) return 'Las claves no coinciden.';
    D.conf.admin = await adminSet(a); adminUnlocked = true; await conf(); pintar();
  },
  async adminoff() {
    if (!await adminOk(D.conf.admin, $('#aq').value)) return 'Clave de administrador incorrecta.';
    delete D.conf.admin; adminUnlocked = false; await conf(); pintar();
  },
  async crear() {
    const v = validar(); if (v) return v;
    const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']), cod = nuevoCod();
    const r = { id: 'llave', v: 1, clave: await envolver(k, val('p1')), cod: await envolver(k, normCod(cod)) }, sal = [];
    // Todo o nada: los datos existentes y la llave se guardan en una sola operación
    for (const s of ['clientes', 'trabajos', 'conf']) for (const o of await leer(s)) sal.push([s, await cifrar(o, k)]);
    await tx(t => { sal.forEach(([s, o]) => t.objectStore(s).put(o)); t.objectStore('conf').put(r); });
    DEK = await desenvolver(r.clave, val('p1')); reg = r; canal?.postMessage(1); await cargarTodo(); vCodigo(cod);
  },
  async entrar() {
    const i = $('#p1'), p = i.value; let auto = false; try { auto = i.matches(':autofill'); } catch (e) {}
    // Más corta que el mínimo: no puede ser la clave maestra, así que no gasta un intento
    if (p.length < 10) { i.value = ''; return `Esa no es la clave maestra: tiene ${p.length} caracteres y la maestra tiene 10 o más. ${auto ? 'La rellenó el navegador. ' : ''}Escríbela tú con "Mostrar lo que escribo" activado.`; }
    const f = hasta - Date.now(); if (f > 0) return `Demasiados intentos. Espera ${Math.ceil(f / 1000)} segundos.`;
    // El teclado a veces agrega un espacio al final
    for (const x of new Set([p, p.trim()])) if (!DEK) try { DEK = await desenvolver(reg.clave, x); } catch (e) {}
    if (!DEK) { anota(fallos + 1, fallos >= 4 ? Date.now() + Math.min(300, 30 * 2 ** (fallos - 4)) * 1000 : 0); return auto ? 'Clave incorrecta. La rellenó el navegador: bórrala y escríbela tú.' : 'Clave incorrecta.'; }
    anota(0, 0); await cargarTodo(); pintar();
  },
  async recuperar() {
    const v = validar(); if (v) return v; let k;
    try { k = await desenvolver(reg.cod, normCod(val('cod')), true); } catch (e) { return 'Ese código no es correcto.'; }
    const r = { ...reg, clave: await envolver(k, val('p1')) }; await guardaReg(r); reg = r; DEK = await desenvolver(r.clave, val('p1')); anota(0, 0); await cargarTodo(); pintar(); aviso('Clave cambiada.');
  },
  async cambiar(q) {
    if (q === 'clave') { const v = validar(); if (v) return v; }
    let k; try { k = await desenvolver(reg.clave, val('p0'), true); } catch (e) { return 'La clave actual no es correcta.'; }
    if (q === 'clave') { const r = { ...reg, clave: await envolver(k, val('p1')) }; await guardaReg(r); reg = r; pintar(); aviso('Clave cambiada. Tus respaldos anteriores siguen usando la clave antigua.'); }
    else { const c = nuevoCod(), r = { ...reg, cod: await envolver(k, normCod(c)) }; await guardaReg(r); reg = r; vCodigo(c); }
  },
  async pinset() {
    const pin = otpVal('[data-form=pinset]');
    if (!/^[0-9]{6}$/.test(pin)) return 'El PIN debe ser de 6 dígitos.';
    D.conf.pin = await adminSet(pin); await conf(); pintar(); aviso('PIN de acceso rápido activado.');
  },
  async pinentry() {
    const pin = otpVal('#pinlock');
    if (pin.length < 6) return 'Faltan dígitos.';
    if (await adminOk(D.conf.pin, pin)) { quitaSoft(); activo(); return; }
    pinMal++;
    document.querySelectorAll('#pinlock .otp-b').forEach(x => x.value = '');
    $('#pinlock .otp-b')?.focus();
    if (pinMal >= 3) { quitaSoft(); await bloquear(); return; }
    return `PIN incorrecto. Intento ${pinMal} de 3.`;
  },
  async resp() { let k; const s = val('pr'); for (const [e, x] of [[RESP.clave, s], [RESP.cod, normCod(s)]]) try { k = await desenvolver(e, x); break; } catch (e) {} if (!k) return 'Esa clave no abre el respaldo.'; return restaurar(await descifrar({ iv: u8(RESP.iv), c: u8(RESP.c) }, k)); }
};
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, b = f.querySelectorAll('button'), mal = f.querySelector('#mal'); if (!f.dataset.form || f.dataset.o) return;
  f.dataset.o = 1; b.forEach(x => x.disabled = true); mal.textContent = ''; const t = b[0].textContent; b[0].textContent = 'Un momento…';
  let r; try { r = await FORM[f.dataset.form](e.submitter?.value); } catch (x) { console.error(x); r = 'No se pudo completar. No se perdió nada; intenta de nuevo.'; }
  if (f.isConnected) { delete f.dataset.o; b.forEach(x => x.disabled = false); b[0].textContent = t; if (r) { mal.textContent = r; mal.scrollIntoView({ block: 'center' }); } }
});
document.addEventListener('input', e => { const b = e.target; if (!b.classList || !b.classList.contains('otp-b')) return; b.value = (b.value.match(/[0-9]/g) || []).join('').slice(0, 1); if (b.value && b.nextElementSibling) b.nextElementSibling.focus(); const box = b.closest('.otp'), f = b.closest('form'); if (box && f && f.dataset.form === 'pinentry' && [...box.querySelectorAll('.otp-b')].every(x => x.value)) f.requestSubmit(); });
document.addEventListener('keydown', e => { const b = e.target; if (!b.classList || !b.classList.contains('otp-b')) return; if (e.key === 'Backspace' && !b.value && b.previousElementSibling) { e.preventDefault(); b.previousElementSibling.focus(); b.previousElementSibling.value = ''; } });
document.addEventListener('paste', e => { const b = e.target; if (!b.classList || !b.classList.contains('otp-b')) return; const d = (e.clipboardData.getData('text').match(/[0-9]/g) || []); if (!d.length) return; e.preventDefault(); const bs = [...b.closest('.otp').querySelectorAll('.otp-b')]; let i = bs.indexOf(b); d.forEach(n => { if (bs[i]) bs[i].value = n, i++; }); (bs[Math.min(i, 5)]).focus(); const f = b.closest('form'); if (f && f.dataset.form === 'pinentry' && bs.every(x => x.value)) f.requestSubmit(); });
let ultimo = Date.now(); const activo = () => ultimo = Date.now();
for (const x of ['pointerdown', 'keydown', 'input']) addEventListener(x, () => { if (!vencido()) activo(); }, true);
const vencido = () => DEK && Date.now() - ultimo > D.conf.bloqueo * 6e4;
async function bloquear() {
  if (!DEK) return; await vaciar(); await cola; DEK = null; D.clientes.clear(); D.trabajos.clear(); Object.assign(D.conf, structuredClone(CONF0)); AUTO = EXPO = AFU = ENL = null; olvidaHue(); ULT = NUEVA = PDFL = PRUEBA = null; ctx = null; adminUnlocked = false; filtro = busca = ''; tab = {}; RESP = null; $('#aviso').textContent = ''; vEntrar();
}
let SOFT = false, pinMal = 0;
function softLock() {
  if (SOFT || !DEK) return; SOFT = true; vaciar();
  const el = $('#pinlock');
  el.innerHTML = `<div class="plk-card"><div class="badge plk-badge">${typeof MARCA === 'string' ? MARCA : ''}</div><h2>Ingresa tu PIN</h2><p class="mut">Acceso rápido. Para cerrar sesión, usa tu clave maestra.</p><form data-form="pinentry">${otpHtml()}${malo}<button class="b p w" hidden>Entrar</button></form><button class="b w" data-a="salirPin">Usar clave maestra</button></div>`;
  el.hidden = false; setTimeout(() => el.querySelector('.otp-b')?.focus(), 60);
}
function quitaSoft() { SOFT = false; pinMal = 0; const el = $('#pinlock'); el.hidden = true; el.innerHTML = ''; }
function lockNow() { if (!DEK) return; if (D.conf.pin) softLock(); else bloquear(); }
setInterval(() => vencido() && lockNow(), 10000);
document.addEventListener('visibilitychange', () => !document.hidden && vencido() && lockNow());
