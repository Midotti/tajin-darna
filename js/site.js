// Le reste du site : en-tête, photos en relief, manège des plats, thé, lieux, réservation, carte.
import { serie } from './serie.js';
const RACINE = new URL('../', import.meta.url).href;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---- en-tête : prend la couleur de la section qui passe dessous ---- */
const tete = $('.top'), tons = $$('main [data-ton]');
let teinte = '';
function ton() {
  let s; for (const x of tons) if (x.getBoundingClientRect().top <= 44) s = x;
  if (tons.length) tete.dataset.ton = s?.dataset.ton || 'nuit';
  if (s?.matches('.galerie') && teinte) tete.style.setProperty('--f', `rgb(${teinte})`); else tete.style.removeProperty('--f');
  tete.classList.toggle('pose', scrollY > 30 && (!s || !s.matches('.voyage,.the')));
}
new MutationObserver(ton).observe($('main'), { subtree: true, attributes: true, attributeFilter: ['data-ton'] });
addEventListener('scroll', ton, { passive: true }); addEventListener('resize', ton); ton();
const volet = $('#volet'), ouvre = $('.ouvre');
const bascule = (o) => { volet.hidden = !o; ouvre.setAttribute('aria-expanded', o); document.documentElement.classList.toggle('bloque', o); (o ? $('.ferme') : ouvre).focus(); };
ouvre.onclick = () => bascule(true); $('.ferme').onclick = () => bascule(false);
volet.addEventListener('click', (e) => { if (e.target.closest('a')) bascule(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !volet.hidden) bascule(false); });

/* ---- photos en relief : la photo bouge en profondeur avec la souris et le défilement ---- */
const souris = { x: 0, y: 0, vx: 0, vy: 0, active: false };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { souris.vx = e.clientX; souris.vy = e.clientY; if (!souris.active) { souris.x = e.clientX; souris.y = e.clientY; souris.active = true; } } }, { passive: true });
const reliefs = $$('[data-relief]');
if (reliefs.length && !calme) moteurRelief();
function moteurRelief() {
  const c = document.createElement('canvas'), gl = c.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl) return;
  const V = `#version 300 es
in vec2 p; out vec2 s; void main(){ s=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0,1); }`;
  const F = `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D a,b; uniform vec2 k,m;
void main(){ vec2 u=.5+(s-.5)*k/1.13; vec2 v=u; float dp=0.,hp=1.;
  for(int i=0;i<=24;i++){ float h=1.-float(i)/24.; vec2 q=u-m*(h-.42); float d=texture(b,q).r;
    if(d>=h){ float x=hp-dp,y=d-h; float f=i==0?1.:x/max(x+y,1e-4); v=u-m*(mix(hp,h,f)-.42); break; } dp=d; hp=h; v=q; }
  o=vec4(texture(a,v).rgb,1); }`;
  const pr = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const sh = gl.createShader(t); gl.shaderSource(sh, x); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return console.error(gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh); }
  gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uk = gl.getUniformLocation(pr, 'k'), um = gl.getUniformLocation(pr, 'm'); gl.uniform1i(gl.getUniformLocation(pr, 'a'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'b'), 1);
  const tex = (img) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v); return t; };
  const items = new Map(); const vus = new Set();
  let file = Promise.resolve(); const bitmap = async (u) => createImageBitmap(await (await fetch(u)).blob());
  const charge = (el) => { const it = {}; items.set(el, it); file = file.then(async () => {
    const img = $('img', el); try { img.loading = 'eager'; if (!img.complete) await img.decode();
      const [a, d] = await Promise.all([bitmap(img.currentSrc || img.src), bitmap(img.dataset.carte)]);
      await new Promise(requestAnimationFrame); it.r = a.width / a.height; it.a = tex(a); it.b = tex(d); a.close(); d.close(); it.c = document.createElement('canvas'); it.c.setAttribute('aria-hidden', 'true'); it.x = it.c.getContext('2d', { alpha: false }); el.append(it.c); } catch { /* la photo simple reste affichée */ }
  }); };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { vus.add(e.target); if (!items.has(e.target) && !e.target.closest('[inert],[data-off]')) charge(e.target); } else vus.delete(e.target); }), { rootMargin: '15%' });
  reliefs.forEach((r) => io.observe(r));
  const dpr = Math.min(devicePixelRatio || 1, 2);
  (function boucle(t) {
    requestAnimationFrame(boucle); if (!t) return;
    souris.x += (souris.vx - souris.x) * .07; souris.y += (souris.vy - souris.y) * .07;
    for (const el of vus) {
      if (el.closest('[data-off],[inert]')) continue; const it = items.get(el); if (!it) { charge(el); continue; } if (!it.c) continue;
      const L = el.offsetWidth, H = el.offsetHeight; if (!L) continue; const w = Math.min(1100, Math.round(L * dpr)), h = Math.round(w * H / L); const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const mx = souris.active ? borne((souris.x - cx) / innerWidth * 1.5, -1, 1) : Math.sin(t / 2100), my = (souris.active ? borne((souris.y - cy) / innerHeight * .9, -1, 1) : Math.cos(t / 2700) * .4) + borne((innerHeight / 2 - cy) / innerHeight, -1, 1) * .8;
      if (it.w === w && it.h === h && Math.abs(it.mx - mx) + Math.abs(it.my - my) < .0012) continue;
      it.mx = mx; it.my = my; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
      if (it.w !== w || it.h !== h) { it.c.width = it.w = w; it.c.height = it.h = h; }
      gl.viewport(0, 0, w, h); const A = w / h; gl.uniform2f(uk, A > it.r ? 1 : A / it.r, A > it.r ? it.r / A : 1); gl.uniform2f(um, mx * .055, my * .045);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, it.b); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, it.a); gl.drawArrays(gl.TRIANGLES, 0, 3);
      it.x.drawImage(c, 0, c.height - h, w, h, 0, 0, w, h); it.c.style.opacity = 1;
    }
  })();
}

