/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* Solo en avaldiviai.cl: instalación y modo sin internet. */
{
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  navigator.storage?.persist?.().catch(() => { });
  const b = document.getElementById('instalar'); let p;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); p = e; b.hidden = false; });
  b.onclick = async () => { if (!p) return; p.prompt(); await p.userChoice; p = null; b.hidden = true; };
  addEventListener('appinstalled', () => b.hidden = true);
}

/* Versión instalada, aviso de versión nueva y actualización con un toque. */
{
  const V = '2.10.0', $ = id => document.getElementById(id), aviso = $('verAviso'), msg = $('verMsg'), bu = $('verBuscar'), ba = $('verYa');
  let ultima = 0;
  const mayor = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
  document.querySelectorAll('.vista .pie').forEach(p => { const s = document.createElement('span'); s.className = 'ver'; s.textContent = `Versión ${V}`; p.append(document.createElement('br'), s); });
  async function buscar(aMano) {
    if (!aMano && Date.now() - ultima < 6e5) return; ultima = Date.now();
    if (aMano) { bu.disabled = true; msg.textContent = 'Buscando...'; }
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; const n = (await r.json()).version;
      if (mayor(n, V)) { aviso.hidden = false; $('verTxt').textContent = `Hay una versión nueva: ${n}`; ba.hidden = false; msg.textContent = `Tienes la ${V} y ya está la ${n}.`; }
      else { aviso.hidden = true; ba.hidden = true; if (aMano) msg.textContent = 'Tienes la versión más nueva.'; }
    } catch { if (aMano) msg.textContent = 'No se pudo revisar. Conéctate a internet y prueba otra vez.'; }
    bu.disabled = false;
  }
  async function actualizar() {
    for (const b of [ba, $('verAhora')]) { b.disabled = true; b.textContent = 'Actualizando...'; }
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) { const listo = new Promise(ok => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true })); await reg.update(); if (reg.installing || reg.waiting) await Promise.race([listo, new Promise(ok => setTimeout(ok, 25000))]); }
    } catch { }
    location.reload();
  }
  bu.onclick = () => buscar(true); ba.onclick = $('verAhora').onclick = actualizar;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) buscar(); }); addEventListener('online', () => buscar()); setTimeout(buscar, 3000);
  try { const a = localStorage.cartelesVersion; if (a && a !== V) msg.textContent = `Actualizada de la ${a} a la ${V}.`; localStorage.cartelesVersion = V; } catch { }
}
