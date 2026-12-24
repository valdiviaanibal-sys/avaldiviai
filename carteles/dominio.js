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