/* ---- manège des plats ---- */
const manege = $('.manege');
if (manege) {
  const as = $$('.assiette', manege), n = as.length, leg = $$('.legendes>div'); let pos = 0, but = 0, tire = null, cour = 0, dedans = false, raf = 0;
  const pose = () => {
    const T = as[0].offsetWidth, R = Math.max(T * 1.5, innerWidth * .52);
    as.forEach((a, k) => {
      let d = ((k - pos) % n + n) % n; if (d > n / 2) d -= n; const o = d * (T / R) * .92, ab = Math.abs(d);
      a.style.transform = `translate(-50%,-50%) translate3d(${Math.sin(o) * R}px,${ab * ab * T * .018}px,${(Math.cos(o) - 1) * R * 1.15}px) rotateY(${-o * 38}deg) rotateZ(${d * 13}deg)`;
      a.style.zIndex = 50 - Math.round(ab * 10); a.style.visibility = ab > 2.9 ? 'hidden' : 'visible'; a.style.setProperty('--ombre', borne(ab * .30, 0, .7)); a.toggleAttribute('data-off', ab > 1.3);
    });
    const c = ((Math.round(pos) % n) + n) % n; if (c !== cour) { leg[cour].hidden = true; leg[c].hidden = false; cour = c; }
  };
  const anime = () => { raf = 0; const e = but - pos; pos += calme ? e : e * .11; if (Math.abs(e) < .0008) pos = but; pose(); if ((pos !== but || tire) && dedans) raf = requestAnimationFrame(anime); };
  const va = (x) => { but = x; if (!raf) raf = requestAnimationFrame(anime); };
  new IntersectionObserver(([e]) => { dedans = e.isIntersecting; if (dedans) va(but); }).observe(manege);
  $$('.midi .fleche').forEach((b) => (b.onclick = () => va(Math.round(but) + +b.dataset.pas)));
  manege.addEventListener('pointerdown', (e) => { if (e.button) return; tire = { x: e.clientX, b: but, t: performance.now(), dx: 0 }; });
  addEventListener('pointermove', (e) => { if (!tire) return; tire.dx = e.clientX - tire.x; if (Math.abs(tire.dx) > 6) manege.classList.add('tire'); va(tire.b - tire.dx / (as[0].offsetWidth * .85)); });
  const lache = (e) => { if (!tire) return; const { dx, t, b } = tire; tire = null; manege.classList.remove('tire'); if (Math.abs(dx) < 6) { const a = e.type === 'pointerup' && document.elementFromPoint(e.clientX, e.clientY)?.closest('.assiette'); if (a) { let d = ((a.dataset.k - b) % n + n) % n; if (d > n / 2) d -= n; va(Math.round(b + d)); } else va(Math.round(b)); return; } const vite = Math.abs(dx) / (performance.now() - t) > .5; va(vite && Math.abs(but - b) < .6 ? Math.round(b) - Math.sign(dx) : Math.round(but)); };
  addEventListener('pointerup', lache); addEventListener('pointercancel', lache); manege.addEventListener('dragstart', (e) => e.preventDefault());
  addEventListener('resize', pose); pose();
}

