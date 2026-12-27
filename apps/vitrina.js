/* Vitrina de avaldiviai.cl · © 2026 Anibal Valdivia. Animaciones: GSAP 3.15.1 (viaja con la página). */
{
  const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- letra grande ----------
     Algunos teléfonos agrandan la letra sin agrandar las cajas. Se mide cuánto y se guarda en --zt:
     los dibujos y títulos lo compensan; los textos de lectura conservan el tamaño que la persona eligió. */
  const medir = () => {
    const s = document.createElement('span'); s.textContent = 'HHHHHHHHHH'; s.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;font:400 100px monospace;letter-spacing:0';
    document.body.append(s); const c = document.createElement('canvas').getContext('2d'); c.font = '400 100px monospace';
    let z = s.offsetWidth / c.measureText(s.textContent).width; s.remove(); if (!(z > .5 && z < 4)) z = 1; z = Math.round(z * 100) / 100;
    document.documentElement.style.setProperty('--zt', z); document.documentElement.classList.toggle('grande', z > 1.12); return z;
  };
  medir(); addEventListener('resize', medir); addEventListener('load', medir); document.fonts?.ready.then(medir); [400, 1500].forEach(t => setTimeout(medir, t));

  /* ---------- pantallas ampliadas, compartir y flechas ---------- */
  const visor = $('#visor'), foto = visor.querySelector('img');
  document.addEventListener('click', async ev => {
    const v = ev.target.closest('.ver');
    if (v) { const i = v.querySelector('img'); foto.src = i.currentSrc || i.src; foto.alt = i.alt; visor.showModal(); return; }
    if (ev.target === visor || ev.target.closest('.cerrar')) return visor.close();
    const m = ev.target.closest('[data-mueve]');
    if (m) { const t = $('.tira'); t.scrollBy({ left: m.dataset.mueve * (t.querySelector('figure').offsetWidth + 28), behavior: 'smooth' }); return; }
    const p = ev.target.closest('[data-app]');
    if (p) { $$('[name=app]').forEach(i => { if (i.value === p.dataset.app) i.checked = true; }); escribir(); return; }
    const c = ev.target.closest('[data-compartir]'); if (!c) return;
    const url = c.dataset.compartir, texto = c.dataset.t ||= c.textContent;
    const avisa = t => { c.textContent = t; setTimeout(() => { c.textContent = texto; }, 3000); };
    if (navigator.share) { try { await navigator.share({ title: c.dataset.titulo, url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); avisa('Enlace copiado'); } catch { avisa(url); }
  });

  /* ---------- mensaje por WhatsApp ---------- */
  const enviar = $('#enviar'), WA = enviar.href.split('?')[0], junta = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l.at(-1);
  function escribir() {
    const nom = $('#f-nom').value.trim(), neg = $('#f-neg').value.trim(), msg = $('#f-msg').value.trim();
    const apps = $$('[name=app]:checked').map(i => i.value), hora = $('[name=hora]:checked').value;
    const t = [`Hola Anibal${nom ? `, soy ${nom}` : ''}. Vi tus apps en avaldiviai.cl.`, neg && `Mi negocio: ${neg}.`, `Quiero una demostración${apps.length ? ' de ' + junta(apps) : ''}.`, msg, `Me puedes responder ${hora}.`].filter(Boolean).join('\n');
    $('#burb').textContent = t; enviar.href = WA + '?text=' + encodeURIComponent(t); if (nom) $('#err').textContent = '';
  }
  $('#fm').addEventListener('input', escribir); $('#fm').addEventListener('submit', e => { e.preventDefault(); enviar.click(); });
  enviar.addEventListener('click', e => { if (!$('#f-nom').value.trim()) { e.preventDefault(); $('#err').textContent = 'Escribe tu nombre para saber quién eres.'; $('#f-nom').focus(); } });
  addEventListener('pageshow', escribir);

  /* ---------- videos ---------- */
  $$('.vid').forEach(v => { const m = v.querySelector('video'); m.controls = false; v.querySelector('.play').onclick = () => m.play().catch(() => { }); m.addEventListener('play', () => { v.classList.add('on'); m.controls = true; $$('video').forEach(o => { if (o !== m) o.pause(); }); }); m.addEventListener('ended', () => { v.classList.remove('on'); m.controls = false; m.load(); }); });
  const hitos = $$('[data-seg]'), pelicula = $('.accion video');
  if (pelicula) {
    pelicula.addEventListener('timeupdate', () => { let k = -1; hitos.forEach((b, i) => { if (pelicula.currentTime + .05 >= b.dataset.seg) k = i; }); hitos.forEach((b, i) => b.classList.toggle('on', i === k && !pelicula.paused)); });
    hitos.forEach(b => { b.onclick = () => { const ir = () => { pelicula.currentTime = +b.dataset.seg; }; if (pelicula.readyState) ir(); else pelicula.addEventListener('loadedmetadata', ir, { once: true }); pelicula.play().catch(() => { }); if (innerWidth < 860) $('.accion .vid').scrollIntoView({ block: 'center' }); }; });
  }
  const cine = $('#cine');
  if (cine) { const m = cine.querySelector('video'); $('#abreVideo').onclick = () => { cine.showModal(); m.currentTime = 0; m.play().catch(() => { }); }; cine.addEventListener('click', e => { if (e.target === cine || e.target.closest('.cerrar')) cine.close(); }); cine.addEventListener('close', () => m.pause()); }

  /* ---------- botón flotante ---------- */
  const fl = $('.flota'), ve = new Set(), io = new IntersectionObserver(l => { l.forEach(x => ve[x.isIntersecting ? 'add' : 'delete'](x.target)); fl.classList.toggle('no', ve.size > 0); });
  [$('.top'), $('.hero') || $('.cab .acc'), $('.prueba'), $('.accion'), $('#mensaje')].forEach(x => x && io.observe(x));

  /* ---------- marcadores del libro ---------- */
  const caps = $$('.cap'), mar = $('.marcas');
  if (mar) {
    const base = () => $('.hero').offsetHeight + $('.top').offsetHeight, inicioDe = i => base() + caps.slice(0, i).reduce((a, c) => a + c.offsetHeight, 0);
    const ver = () => { const y = scrollY + innerHeight / 2; let k = -1; caps.forEach((c, i) => { if (y >= inicioDe(i)) k = i; }); [...mar.children].forEach((a, i) => { a.classList.toggle('on', i === k); i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); mar.classList.toggle('no', k < 0 || $('#mensaje').getBoundingClientRect().top < innerHeight * .6); };
    /* las páginas se apilan: se calcula el lugar real de cada una */
    mar.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); scrollTo({ top: inicioDe([...mar.children].indexOf(a)) }); });
    addEventListener('scroll', ver, { passive: true }); addEventListener('resize', ver); ver();
  }

  /* ---------- movimiento ---------- */
  if (window.gsap && window.ScrollTrigger && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.registerPlugin(ScrollTrigger); gsap.defaults({ ease: 'power3.out', duration: .5 });
    const miles = new Intl.NumberFormat('es-CL'), kilos = new Intl.NumberFormat('es-CL', { minimumFractionDigits: 3 });
    const cuenta = (el, a, b, d = .6, f = v => miles.format(Math.round(v))) => { const o = { v: a }; return gsap.to(o, { v: b, duration: d, ease: 'power2.out', onUpdate: () => { el.textContent = f(o.v); }, onStart: () => { el.textContent = f(a); } }); };

    const u = () => ($('.lz')?.clientWidth || 300) / 30;
    const ESC = {
      rumbo(q) {
        const ruta = q('.ruta')[0], L = ruta.getTotalLength(), cam = q('.cam')[0], o = { t: 0 }, em = cam.parentElement, tl = gsap.timeline();
        const poner = () => { const p = ruta.getPointAtLength(L * o.t), k = em.clientWidth / 300; gsap.set(cam, { x: (p.x - 196) * k, y: (p.y - 131.5) * k }); ruta.style.strokeDashoffset = L * (1 - o.t); };
        ruta.style.strokeDasharray = L; const [n, m] = q('[data-n]'), barra = q('.bar i');
        /* cada parada: fracción de la ruta donde el camión pasa más cerca */
        const cerca = (x, y) => { let b = 0, d = 1e9; for (let i = 0; i <= 200; i++) { const p = ruta.getPointAtLength(L * i / 200), e = (p.x - x) ** 2 + (p.y - y) ** 2; if (e < d) { d = e; b = i / 200; } } return b; };
        const P = [[52, 62, 46940], [150, 46, 102680], [236, 92, 102680], [196, 158, 134420]]; let antes = 0, t0 = 0;
        tl.set(q('.par span'), { autoAlpha: 0 }, 0).set(q('.par i'), { scale: .45 }, 0).set(barra, { scaleX: 0 }, 0).set(q('.ok'), { autoAlpha: 0 }, 0).call(() => { n.textContent = '0'; m.textContent = '0'; }, null, 0).add(gsap.set(o, { t: 0, onComplete: poner }), 0);
        P.forEach(([x, y, v], i) => { const f = i === 3 ? 1 : cerca(x, y), par = q('.par')[i];
          tl.to(o, { t: f, duration: Math.max(.5, (f - t0) * 2.6), ease: 'power1.inOut', onUpdate: poner }).to(par.children[0], { scale: 1, duration: .35, ease: 'back.out(3)' }).fromTo(par.children[1], { autoAlpha: 0, y: 10, scale: .8 }, { autoAlpha: 1, y: 0, scale: 1, duration: .35 }, '<');
          if (v !== antes) tl.add(cuenta(n, antes, v, .45), '<').add(cuenta(m, antes / 1600, v / 1600, .45), '<').to(barra, { scaleX: v / 134420, duration: .45 }, '<'); antes = v; t0 = f; });
        return tl.to(q('.ok'), { autoAlpha: 1, duration: .3 });
      },
      catalogo(q) {
        const tl = gsap.timeline(), n = q('[data-n]')[0], S = [0, 8280, 23760, 50040];
        tl.set([...q('.mas'), ...q('.glo'), ...q('.quien')], { autoAlpha: 0 }).call(() => { n.textContent = '0'; }).from(q('.tel'), { y: 60, autoAlpha: 0 }).from(q('.prod'), { x: -30, autoAlpha: 0, stagger: .08 }, '<.15');
        q('.prod').forEach((p, i) => tl.to(p, { scale: .95, duration: .12, yoyo: true, repeat: 1 }, '+=.25').fromTo(q('.mas')[i], { autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: .35, ease: 'back.out(3)' }, '<.1').add(cuenta(n, S[i], S[i + 1], .35), '<'));
        return tl.to(q('.carro'), { scale: .94, duration: .14, yoyo: true, repeat: 1 }, '+=.3').to(q('.quien'), { autoAlpha: 1, duration: .25 }).fromTo(q('.glo')[0], { autoAlpha: 0, x: -90, scale: .7, transformOrigin: '0 100%' }, { autoAlpha: 1, x: 0, scale: 1, ease: 'back.out(1.5)' }, '<').fromTo(q('.mio'), { autoAlpha: 0, y: 24, scale: .8, transformOrigin: '100% 100%' }, { autoAlpha: 1, y: 0, scale: 1, ease: 'back.out(1.5)' }, '+=.6');
      },
      pos(q) {
        const tl = gsap.timeline(), n = q('[data-n]')[0], S = [0, 1990, 3980, 6843, 9331, 10221], T = q('.ti.si'), li = q('.li');
        tl.set([...li, ...q('.pago')], { autoAlpha: 0 }).call(() => { n.textContent = '0'; }).from(q('.caja'), { y: 50, autoAlpha: 0 }).from(q('.papel'), { yPercent: -30, autoAlpha: 0 }, '<.1').set(T, { boxShadow: '0 0 0 0px #ffb25a' }, 0);
        T.forEach((t, i) => tl.to(t, { scale: .9, duration: .1, yoyo: true, repeat: 1 }, '+=.18').to(t, { boxShadow: `0 0 0 ${u() / 4}px #ffb25a`, duration: .15 }, '<').fromTo(li[i], { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: .3 }, '<.08').add(cuenta(n, S[i], S[i + 1], .25), '<'));
        return tl.fromTo(q('.tot b'), { scale: 1 }, { scale: 1.12, duration: .16, yoyo: true, repeat: 1, transformOrigin: '100% 50%' }, '+=.2').fromTo(q('.pago'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, stagger: .3, duration: .3 });
      },
      agroscan(q) {
        const tl = gsap.timeline(), car = q('.carton'), kg = q('.kg'), tot = q('.esc-kg')[0], bar = q('.bar i'), v = q('.visto'), pn = q('.pn')[0];
        const C = [['Costillar de cerdo', '9,70', 805.38, 815.08], ['Pechuga de pollo', '12,35', 815.08, 827.43], ['Trutro entero', '8,90', 827.43, 836.33]];
        tl.set(v, { autoAlpha: 0 }).set(q('.laser'), { autoAlpha: 0 }).set(q('.ok'), { autoAlpha: 0 }).set(bar, { scaleX: .55 }).call(() => { tot.textContent = '805,380'; });
        C.forEach(([p, k, a, b], i) => {
          tl.call(() => { pn.textContent = p; kg.forEach(e => { e.textContent = k; }); }).set(v, { autoAlpha: 0 }).fromTo(car, { xPercent: 130, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: .55 })
            .fromTo(q('.laser'), { autoAlpha: 1, y: -4.5 * u() }, { y: 1.5 * u(), duration: .32, ease: 'none', yoyo: true, repeat: 1 }).set(q('.laser'), { autoAlpha: 0 })
            .fromTo(v, { autoAlpha: 0, scale: .6, y: 16 }, { autoAlpha: 1, scale: 1, y: 0, duration: .35, ease: 'back.out(2)' }).add(cuenta(tot, a, b, .4, x => kilos.format(x)), '<').to(bar, { scaleX: [.7, .86, 1][i], duration: .4 }, '<');
          if (i < 2) tl.to(car, { xPercent: -130, autoAlpha: 0, duration: .4, ease: 'power2.in' }, '+=.35');
        });
        return tl.fromTo(q('.ok'), { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: .35 });
      },
      carteleria(q) {
        const tl = gsap.timeline(), P = q('.pst'), z = P[0].parentElement;
        P.forEach((p, i) => { const cx = z.clientWidth / 2 - (p.offsetLeft + p.offsetWidth / 2), cy = z.clientHeight / 2 - (p.offsetTop + p.offsetHeight / 2);
          tl.set(p, { zIndex: i + 1 }, 0).fromTo(p, { x: cx, y: cy + z.clientHeight * .7, scale: 1.9, rotation: i % 2 ? 9 : -9, autoAlpha: 0 }, { y: cy, rotation: 0, autoAlpha: 1, duration: .45 }, i * .85).to(p, { x: 0, y: 0, scale: 1, duration: .5, ease: 'power3.inOut' }, i * .85 + .7); });
        return tl;
      },
      etiquetas(q) {
        const tl = gsap.timeline(), dec = new Intl.NumberFormat('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), F = q('.rf b'), V = [[509, 'kcal', 0], [24.2, 'g', 1], [14.7, 'g', 1], [311, 'mg', 0]], S = q('.se');
        tl.set(S, { autoAlpha: 0 }).call(() => F.forEach((f, i) => { f.textContent = '0 ' + V[i][1]; })).from(q('.rec'), { x: -60, autoAlpha: 0 }).from(q('.ri'), { x: -24, autoAlpha: 0, stagger: .14, duration: .3 }, '-=.2').from(q('.rot'), { y: 50, autoAlpha: 0 }, '-=.1');
        F.forEach((f, i) => tl.add(cuenta(f, 0, V[i][0], .5, v => (V[i][2] ? dec.format(v) : miles.format(Math.round(v))) + ' ' + V[i][1]), i ? '<.18' : '<.3'));
        S.forEach((s, i) => tl.fromTo(s, { autoAlpha: 0, scale: 2.1, rotation: [-14, 8, 12][i] }, { autoAlpha: 1, scale: 1, rotation: 0, duration: .32, ease: 'power4.in' }, i ? '+=.16' : '+=.25').fromTo(q('.rot,.rec'), { y: 0 }, { keyframes: { y: [0, 4, 0] }, duration: .18 }, '>'));
        return tl;
      },
      redes(q) {
        const tl = gsap.timeline(), N = q('.nodo'), R = q('.lin path');
        R.forEach(r => { const l = r.getTotalLength(); r.style.strokeDasharray = l; });
        tl.set(N, { '--c': '#9aa9c4' }).from(q('.nucleo'), { scale: 0, ease: 'back.out(2)' }).fromTo(R, { strokeDashoffset: (i, r) => r.getTotalLength() }, { strokeDashoffset: 0, stagger: .08, duration: .4 }, '-=.15').from(N, { scale: .5, autoAlpha: 0, stagger: .1, duration: .35, ease: 'back.out(1.8)' }, '<.2')
          .fromTo(q('.onda'), { scale: .25, opacity: .9 }, { scale: 1.25, opacity: 0, duration: 1.1, ease: 'power1.out', repeat: 1 }).set(q('.onda'), { scale: 1, opacity: .12 });
        N.forEach((n, i) => { const c = n.classList.contains('al') ? '#d5202a' : n.classList.contains('me') ? '#ff8a1f' : '#17915a'; tl.to(n, { '--c': c, duration: .2 }, 2.1 + i * .22); if (c === '#d5202a') tl.fromTo(n, { x: 0 }, { keyframes: { x: [-5, 5, -3, 3, 0] }, duration: .35 }, '<'); });
        return tl.from(q('.informe'), { y: 50, autoAlpha: 0, ease: 'back.out(1.4)' });
      }
    };
    $$('[data-escena]').forEach(e => {
      const lz = e.querySelector('.lz'), final = lz.innerHTML, rep = e.querySelector('.rep'); let tl, hecho = false;
      const correr = () => { rep.hidden = true; tl?.kill(); lz.innerHTML = final; tl = ESC[e.dataset.escena](s => $$(s, lz)); tl.eventCallback('onComplete', () => { rep.hidden = false; }); };
      rep.onclick = correr;
      new IntersectionObserver(l => { const v = l.at(-1).isIntersecting; if (v && !hecho) { hecho = true; correr(); } else tl?.paused(!v); }, { threshold: .45 }).observe(e);
    });

    /* portada: los lomos se levantan y el libro se recorre solo una vez, hasta que la persona lo toca */
    const lom = $$('.lomo');
    if (lom.length) {
      gsap.from('.hero h1, .hero .in p', { y: 34, opacity: 0, stagger: .1, duration: .7, clearProps: 'all' });
      const mm = gsap.matchMedia();
      mm.add('(min-width: 860px)', () => {
        gsap.from(lom, { yPercent: 100, stagger: .07, duration: .8, ease: 'power4.out', clearProps: 'transform' });
        let i = 0; const abre = k => lom.forEach((l, j) => l.classList.toggle('abre', j === k)), t = setInterval(() => { if (document.hidden) return; i++; abre(i % lom.length); if (i === lom.length) clearInterval(t); }, 2400), para = () => clearInterval(t);
        $('.libro').addEventListener('pointerenter', para, { once: true }); $('.libro').addEventListener('focusin', para, { once: true }); return para;
      });
      mm.add('(max-width: 859px)', () => { gsap.from(lom, { xPercent: -100, stagger: .07, duration: .65, clearProps: 'transform' }); gsap.from('.lomo img', { y: 100, stagger: .07, delay: .35, clearProps: 'transform' }); });
      /* cada capítulo se aleja mientras el siguiente lo tapa */
      mm.add('(min-width: 860px) and (min-height: 640px)', () => { const c = $$('.cap'); c.forEach((x, i) => gsap.to(x.firstElementChild, { scale: .9, opacity: .25, ease: 'none', scrollTrigger: { trigger: c[i + 1] || '#mensaje', start: 'top bottom', end: 'top top', scrub: true } })); });
      $$('.cap .dice').forEach(d => gsap.from(d.children, { y: 40, opacity: 0, stagger: .09, scrollTrigger: { trigger: d, start: 'top 82%', once: true }, clearProps: 'transform,opacity' }));
    } else {
      gsap.from('.cab .nom, .cab h1, .cab .baj, .cab .acc', { y: 30, opacity: 0, stagger: .08, duration: .6, clearProps: 'all' });
      gsap.from('.tira figure', { x: 160, autoAlpha: 0, stagger: .1, duration: .8, delay: .15, clearProps: 'all' });
      $$('.plana .ver, .datos dl > div').forEach(d => gsap.from(d, { y: 36, opacity: 0, scrollTrigger: { trigger: d, start: 'top 92%', once: true }, clearProps: 'all' }));
    }
    addEventListener('load', () => ScrollTrigger.refresh());
  }
}
