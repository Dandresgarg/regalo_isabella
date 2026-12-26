/* Feliz Navidad, Isabella */
(() => {
  'use strict';

  /* ---------- Ajustes rápidos ---------- */
  const SEGUNDOS_DE_CARGA = 4;     // cuánto dura la pantalla de carga (entre 3 y 5)
  const REGALOS_ENVUELTOS = true;  // false: los regalos salen abiertos desde el principio

  const raiz = document.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esperar = ms => new Promise(listo => setTimeout(listo, ms));

  /* ---------- Pantalla de carga ---------- */
  const carga = document.getElementById('carga');
  const foto = document.querySelector('.portada__foto');

  history.scrollRestoration = 'manual';
  if (!location.hash) scrollTo(0, 0);
  raiz.classList.add('cargando');
  carga.style.setProperty('--duracion', `${SEGUNDOS_DE_CARGA}s`);

  const fotoLista = foto.complete
    ? Promise.resolve()
    : new Promise(listo => { foto.onload = foto.onerror = listo; });

  // Espera el tiempo elegido. Si la foto del banner aún no llega, espera máximo un segundo más.
  Promise.all([
    esperar(SEGUNDOS_DE_CARGA * 1000),
    Promise.race([fotoLista, esperar(SEGUNDOS_DE_CARGA * 1000 + 1000)])
  ]).then(() => {
    raiz.classList.remove('cargando');
    carga.classList.add('carga--fuera');
    setTimeout(() => carga.remove(), 800);
    if (!quieto) nevar(document.querySelector('.portada__nieve'));
  });

  /* ---------- Nieve del banner ---------- */
  function nevar(lienzo) {
    const ctx = lienzo.getContext('2d');
    const escala = Math.min(devicePixelRatio || 1, 2);
    let ancho, alto, copos = [], cuadro = 0, antes = 0;

    const copo = desdeArriba => {
      const cerca = Math.random();
      return {
        x: Math.random() * ancho,
        y: desdeArriba ? -8 : Math.random() * alto,
        r: 0.9 + cerca * 2.3,
        v: 16 + cerca * 38,
        vaiven: 8 + Math.random() * 18,
        fase: Math.random() * Math.PI * 2,
        luz: 0.35 + cerca * 0.55
      };
    };

    const medir = () => {
      ancho = lienzo.clientWidth;
      alto = lienzo.clientHeight;
      lienzo.width = ancho * escala;
      lienzo.height = alto * escala;
      ctx.setTransform(escala, 0, 0, escala, 0, 0);
      ctx.fillStyle = '#fff';
      copos = Array.from({ length: Math.min(110, Math.round(ancho * alto / 9500)) }, () => copo(false));
    };

    const pintar = ahora => {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      ctx.clearRect(0, 0, ancho, alto);
      copos.forEach((c, i) => {
        c.y += c.v * dt;
        c.fase += dt * 0.8;
        if (c.y > alto + 8) { copos[i] = copo(true); return; }
        ctx.globalAlpha = c.luz;
        ctx.beginPath();
        ctx.arc(c.x + Math.sin(c.fase) * c.vaiven, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      });
      cuadro = requestAnimationFrame(pintar);
    };

    medir();
    addEventListener('resize', medir);

    // Solo nieva mientras el banner está a la vista
    new IntersectionObserver(([banner]) => {
      cancelAnimationFrame(cuadro);
      if (banner.isIntersecting) { antes = performance.now(); cuadro = requestAnimationFrame(pintar); }
    }).observe(lienzo);
  }

  /* ---------- Regalos ---------- */
  const NOMBRES = { fisico: 'Físico', mental: 'Mental', expresivo: 'Expresivo', ocupacional: 'Ocupacional' };
  const CONFETI = {
    fisico: ['#f6f0ff', '#b48ae6', '#f3d9a0'],
    mental: ['#f2faf4', '#86c79b', '#e23a45'],
    expresivo: ['#ffffff', '#93adff', '#f3d9a0'],
    ocupacional: ['#241f3d', '#fff3d1', '#c3202b']
  };
  const regalos = [...document.querySelectorAll('.regalo')];
  const envoltura = document.getElementById('envoltura');
  const porAbrir = new Set(regalos.map(r => r.dataset.dim));

  regalos.forEach(regalo => {
    if (!REGALOS_ENVUELTOS) { registrar(regalo); return; }

    regalo.classList.add('regalo--cerrado');
    regalo.querySelectorAll('.caja').forEach(caja => {
      caja.append(envoltura.content.cloneNode(true));
      caja.lastElementChild.addEventListener('click', () => abrir(regalo));
    });

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton abrir';
    boton.textContent = regalo.dataset.boton;
    boton.addEventListener('click', () => abrir(regalo));
    regalo.querySelector('.regalo__detalle').prepend(boton);
  });
  avisarPendientes();

  function abrir(regalo) {
    if (!regalo.classList.contains('regalo--cerrado')) return;
    regalo.classList.replace('regalo--cerrado', 'regalo--abierto');
    registrar(regalo);
    if (!quieto) regalo.querySelectorAll('.caja').forEach(caja => soltarPuntadas(caja, CONFETI[regalo.dataset.dim]));

    const titulo = regalo.querySelector('h3');
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });

    setTimeout(() => {
      regalo.querySelectorAll('.envoltura, .abrir').forEach(pieza => pieza.remove());
      regalo.classList.add('regalo--listo');
    }, quieto ? 50 : 1700);
  }

  // Enciende el bombillo de la dimensión y actualiza el mensaje final
  function registrar(regalo) {
    porAbrir.delete(regalo.dataset.dim);
    document.querySelector(`.luz[data-luz="${regalo.dataset.dim}"]`).classList.add('encendida');
    avisarPendientes();
  }

  function avisarPendientes() {
    const mensaje = document.getElementById('pendientes');
    const faltan = [...porAbrir];
    if (!faltan.length) {
      mensaje.textContent = 'Ya los abriste todos. Ahora quiero saber qué pensaste de cada uno.';
      return;
    }
    const enlaces = faltan.map(dim => `<a href="#${dim}">${NOMBRES[dim]}</a>`);
    const lista = new Intl.ListFormat('es', { type: 'conjunction' }).format(enlaces);
    mensaje.innerHTML = `${faltan.length === 1 ? 'Todavía te falta abrir' : 'Todavía te faltan por abrir'}: ${lista}.`;
  }

  // Puntadas de colores que saltan al abrir
  function soltarPuntadas(caja, colores) {
    const ancho = caja.clientWidth;
    for (let i = 0; i < 30; i++) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      p.setAttribute('class', 'puntada');
      p.setAttribute('aria-hidden', 'true');
      p.innerHTML = '<use href="#puntada"/>';
      p.style.fill = colores[i % colores.length];
      caja.append(p);

      const angulo = Math.random() * Math.PI * 2;
      const lejos = ancho * (0.35 + Math.random() * 0.5);
      const x = Math.cos(angulo) * lejos;
      const y = Math.sin(angulo) * lejos * 0.8;
      const giro = Math.random() * 540 - 270;
      p.animate([
        { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 },
        { transform: `translate(${x * 0.8}px, ${y * 0.8 - 30}px) rotate(${giro * 0.6}deg) scale(1.1)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.4,0,.9,.6)' },
        { transform: `translate(${x}px, ${y + ancho * 0.55}px) rotate(${giro}deg) scale(.9)`, opacity: 0 }
      ], { duration: 1500 + Math.random() * 700, delay: 380, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).onfinish = () => p.remove();
    }
  }
})();