/* ---- le fil d'or : on suit le thé, de la théière du serveur jusque dans le verre ---- */
const the = $('.the');
if (the) {
  const c = $('#the'), x = c.getContext('2d', { alpha: false }), mots = document.createElement('canvas'), mx = mots.getContext('2d'), textes = $$('.texte', the).map((el) => ({ el, de: +el.dataset.de, a: +el.dataset.a }));
  const F = { d: { n: 110, m0: 38, m1: 76 }, m: { n: 72, m0: 25, m1: 50 } }, pas = (a, b, v) => { const t = borne((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  let v, ms, cle, N, p = 0, dernier = '', actif = false;
  const prepare = () => { const k = innerWidth / innerHeight < .85 ? 'm' : 'd', r = Math.min(devicePixelRatio || 1, 1.6); c.width = mots.width = Math.round(c.clientWidth * r); c.height = mots.height = Math.round(c.clientHeight * r); dernier = ''; if (k !== cle) { cle = k; v?.fin(); ms?.fin(); N = F[k].n; ms = serie(`${RACINE}assets/fil/${k}-masque`, F[k].m1 - F[k].m0 + 1, 4, { vite: true }); v = serie(`${RACINE}assets/fil/${k}`, N, 4); } };
  const pose = (q, b, a = 1) => { const e = Math.max(c.width / b.width, c.height / b.height), w = b.width * e, h = b.height * e; q.globalAlpha = a; q.drawImage(b, (c.width - w) / 2, (c.height - h) / 2, w, h); q.globalAlpha = 1; };
  // les grandes lettres passent derrière le filet : le masque de l'image les découpe
  const lettres = (q, i) => {
    const a = pas(.355, .43, q) * (1 - pas(.61, .68, q)); if (a <= 0) return; const j = i - F[cle].m0; if (!ms.img(j)) return; // jamais la découpe d'une autre image
    // le filet sert de colonne : « gauche|droite » de part et d'autre, une ligne sans barre passe derrière
    const W = c.width, H = c.height, etroit = cle === 'm', L = (etroit ? c.dataset.mots : c.dataset.motsLarges).split(';').map((l) => l.split('|')), g = etroit ? .345 : .325, d = etroit ? .585 : .475, marge = .035;
    mx.clearRect(0, 0, W, H); mx.fillStyle = '#f8e2b8'; mx.textBaseline = 'alphabetic'; mx.font = '100px Marcellus, serif'; const larg = (m) => (m ? mx.measureText(m).width : 0);
    const s = Math.min(100 * Math.min(...L.map((l) => (l.length < 2 ? W * .93 / larg(l[0]) : Math.min(l[0] ? W * (g - marge) / larg(l[0]) : 9e9, l[1] ? W * (1 - d - marge) / larg(l[1]) : 9e9)))), H * .82 / L.length); mx.font = `${s}px Marcellus, serif`;
    const y0 = H * (.5 + (.52 - q) * 1.15) - (L.length - 1) * s * .46; L.forEach((l, m) => { const y = y0 + s * .36 + m * s * .92; if (l.length < 2) { mx.textAlign = 'center'; mx.fillText(l[0], W / 2, y); } else { mx.textAlign = 'right'; mx.fillText(l[0], W * g, y); mx.textAlign = 'left'; mx.fillText(l[1], W * d, y); } });
    mx.globalCompositeOperation = 'destination-out'; pose(mx, ms.img(j)); mx.globalCompositeOperation = 'source-over'; x.globalAlpha = a; x.drawImage(mots, 0, 0); x.globalAlpha = 1;
  };
  const boucle = () => {
    if (!actif) return; requestAnimationFrame(boucle);
    const cible = borne(-the.getBoundingClientRect().top / (the.offsetHeight - innerHeight)), cf = Math.round(cible * (N - 1)); p += calme ? cf - p : (cf - p) * .12; if (Math.abs(cf - p) < .004) p = cf;
    v.vise(p); let i = v.avant(p), j = v.apres(p); if (i < 0) i = j; if (j < 0) j = i; const q = p / (N - 1), { m0, m1 } = F[cle];
    // tant que les lettres sont là, on ne montre qu'une image dont la découpe est arrivée
    if (i >= m0 - 4 && i <= m1 + 4) { ms.vise(p - m0); if (i >= m0 && i <= m1 && q > .355 && q < .68 && !ms.img(i - m0)) for (let e = 1; e < 14; e++) { const n = [i - e, i + e].find((n) => v.img(n) && ms.img(n - m0)); if (n !== undefined) { i = j = n; break; } } }
    if (i >= 0) { const f = j - i === 1 ? p - i : 0, s = `${i}|${j}|${f.toFixed(3)}|${q > .35 && q < .69 ? !!ms.img(i - m0) + '|' + q.toFixed(4) : ''}`; if (s !== dernier) { dernier = s; pose(x, v.img(i)); if (f > .01) pose(x, v.img(j), f); if (i >= F[cle].m0 && i <= F[cle].m1) lettres(q, i);
      const vert = pas(.915, .962, q); if (vert > 0) { x.globalAlpha = vert; x.fillStyle = '#1c3a2d'; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1; } } }
    for (const t of textes) t.el.classList.toggle('vu', q >= t.de && q < t.a); the.style.setProperty('--fin', 1 - pas(.91, .955, q)); the.style.setProperty('--v1', 1 - pas(.16, .26, q)); the.style.setProperty('--v2', pas(.68, .74, q) * (1 - pas(.89, .93, q)));
  };
  new IntersectionObserver(([e]) => { const a = e.isIntersecting; if (a && !actif) { actif = true; prepare(); boucle(); } else if (!a) actif = false; }, { rootMargin: '120% 0%' }).observe(the);
  addEventListener('resize', () => { if (cle) prepare(); });
}

/* ---- les lieux ---- */
const onglets = $$('[role=tab]');
onglets.forEach((o, k) => {
  const choisit = (f) => { onglets.forEach((q, m) => { const s = q === o; q.setAttribute('aria-selected', s); q.tabIndex = s ? 0 : -1; const pan = $('#p' + m); pan.inert = !s; pan.classList.toggle('vu', s); }); if (f) o.focus(); };
  o.onclick = () => choisit(); o.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') choisit(); }); o.choisit = choisit;
  o.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); onglets[(k + d + onglets.length) % onglets.length].choisit(true); } });
});

