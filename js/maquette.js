// « Suivez la vapeur » : la vraie place Jemaa el-Fna en maquette, la nuit.
// Bâtiments et rues : © les contributeurs d'OpenStreetMap. Hauteurs estimées quand le plan ne les donne pas.
const RACINE = new URL('../', import.meta.url).href;
const sec = document.querySelector('.trouver');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
// un départ touché avant que la maquette soit prête n'est pas perdu : il part dès qu'elle arrive
let demande = null;
if (sec) for (const b of sec.querySelectorAll('.departs button')) b.addEventListener('click', () => { if (sec.classList.contains('pret')) return; demande = b.dataset.k; for (const x of sec.querySelectorAll('.departs button')) x.setAttribute('aria-pressed', x === b); sec.classList.add('demande'); });
if (sec) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); monte().catch((x) => { console.error(x); sec.classList.add('sans3d'); }); } }, { rootMargin: '160% 0%' }).observe(sec);

async function monte() {
  const leger = innerWidth < 820 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const atelier = new Worker(new URL('./maquette-atelier.js', import.meta.url), { type: 'module' });
  const pret = new Promise((ok, non) => { atelier.onmessage = (e) => { ok(e.data); atelier.terminate(); }; atelier.onerror = (e) => non(new Error(e.message || 'atelier')); atelier.postMessage({ url: RACINE + 'assets/place.json', leger }); });
  const [G, T, LG] = await Promise.all([pret, import('./vendor/three.module.min.js'), fetch(RACINE + 'assets/logo3d.json').then((r) => r.json())]), D = G.D;
  // rend la main au navigateur entre deux étapes : le défilement reste fluide
  const souffle = () => new Promise((r) => (globalThis.scheduler?.postTask ? scheduler.postTask(r, { priority: 'background' }) : setTimeout(r, 16)));
  await souffle();
  const toile = sec.querySelector('canvas'), R = new T.WebGLRenderer({ canvas: toile, antialias: !(leger && devicePixelRatio > 1.5), powerPreference: 'high-performance' });
  const NUIT = new T.Color('#10182b'); R.setClearColor(NUIT); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const sc = new T.Scene(); sc.fog = new T.Fog(NUIT, 520, 1240); const cam = new T.PerspectiveCamera(32, 1, 5, 2600);
  const h1 = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const paires = (a, i = 0) => { const q = []; for (; i < a.length; i += 2) q.push([a[i], -a[i + 1]]); return q; }; // nord vers le fond
  const dedans = (x, z, q) => { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) r = !r; return r; };
  const dBord = (x, z, q) => { let m = 1e9; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const dx = q[j][0] - q[i][0], dz = q[j][1] - q[i][1], t = Math.max(0, Math.min(1, ((x - q[i][0]) * dx + (z - q[i][1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - q[i][0] - t * dx, z - q[i][1] - t * dz)); } return m; };
  const place = paires(D.pl);

  /* lumière */
  sc.add(new T.HemisphereLight('#a3a0c4', '#8a4322', 1.0)); const lune = new T.DirectionalLight('#d3cff0', 1.55); lune.position.set(-420, 520, 260); lune.castShadow = true; lune.shadow.mapSize.setScalar(leger ? 2048 : 4096); Object.assign(lune.shadow.camera, { left: -620, right: 620, top: 520, bottom: -520, near: 50, far: 1500 }); lune.shadow.bias = -.0006; lune.shadow.normalBias = 1.2; sc.add(lune);

  /* bâtiments : une seule géométrie, avec des fenêtres allumées au hasard */
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(G.P, 3)); g.setAttribute('normal', new T.BufferAttribute(G.N, 4, true)); g.setAttribute('color', new T.BufferAttribute(G.C, 4, true)); g.setAttribute('aF', new T.BufferAttribute(G.A, 4)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1200);
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aF; varying vec4 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=aF;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vF; float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(vF.w>=0.){ vec2 g=vec2(vF.x/3.1,(vF.y-.7)/3.2); vec2 id=floor(g); vec2 f=fract(g)-.5; float al=step(.80-.34*vF.w,hh(id+vF.z)); float w=smoothstep(.20,.14,abs(f.x))*smoothstep(.27,.21,abs(f.y+.02)); totalEmissiveRadiance+=vec3(1.,.55,.20)*w*al*1.5*step(0.,g.y); totalEmissiveRadiance+=vec3(1.,.47,.18)*vF.w*vF.w*.42*exp(-vF.y/7.); }
        else totalEmissiveRadiance+=vec3(1.,.5,.24)*(-vF.w-1.)*.035;`);
    };
    const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; sc.add(o); }

  await souffle();
  /* sol, rues, jardins, place */
  const sol = new T.Mesh(new T.PlaneGeometry(3200, 3200).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#3d2a28', roughness: 1 })); sol.receiveShadow = true; sc.add(sol);
  const plat = (q, y, mat) => { const g = new T.BufferGeometry(), f = T.ShapeUtils.triangulateShape(q.map((p) => new T.Vector2(p[0], -p[1])), []); g.setAttribute('position', new T.Float32BufferAttribute(q.flatMap((p) => [p[0], y, p[1]]), 3)); g.setIndex(f.flat()); g.computeVertexNormals(); const o = new T.Mesh(g, mat); o.receiveShadow = true; sc.add(o); return o; };
  const vert = new T.MeshStandardMaterial({ color: '#2c4a33', roughness: 1, side: T.DoubleSide }); D.pa.forEach((a) => plat(paires(a), .12, vert));
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(G.S, 3)); g.computeVertexNormals(); const o = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#8a5a43', emissive: '#7a3f1c', emissiveIntensity: .26, roughness: 1, side: T.DoubleSide })); o.receiveShadow = true; sc.add(o); }
  plat(place, .34, new T.MeshStandardMaterial({ color: '#b37a5b', emissive: '#a5521f', emissiveIntensity: .34, roughness: .9, side: T.DoubleSide }));

  /* halo doux, partagé par toutes les lumières */
  const rond = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.22, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const horloge = { value: 0 };
  await souffle();
  /* les étals : tentes claires éclairées de l'intérieur (disposition évoquée, elle change chaque soir) */
  { let cx = 0, cz = 0; for (const p of place) { cx += p[0] / place.length; cz += p[1] / place.length; } const t = []; for (let i = -9; i <= 9; i++) for (let j = -6; j <= 6; j++) { const x = cx + i * 7.4 + (j % 3 === 0 ? 1.5 : 0), z = cz + j * 9.2; if (dedans(x, z, place) && dBord(x, z, place) > 15 && Math.hypot(x, z) > 40) t.push([x, z]); }
    const g = new T.ConeGeometry(4.2, 2.2, 4).rotateY(Math.PI / 4), o = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .8, emissive: '#ffb870', emissiveIntensity: .42 }), t.length), M = new T.Matrix4(), c = new T.Color(); t.forEach(([x, z], i) => { o.setMatrixAt(i, M.makeTranslation(x, 4.1, z)); o.setColorAt(i, c.set(h1(i) > .45 ? '#f3ead8' : '#3f7a5c')); }); o.castShadow = true; sc.add(o);
    const p = new T.BufferGeometry(); p.setAttribute('position', new T.Float32BufferAttribute(t.flatMap(([x, z]) => [x, 3.2, z]), 3)); sc.add(new T.Points(p, new T.PointsMaterial({ size: 17, map: rond, color: '#ffcf94', transparent: true, opacity: .42, blending: T.AdditiveBlending, depthWrite: false }))); }
  await souffle();
  /* la foule */
  { const P = [], K = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of place) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } for (let i = 0; P.length < 3 * 1100 && i < 9000; i++) { const x = x0 + (x1 - x0) * h1(i * 1.7), z = z0 + (z1 - z0) * h1(i * 2.3 + 4); if (dedans(x, z, place) && dBord(x, z, place) > 3) { P.push(x, 1, z); K.push(h1(i + .5) * 6.28, .5 + h1(i + .2)); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 2)); const m = new T.PointsMaterial({ size: 1.9, map: rond, color: '#ffe2bd', transparent: true, opacity: .85, depthWrite: false }); m.onBeforeCompile = (s) => { s.uniforms.uT = horloge; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 k; uniform float uT;').replace('#include <begin_vertex>', 'vec3 transformed=position+vec3(sin(uT*.21*k.y+k.x),0.,cos(uT*.17*k.y+k.x*1.7))*5.;'); }; sc.add(new T.Points(g, m)); }
  await souffle();
  /* les palmiers des jardins */
  { const pts = []; D.pa.forEach((a, n) => { const q = paires(a); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const w = Math.min(160, (x1 - x0) * (z1 - z0) / 95); for (let i = 0; i < (leger ? w * .6 : w); i++) { const x = x0 + (x1 - x0) * h1(i * 3.1 + n * 17), z = z0 + (z1 - z0) * h1(i * 5.3 + n * 31); if (dedans(x, z, q)) pts.push([x, z, .7 + h1(i + n) * .6, h1(i * 7) * 6]); } });
    const V = [], tri = (...p) => V.push(...p); for (let i = 0; i < 5; i++) { const a = i * 1.2566, b = a + 1.2566, r = .32; tri(Math.cos(a) * r, 0, Math.sin(a) * r, 0, 9, 0, Math.cos(b) * r, 0, Math.sin(b) * r); } for (let i = 0; i < 9; i++) { const a = i * .698, c = Math.cos(a), s = Math.sin(a), w = .62; tri(0, 9.1, 0, c * 2.1 - s * w, 9.9, s * 2.1 + c * w, c * 2.1 + s * w, 9.9, s * 2.1 - c * w); tri(c * 2.1 - s * w, 9.9, s * 2.1 + c * w, c * 4.1, 8.1, s * 4.1, c * 2.1 + s * w, 9.9, s * 2.1 - c * w); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); const o = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: '#4d7a4c', roughness: 1, side: T.DoubleSide }), pts.length), M = new T.Matrix4(), q = new T.Quaternion(), y = new T.Vector3(0, 1, 0); pts.forEach(([x, z, s, a], i) => o.setMatrixAt(i, M.compose(new T.Vector3(x, 0, z), q.setFromAxisAngle(y, a), new T.Vector3(s, s, s)))); o.castShadow = true; sc.add(o); }
  await souffle();
  /* la Koutoubia */
  { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#d79a62', emissive: '#c8641d', emissiveIntensity: .5, roughness: .85 }), or = new T.MeshStandardMaterial({ color: '#ffd58a', emissive: '#e09a35', emissiveIntensity: .8, metalness: .6, roughness: .3 }); const cube = (w, h, y, mm = m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, w), mm); o.position.y = y + h / 2; o.castShadow = true; g.add(o); return o; };
    cube(12.8, 56, 0); cube(13.6, 1.2, 40); cube(13.8, 1.6, 55.4); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) for (const f of [0, 1]) { const o = cube(1.5, 1.8, 57, m); o.position.x = f ? s * 6.1 : i * 2.9; o.position.z = f ? i * 2.9 : s * 6.1; } const noir = new T.MeshStandardMaterial({ color: '#3a1a0c', emissive: '#ffb45c', emissiveIntensity: .5 }); for (const y of [14, 28, 44]) for (let r = 0; r < 4; r++) for (const d of [-2, 2]) { const o = new T.Mesh(new T.BoxGeometry(1.7, 5, .3), noir), a = r * Math.PI / 2; o.position.set(Math.sin(a) * 6.5 + Math.cos(a) * d, y, Math.cos(a) * 6.5 - Math.sin(a) * d); o.rotation.y = a; g.add(o); }
    cube(6.8, 10, 57); const dome = new T.Mesh(new T.SphereGeometry(3.6, 24, 14, 0, 6.3, 0, 1.6), m); dome.position.y = 67; dome.scale.y = 1.15; g.add(dome); [[1.25, 72], [.95, 74], [.65, 75.6]].forEach(([r, y]) => { const o = new T.Mesh(new T.SphereGeometry(r, 16, 12), or); o.position.y = y; g.add(o); });
    g.position.set(D.k[0] + 27, 0, -D.k[1] - 24); g.name = 'koutoubia'; sc.add(g); }

  /* le petit minaret voisin, celui qu'on voit de la terrasse */
  { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#dd7f55', emissive: '#a8421a', emissiveIntensity: .42, roughness: .9 }), clair = new T.MeshStandardMaterial({ color: '#fff0dc', emissive: '#ffd9a8', emissiveIntensity: .30, roughness: .9 }); const cube = (w, h, y, mm = m, x = 0, z = 0, p = w) => { const o = new T.Mesh(new T.BoxGeometry(w, h, p), mm); o.position.set(x, y + h / 2, z); o.castShadow = true; g.add(o); };
    cube(5.4, 15, 0); cube(5.8, .35, 14.4, clair); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { cube(.7, .9, 15, m, i * 1.2, s * 2.4); cube(.7, .9, 15, m, s * 2.4, i * 1.2); } for (const s of [-1, 1]) { cube(3.4, 4.2, 9.2, clair, 0, s * 2.72, .1); cube(.1, 4.2, 9.2, clair, s * 2.72, 0, 3.4); } cube(3, 5.4, 15); cube(3.3, .3, 20.2, clair);
    const d = new T.Mesh(new T.SphereGeometry(1.25, 18, 10, 0, 6.3, 0, 1.6), clair); d.position.y = 20.5; g.add(d); [[.42, 22.2], [.32, 22.95], [.22, 23.5]].forEach(([r, y]) => { const o = new T.Mesh(new T.SphereGeometry(r, 10, 8), m); o.position.y = y; g.add(o); }); g.position.set(-2.4, 0, -24); g.rotation.y = -.30; sc.add(g); }

  /* le restaurant : la maison rose, et le tajine géant qui sert de repère */
  const rq = paires(D.rb, 1), HR = 10; let rx = 0, rz = 0; for (const p of rq) { rx += p[0] / rq.length; rz += p[1] / rq.length; }
  { const s = new T.Shape(rq.map((p) => new T.Vector2(p[0], -p[1]))), g = new T.ExtrudeGeometry(s, { depth: HR, bevelEnabled: false }).rotateX(-Math.PI / 2), o = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#ee8f68', emissive: '#d4531f', emissiveIntensity: .55, roughness: .8 })); o.castShadow = true; sc.add(o); const b = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ size: 7, map: rond, color: '#ffc983', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); const L = []; rq.forEach((p, i) => { const d = rq[(i + 1) % rq.length], n = Math.max(1, Math.round(Math.hypot(d[0] - p[0], d[1] - p[1]) / 3.4)); for (let k = 0; k < n; k++) L.push(p[0] + (d[0] - p[0]) * k / n, HR + 1.4, p[1] + (d[1] - p[1]) * k / n); }); b.geometry.setAttribute('position', new T.Float32BufferAttribute(L, 3)); sc.add(b); }
  // le logo du restaurant en volume, posé sur le toit et toujours tourné vers le visiteur
  const enseigne = new T.Group(), EL = 24, ech = EL / LG.l, contour = (a, C = T.Shape) => { const p = []; for (let i = 0; i < a.length; i += 2) p.push(new T.Vector2(a[i], a[i + 1])); return new C(p); };
  const or = new T.MeshStandardMaterial({ color: '#eda23f', emissive: '#e07a18', emissiveIntensity: .46, metalness: .25, roughness: .42 }), tranche = new T.MeshStandardMaterial({ color: '#b4521c', emissive: '#8a3208', emissiveIntensity: .55, roughness: .55 }), creux = new T.MeshStandardMaterial({ color: '#5c1f0c', emissive: '#4a1405', emissiveIntensity: .7, roughness: .7 });
  { const formes = LG.f.map((f) => { const s = contour(f.c); s.holes = f.t.map((h) => contour(h, T.Path)); return s; }), ep = LG.l * .10, g = new T.ExtrudeGeometry(formes, { depth: ep, bevelThickness: 4, bevelSize: 2.2, bevelSegments: 3 }).translate(0, 0, -ep / 2), o = new T.Mesh(g, [or, tranche]); o.castShadow = true;
    // fond sombre dans la cloche : la fourchette et la cuillère se détachent
    const dome = LG.f.reduce((a, f) => (f.c.length > a.c.length ? f : a)), xs = dome.c.filter((_, i) => !(i % 2)), ys = dome.c.filter((_, i) => i % 2), x0 = Math.min(...xs) + 5, x1 = Math.max(...xs) - 5, y0 = Math.min(...ys) + 3, y1 = Math.max(...ys) - 5, s = new T.Shape(); s.moveTo(x0, y0); s.absellipse((x0 + x1) / 2, y0, (x1 - x0) / 2, y1 - y0, Math.PI, 0, true); s.lineTo(x0, y0);
    enseigne.add(o, new T.Mesh(new T.ExtrudeGeometry(s, { depth: ep * .5, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -ep * .25), creux)); }
  enseigne.scale.setScalar(ech); const HE = HR + 15.5; enseigne.position.set(rx, HE, rz); sc.add(enseigne);
  const feu = new T.PointLight('#ff9a48', 1900, 190, 1.6); feu.position.set(rx, HR + 9, rz + 16); sc.add(feu); const dansPlat = new T.PointLight('#ffb45c', 0, 70, 1.6); dansPlat.position.set(rx, HR + 7, rz + 6); sc.add(dansPlat);

  await souffle();
  /* la colonne de vapeur */
  const N = 128, px = new Uint8Array(N * N * 4), va = new Float32Array(N * N); for (const [c, amp] of [[4, .52], [8, .28], [16, .2]]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * c, Y = y / N * c, i = X | 0, j = Y | 0; let a = X - i, b = Y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const G = (m, n) => h1(((i + m) % c) + ((j + n) % c) * 57 + c * 131); va[y * N + x] += amp * ((G(0, 0) * (1 - a) + G(1, 0) * a) * (1 - b) + (G(0, 1) * (1 - a) + G(1, 1) * a) * b); } va.forEach((q, i) => { px[i * 4] = q * 255; px[i * 4 + 3] = 255; });
  const bruit = new T.DataTexture(px, N, N); bruit.wrapS = bruit.wrapT = T.RepeatWrapping; bruit.minFilter = bruit.magFilter = T.LinearFilter; bruit.needsUpdate = true; const force = { value: .8 };
  const vap = new T.Mesh(new T.PlaneGeometry(76, 170).translate(0, 85, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { b: { value: bruit }, uT: horloge, f: force }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform sampler2D b; uniform float uT,f;
    void main(){ float y=u.y; vec2 w=vec2(texture2D(b,vec2(u.x*.4,y*.55-uT*.035)).r,texture2D(b,vec2(u.x*.4+.5,y*.55-uT*.028)).r)-.5; float x=(u.x-.5)*2.+w.x*1.5*smoothstep(0.,.7,y)-.22*y*y; float L=.085+.52*y; float c=exp(-x*x/(L*L)*2.2)*smoothstep(0.,.035,y)*pow(1.-y,1.15); float n=texture2D(b,vec2(x*.32+w.y*.4,y*.62-uT*.06)).r*.65+texture2D(b,vec2(x*.8,y*1.5-uT*.11)).r*.35; float a=c*smoothstep(.26,.70,n)*f*1.35; gl_FragColor=vec4(mix(vec3(1.,.70,.42),vec3(.86,.88,.96),smoothstep(0.,.42,y)),clamp(a,0.,.92)); }` })); vap.position.set(rx, HR + 1, rz); vap.renderOrder = 5; sc.add(vap);

  await souffle();
  /* les chemins de lumière */
  const LC = innerWidth < 820 ? 4.6 : 3.6, chemins = {}; const uP = { value: 0 };
  for (const [k, c] of Object.entries(D.c)) {
    const q = paires(c.p); const cour = new T.CurvePath(); for (let i = 1; i < q.length; i++) cour.add(new T.LineCurve3(new T.Vector3(q[i - 1][0], 0, q[i - 1][1]), new T.Vector3(q[i][0], 0, q[i][1])));
    const n = Math.round(c.m / 2.5), pts = cour.getSpacedPoints(n); for (let t = 0; t < 5; t++) for (let i = 1; i < n; i++) pts[i].lerp(pts[i - 1].clone().add(pts[i + 1]).multiplyScalar(.5), .5);
    const P = [], A = []; for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * LC, nz = (b.x - a.x) / l * LC; P.push(pts[i].x + nx, 1.3, pts[i].z + nz, pts[i].x - nx, 1.3, pts[i].z - nz); A.push(i / n, 1, i / n, -1); } const I = []; for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(A, 2)); g.setIndex(I); const gr = new T.Group(); gr.visible = false;
    for (const cache of [true, false]) { const o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !cache, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uP, uT: horloge, n: { value: c.m }, o: { value: cache ? .42 : 1 } }, vertexShader: 'attribute vec2 a; varying vec2 v; void main(){ v=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uP,uT,n,o; void main(){ float vu=step(v.x,uP); float c=smoothstep(1.,.0,abs(v.y)); float d=.55+.45*smoothstep(.35,.5,abs(fract(v.x*n/15.-uT*.9)-.5)); float t=exp(-(uP-v.x)*n/26.); gl_FragColor=vec4(mix(vec3(1.,.56,.16),vec3(1.,.93,.78),clamp(t+c*c*.4,0.,1.))*(c*c*1.15*d+t*c*1.6)*vu*o,1.); }' })); o.renderOrder = 3; gr.add(o); }
    sc.add(gr); chemins[k] = { gr, pts, m: c.m };
  }
  const tete = new T.Sprite(new T.SpriteMaterial({ map: rond, color: '#ffe0b0', blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true })); tete.scale.setScalar(26); tete.visible = false; tete.renderOrder = 6; sc.add(tete); const lampe = new T.PointLight('#ffb25e', 0, 60, 1.5); sc.add(lampe);

  /* étiquettes */
  const eti = [...sec.querySelectorAll('.etiquette')].map((el) => { const k = el.dataset.k, p = k === 'resto' ? new T.Vector3(rx, HR + 31, rz) : k === 'koutoubia' ? new T.Vector3(D.k[0] + 27, 84, -D.k[1] - 24) : new T.Vector3(chemins[k].pts[0].x, 15, chemins[k].pts[0].z); return { el, p, k }; });

  /* trois temps : « choix » (on regarde la place), « route » (la lumière avance), « arrive » */
  const LARGE = { x: -70, z: 10, d: 500, az: -.62, el: .62 }, HAUT = { x: -38, z: -6, d: 400, az: -.50, el: .74 };
  const but = { ...LARGE }, vue = { ...LARGE, d: 760, el: .86 }; let choisi = null, debut = 0, tourne = 0, tire = null, etroit = false, arrive = 0, decal = 0;
  const boutons = [...sec.querySelectorAll('.departs button')], fin = sec.querySelector('.arrivee'), texte = sec.querySelector('.trouver-txt'), quai = sec.querySelector('.quai');
  const etat = (e) => { sec.dataset.etat = e; fin.hidden = e !== 'arrive'; };
  const vise = (az) => { while (az - vue.az > Math.PI) az -= 2 * Math.PI; while (az - vue.az < -Math.PI) az += 2 * Math.PI; but.az = az; tourne = 0; };
  function part(k) {
    choisi = k; debut = performance.now(); arrive = 0; for (const c in chemins) chemins[c].gr.visible = c === k; boutons.forEach((b) => { b.setAttribute('aria-pressed', b.dataset.k === k); b.style.setProperty('--p', 0); }); eti.forEach((e) => e.el.classList.toggle('choisi', e.k === k));
    const a = chemins[k].pts[0]; vise(Math.atan2(a.x - rx, a.z - rz) + (etroit ? .14 : .42)); etat('route');
  }
  function choix() { choisi = null; uP.value = 0; tete.visible = false; lampe.intensity = 0; for (const c in chemins) chemins[c].gr.visible = false; boutons.forEach((b) => b.setAttribute('aria-pressed', false)); eti.forEach((e) => e.el.classList.remove('choisi')); Object.assign(but, etroit ? HAUT : LARGE); vise(but.az); etat('choix'); }
  function arrivee() { const b = boutons.find((x) => x.dataset.k === choisi); fin.querySelector('span').textContent = b.dataset.arrivee; fin.querySelector('a').href = b.dataset.carte; etat('arrive'); }
  boutons.forEach((b) => (b.onclick = () => part(b.dataset.k))); sec.querySelector('.autre').onclick = () => { choix(); boutons[0].focus({ preventScroll: true }); };
  eti.forEach((e) => { if (e.k !== 'resto') e.el.onclick = () => part(e.k); });
  toile.addEventListener('pointerdown', (e) => { tire = { x: e.clientX, t: tourne }; toile.setPointerCapture(e.pointerId); });
  toile.addEventListener('pointermove', (e) => { if (tire) tourne = tire.t - (e.clientX - tire.x) * .006; }); for (const n of ['pointerup', 'pointercancel']) toile.addEventListener(n, () => (tire = null));
  toile.addEventListener('keydown', (e) => { const d = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (d) { tourne += d; e.preventDefault(); } });

  let L = 0, H = 0, q = Math.min(devicePixelRatio || 1, leger ? 1.5 : 1.75);
  const taille = () => { L = toile.clientWidth; H = toile.clientHeight; if (!L) return; const e = L < 820; if (e !== etroit) { etroit = e; if (!choisi) Object.assign(but, e ? HAUT : LARGE); } R.setPixelRatio(q); R.setSize(L, H, false); cam.aspect = L / H; cam.fov = etroit ? 48 : 32; if (!etroit) cam.setViewOffset(L, H, -L * .15, 0, L, H); cam.updateProjectionMatrix(); };
  addEventListener('resize', taille); taille(); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
  await souffle(); for (const c in chemins) chemins[c].gr.visible = true; cam.position.set(-300, 420, 520); cam.lookAt(-60, 0, 0); try { await R.compileAsync(sc, cam); } catch { /* compilation au premier affichage */ } await souffle(); R.render(sc, cam); for (const c in chemins) chemins[c].gr.visible = false;
  const v = new T.Vector3(), doux = (x) => x * x * (3 - 2 * x); let vu = false, avant = 0, lents = 0;
  new IntersectionObserver(([e]) => { const a = e.isIntersecting; if (a && !vu) { vu = true; avant = performance.now(); requestAnimationFrame(image); } vu = a; }).observe(toile);
  function image(t) {
    if (!vu) return; requestAnimationFrame(image); const dt = Math.min(.05, (t - avant) / 1000); lents = Math.max(0, lents + (t - avant > 30 ? 1 : -1)); avant = t; if (lents > 50 && q > .8) { q *= .8; lents = 0; taille(); } horloge.value = calme ? 8 : t / 1000;
    if (choisi) { const c = chemins[choisi], p = calme ? 1 : doux(Math.min(1, Math.max(0, (t - debut - 900) / (2600 + c.m * 5)))); uP.value = p; const f = p * (c.pts.length - 1), i = Math.min(c.pts.length - 2, f | 0); v.copy(c.pts[i]).lerp(c.pts[i + 1], f - i); tete.visible = p < 1; boutons.find((b) => b.dataset.k === choisi).style.setProperty('--p', p.toFixed(3)); if (p >= 1 && sec.dataset.etat === 'route' && arrive > .25) arrivee(); tete.position.set(v.x, 3, v.z); lampe.position.set(v.x, 9, v.z); lampe.intensity = p < 1 ? 900 : 0;
      const w = p * .8, D0 = Math.hypot(rx - v.x, rz - v.z) || 1, av = etroit ? Math.min(.5, but.d * .20 / D0) : .28; but.x = v.x * (1 - w) + rx * w + (p < 1 ? (rx - v.x) * av * (1 - w) : 0); but.z = v.z * (1 - w) + rz * w + (p < 1 ? (rz - v.z) * av * (1 - w) : 0); if (p >= 1) { but.x = rx - (etroit ? 6 : 14); but.z = rz; } but.d = etroit ? (p < 1 ? 245 + Math.min(430, c.m * .82) * (1 - p) ** 1.2 : 226 * Math.max(1, 430 / Math.max(200, quai.offsetTop - 70))) : (p < 1 ? 310 + Math.min(400, c.m * .62) * (1 - p) ** 1.5 : 270); but.el = etroit ? .60 + .16 * (1 - p) : .50 + .10 * (1 - p); arrive += ((p >= 1 ? 1 : 0) - arrive) * Math.min(1, dt * 1.6); }
    const e = 1 - Math.exp(-dt * (calme ? 60 : 2.1)); for (const k of ['x', 'z', 'd', 'el']) vue[k] += (but[k] - vue[k]) * e; vue.az += (but.az + tourne + (tire || calme ? 0 : Math.sin(t / 9000) * .10) - vue.az) * (tire ? .35 : e);
    enseigne.rotation.y = vue.az + (calme ? 0 : Math.sin(t / 1900) * .20) + (1 - Math.pow(1 - arrive, 3)) * Math.PI * 2; enseigne.scale.setScalar(ech * (1 + .16 * arrive)); or.emissiveIntensity = .46 + .26 * arrive; dansPlat.intensity = arrive * 260; force.value = .72 + arrive * .5; feu.intensity = 1900 * (.94 + .06 * Math.sin(t / 130) * Math.sin(t / 77));
    if (!choisi) arrive += -arrive * Math.min(1, dt * 2);
    // téléphone : l'image se centre dans la place laissée libre entre le titre et les boutons
    if (etroit) { const ht = sec.dataset.etat === 'choix' ? texte.offsetTop + texte.offsetHeight : 70, bas = quai.offsetTop; decal += (H / 2 - (ht + bas) / 2 - decal) * (1 - Math.exp(-dt * 3)); cam.setViewOffset(L, H, 0, decal, L, H); }
    cam.position.set(vue.x + Math.sin(vue.az) * Math.cos(vue.el) * vue.d, Math.sin(vue.el) * vue.d, vue.z + Math.cos(vue.az) * Math.cos(vue.el) * vue.d); cam.lookAt(vue.x, 16, vue.z); vap.rotation.y = vue.az; R.render(sc, cam);
    for (const x of eti) { v.copy(x.p); if (x.k === 'resto') v.y = HE + (LG.h * ech + 3) * (1 + .16 * arrive); v.project(cam); const X = (v.x * .5 + .5) * L, Y = (.5 - v.y * .5) * H, o = v.z < 1 && X > 50 && X < L - 50 && Y > (etroit ? (sec.dataset.etat === 'choix' ? texte.offsetTop + texte.offsetHeight + 34 : 126) : 90) && Y < (etroit ? quai.offsetTop - 6 : H - 30) && (etroit || X > L * .44 || x.k === 'resto'); x.el.style.transform = `translate(-50%,-100%) translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; x.el.classList.toggle('vu', o); }
  }
  choix(); sec.classList.add('pret'); sec.classList.remove('demande'); if (demande) part(demande);
}
