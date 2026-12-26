{
  const visor = document.getElementById('visor'), foto = visor.querySelector('img');
  document.addEventListener('click', async ev => {
    const v = ev.target.closest('.ver');
    if (v) { const i = v.querySelector('img'); foto.src = i.currentSrc || i.src; foto.alt = i.alt; visor.showModal(); return; }
    if (ev.target === visor || ev.target.closest('.cerrar')) return visor.close();
    const c = ev.target.closest('[data-compartir]'); if (!c) return;
    const url = c.dataset.compartir, texto = c.textContent;
    const avisa = t => { c.textContent = t; setTimeout(() => { c.textContent = texto; }, 3000); };
    if (navigator.share) { try { await navigator.share({ title: c.dataset.titulo, url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); avisa('Enlace copiado'); } catch { avisa(url); }
  });
}