/* ---- galerie : on avance entre les photos, du matin à la nuit ---- */
const gal = $('.galerie');
if (gal) {
  const sc = $('.scene', gal), titre = $('.gal-titre', gal), ts = $$('.tirage', gal), n = ts.length, PAS = 760, F = 1000; let cam = 0, actif = false, mx = 0, my = 0;
  const ciel = [[0, 243, 204, 176], [.34, 248, 227, 210], [.60, 233, 150, 88], [.74, 128, 60, 62], [.87, 24, 30, 56], [1, 16, 24, 43]];
  const couleur = (p) => { let i = 1; while (i < ciel.length - 1 && ciel[i][0] < p) i++; const a = ciel[i - 1], b = ciel[i], t = borne((p - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, k) => Math.round(v + (b[k + 1] - v) * t)).join(' '); };
  const z = (k) => 1350 + k * PAS, fin = z(n - 1) - 60, pos = () => borne(-gal.getBoundingClientRect().top / (gal.offsetHeight - innerHeight));
  const pose = () => {
    const L = innerWidth, H = innerHeight, etroit = L < 820, p = cam / fin; sc.style.backgroundColor = `rgb(${couleur(p)})`; teinte = couleur(p); const tn = p < .695 ? 'matin' : 'resa'; if (gal.dataset.ton !== tn) gal.dataset.ton = tn;
    const dt = cam / 700; titre.style.opacity = borne(1 - dt * 1.1); titre.style.transform = `scale(${1 + dt * .9})`; titre.style.visibility = dt > .95 ? 'hidden' : 'visible';
    ts.forEach((t, k) => {
      const d = z(k) - cam, dernier = k === n - 1; if (d < -F * .82 || d > PAS * 5.4) { if (t.style.visibility !== 'hidden') t.style.visibility = 'hidden'; return; }
      const e = F / (F + d), r = +t.dataset.r, l = Math.min(L * (etroit ? (dernier ? .86 : +t.dataset.l * .0205) : +t.dataset.l / 100), H * (dernier ? .80 : .66) * r), x = +t.dataset.x / 100 * L * (etroit ? .92 : 1), y = +t.dataset.y / 100 * H * (etroit ? 1.7 : 1);
      t.style.visibility = 'visible'; t.style.width = l + 'px'; t.style.zIndex = 1000 - k; t.style.opacity = borne((PAS * 5.2 - d) / (PAS * 2.6)) * (dernier ? 1 : borne((d + F * .74) / 260)) * borne((dt - .5) / .5); t.style.pointerEvents = d < -420 || d > PAS * 3 ? 'none' : 'auto';
      t.style.transform = `translate(-50%,-50%) translate(${((x - mx * 60) * e).toFixed(2)}px,${((y - my * 40) * e).toFixed(2)}px) scale(${e.toFixed(4)}) perspective(1400px) rotateY(${(dernier ? 0 : -Math.sign(x) * 13 * borne(d / 900, -.4, 1)) + mx * 3}deg)`;
    });
  };
  let avant = '';
  const boucle = () => { if (!actif) return; requestAnimationFrame(boucle); const c = pos() * fin; cam += calme ? c - cam : (c - cam) * .1; mx += ((souris.active && !calme ? souris.vx / innerWidth * 2 - 1 : 0) - mx) * .06; my += ((souris.active && !calme ? souris.vy / innerHeight * 2 - 1 : 0) - my) * .06; const s = `${cam.toFixed(1)}|${mx.toFixed(3)}|${my.toFixed(3)}|${innerWidth}|${innerHeight}`; if (s !== avant) { avant = s; pose(); ton(); } };
  new IntersectionObserver(([e]) => { const a = e.isIntersecting; if (a && !actif) { actif = true; cam = pos() * fin; if (!gal.pret) { gal.pret = true; (async () => { for (const i of $$('img', gal)) { i.loading = 'eager'; await i.decode().catch(() => {}); i.parentNode.dataset.pret = ''; } })(); } boucle(); } else if (!a) actif = false; }, { rootMargin: '60% 0%' }).observe(gal);
  const g = $('.grand', gal), gi = $('img', g), gp = $('p', g); let vue = 0;
  const montre = (k) => { vue = (k + n) % n; const i = $('img', ts[vue]); gi.src = i.src; gi.alt = i.alt; gp.textContent = i.alt; };
  const vers = (k) => scrollTo({ top: gal.getBoundingClientRect().top + scrollY + borne((z(k) - 120) / fin) * (gal.offsetHeight - innerHeight), behavior: 'instant' });
  ts.forEach((t, k) => { t.onclick = () => { montre(k); g.showModal(); }; t.addEventListener('focus', () => { if (t.matches(':focus-visible') && Math.abs(z(k) - pos() * fin) > PAS) vers(k); }); });
  $$('.fleche', g).forEach((b) => (b.onclick = () => montre(vue + +b.dataset.pas))); $('.fermer', g).onclick = () => g.close(); g.addEventListener('click', (e) => { if (e.target === g) g.close(); });
  g.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) montre(vue + d); });
}

/* ---- réservation par WhatsApp ---- */
const resa = $('#resa');
if (resa) {
  const e = resa.elements, j = new Date(), iso = new Date(j - j.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); e.date.min = e.date.value = iso;
  $$('[data-n]', resa).forEach((b) => (b.onclick = () => { e.pers.value = borne(+e.pers.value + +b.dataset.n, 1, 30); }));
  resa.addEventListener('submit', (ev) => {
    ev.preventDefault(); const er = $('.erreur', resa), faux = ['nom', 'date', 'heure'].find((k) => !e[k].value.trim() || !e[k].checkValidity());
    er.hidden = !faux; if (faux) { er.textContent = resa.dataset.manque; e[faux].focus(); return; }
    const nom = (el) => el.closest('label').firstChild.textContent.trim(), date = new Date(e.date.value + 'T12:00').toLocaleDateString(document.documentElement.lang, { weekday: 'long', day: 'numeric', month: 'long' });
    const m = [resa.dataset.message, `${resa.dataset.nom} : ${e.nom.value.trim()}`, `${nom(e.date)} : ${date}`, `${nom(e.heure)} : ${e.heure.value}`, `${$('.pers>span', resa).textContent} : ${e.pers.value}`, `${$('legend', resa).textContent} : ${e.ou.value}`].join('\n');
    window.open(`https://wa.me/${resa.dataset.tel}?text=${encodeURIComponent(m)}`, '_blank', 'noopener');
  });
}

/* ---- page de la carte ---- */
const vege = $('#vege');
if (vege) {
  vege.onchange = () => { document.body.classList.toggle('que-vege', vege.checked); $('.vege-note').hidden = !vege.checked; $$('.rubrique').forEach((r) => { const vide = vege.checked && !$('[data-v]', r); r.hidden = vide; $(`.rubriques a[href="#${r.id}"]`).hidden = vide; }); };
  const nav = $('.rubriques'), liens = $$('a', nav), secs = $$('.rubrique');
  const suit = () => { let s = secs.find((x) => !x.hidden); for (const x of secs) if (!x.hidden && x.getBoundingClientRect().top < 190) s = x; liens.forEach((l) => { const o = l.hash === '#' + s?.id; if (o && !l.hasAttribute('aria-current')) nav.scrollTo({ left: l.offsetLeft - nav.clientWidth / 2 + l.offsetWidth / 2, behavior: calme ? 'auto' : 'smooth' }); o ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); }); };
  addEventListener('scroll', suit, { passive: true }); suit();
}
