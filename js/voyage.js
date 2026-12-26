// Taj'in Darna : du tajine a la terrasse.
// Les images du tajine viennent de Blender, la terrasse est une photo du restaurant mise en relief,
// la vapeur, la nuit et les lanternes sont calculees en direct par la carte graphique.
import { serie } from './serie.js';
// le premier geste du visiteur : avant lui, on ne charge que l'essentiel
const geste = new Promise((r) => { if (scrollY > 4) r(); for (const e of ['scroll', 'wheel', 'touchstart', 'keydown']) addEventListener(e, r, { once: true, passive: true }); });
const $ = (s) => document.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pas = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const RACINE = new URL('../', import.meta.url).href;

const VERT = `#version 300 es
in vec2 p; out vec2 s; void main(){ s=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0,1); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 s; out vec4 o;
uniform sampler2D uA,uB,uMask,uTitre,uPhoto,uRelief,uBruit,uFond;
uniform vec2 uRes,uPot,uSouris,uAncre,uLampe1,uLampe2;
uniform float uMix,uT,uLarg,uOuvre,uFil,uVoile,uBascule,uTitreA,uAvance,uNuit,uAspF,uAspP,uHaut;
float n(vec2 p){ return texture(uBruit,p).r; }
float fbm(vec2 p){ return n(p)*.55+n(p*2.03+.37)*.28+n(p*4.11+.71)*.17; }
vec2 cadre(vec2 u,float A,float B,vec2 c){ vec2 k=A>B?vec2(1.,B/A):vec2(A/B,1.); return c*(1.-k)+u*k; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }

vec3 terrasse(vec2 e,float A,out float prof){
  vec2 u=cadre(e,A,uAspP,uAncre); vec2 c=vec2(.56,.74);
  if(uHaut>.5) c=vec2(.58,.55);
  u=c+(u-c)/(1.05+.07*uAvance);
  // lancer de rayon dans le relief : ce qui est proche bouge plus que ce qui est loin
  vec2 v=u; float dAv=0.,hAv=1.; bool trou=false; prof=0.; const int K=30; float av=mix(-.045,.080,uAvance);
  for(int i=0;i<=K;i++){
    float h=1.-float(i)/float(K);
    vec2 q=c+(u-c)/(1.+av*h)-uSouris*vec2(.020,.011)*(h-.22);
    float d=texture(uRelief,q).r;
    if(d>=h){ if(i>0&&d-dAv>.10){ trou=true; prof=dAv; v=c+(u-c)/(1.+av*dAv)-uSouris*vec2(.020,.011)*(dAv-.22); break; } float a=hAv-dAv,b=d-h; float f=i==0?1.:a/max(a+b,1e-4); float hh=mix(hAv,h,f); v=c+(u-c)/(1.+av*hh)-uSouris*vec2(.020,.011)*(hh-.22); prof=d; break; }
    dAv=d; hAv=h; v=q;
  }
  vec3 k=trou?texture(uFond,v).rgb:texture(uPhoto,v).rgb; float lum=max(k.r,max(k.g,k.b));
  float loin=1.-smoothstep(.03,.10,prof);
  float yH=uHaut>.5?.50:.70;
  // etals : lumieres qui scintillent
  float et=loin*smoothstep(.62,.95,lum)*smoothstep(yH-.01,yH+.03,v.y);
  k*=1.+et*(.55*n(v*vec2(9.,13.)+vec2(uT*.11,-uT*.07))-.22);
  // fumee des grillades au-dessus de la place
  float yf=(v.y-yH)/.12; float fum=loin*exp(-yf*yf*1.6)*smoothstep(.42,.78,fbm(v*vec2(1.6,3.2)+vec2(-uT*.012,uT*.02)));
  k=mix(k,vec3(.93,.80,.66)*(.55+.35*(1.-uNuit)),fum*.42);
  // la nuit tombe, les lumieres restent
  float garde=max(max(smoothstep(.38,1.,lum),loin*step(yH,v.y)*.42),smoothstep(.10,.42,k.r-k.b)*.72);
  float cl=(1.-smoothstep(.015,.07,prof))*smoothstep(yH+.0,yH-.04,v.y); garde*=(1.-cl)*(1.-smoothstep(.0,.12,k.b-k.r)*step(v.y,yH)); vec3 nuit=k*mix(vec3(.30,.38,.62),uHaut>.5?vec3(.20,.24,.40):vec3(.30,.38,.62),cl); k=mix(k,mix(nuit,k*1.06,garde),uNuit);
  float ciel=(1.-smoothstep(.006,.03,prof))*smoothstep(yH-.04,yH-.24,v.y);
  vec2 g=v*vec2(uAspP,1.)*95.; vec2 id=floor(g); float r=hash(id); vec2 pp=fract(g)-.5-.35*(vec2(hash(id+3.),hash(id+7.))-.5);
  k+=ciel*uNuit*step(.93,r)*smoothstep(.10,.0,length(pp))*vec3(.85,.9,1.)*(.35+.5*hash(id+1.))*(.75+.25*sin(uT*(1.+3.*r)+r*50.));
  // lanternes de la terrasse
  float fl=.86+.14*n(vec2(uT*.09,.3))+.05*sin(uT*7.3);
  float h1=texture(uRelief,uLampe1).r,h2=texture(uRelief,uLampe2).r;
  vec2 e1=c+(uLampe1+uSouris*vec2(.020,.011)*(h1-.22)-c)*(1.+av*h1),e2=c+(uLampe2+uSouris*vec2(.020,.011)*(h2-.22)-c)*(1.+av*h2);
  vec2 a1=(u-e1)*vec2(uAspP,1.),a2=(u-e2)*vec2(uAspP,1.);
  float gl=exp(-dot(a1,a1)*420.)*.55+exp(-dot(a1,a1)*38.)*.20+exp(-dot(a2,a2)*700.)*.5+exp(-dot(a2,a2)*55.)*.16;
  k+=vec3(1.,.56,.19)*gl*fl*(.45+.8*uNuit)*(uHaut>.5?.42:1.);
  return k;
}

void main(){
  float A=uRes.x/uRes.y; vec2 m=uSouris; vec3 col=vec3(0); float prof=0.;
  float bas=uBascule;
  if(bas<1.){
    vec2 u=cadre(s,A,uAspF,vec2(.5,.46)); u=.5+(u-.5)/1.02+m*.0035;
    col=mix(texture(uA,u).rgb,texture(uB,u).rgb,uMix);
    col=pow(col,vec3(.82))*1.16; col=max(mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.14),0.);
    float t=texture(uTitre,s+m*vec2(.006,.004)).r*uTitreA*(1.-texture(uMask,u).r);
    vec3 enc=mix(vec3(1.,.93,.80),vec3(.93,.66,.42),smoothstep(.05,.42,s.y));
    col=mix(col,enc,t*.96);
  }
  if(bas>0.) col=mix(col,terrasse(s,A,prof),bas);

  // ---- vapeur qui sort du tajine
  vec2 q=(s-uPot)*vec2(A,-1.)/uLarg; q-=m*vec2(.05,.0)*max(q.y,0.);
  float h=max(q.y,0.);
  vec2 w=vec2(n(q*.10+vec2(.0,-uT*.030)),n(q*.10+vec2(.5,-uT*.024)))-.5;
  vec2 qq=q+w*vec2(1.5,.9)*smoothstep(-.1,1.6,h);
  float fb=fbm(qq*vec2(.17,.095)+vec2(uT*.006,uT*.052));
  float large=.62+h*.30;
  float col1=exp(-pow(abs(qq.x)/large,2.)*1.7)*smoothstep(-.18,.30,q.y)*exp(-h*.20);
  float vap=uOuvre*col1*smoothstep(.36,.80,fb)*1.05;
  // filets au repos, au bord du couvercle
  float f1=n(vec2(qq.x*.42+.1,qq.y*.07+uT*.045)); float bord=exp(-pow((abs(q.x)-.86)/.30,2.));
  vap+=uFil*bord*smoothstep(-.02,.22,q.y)*exp(-h*1.05)*smoothstep(.52,.86,f1)*.55;
  vec3 cv=mix(vec3(.60,.70,.88),vec3(1.,.82,.62),smoothstep(-.9,.9,q.x))*(.62+.5*fb);
  col=mix(col,cv,clamp(vap,0.,.93));

  // ---- le voile : la vapeur remplit l'ecran puis se dissipe
  if(uVoile>0.){
    vec2 z=(s-vec2(.5,.55))*vec2(A,1.); vec2 zw=z+.24*(vec2(n(z*.33+vec2(uT*.010,uT*.03)),n(z*.33+vec2(.4,uT*.026)))-.5);
    float g=fbm(zw*.42+vec2(0.,uT*.034)); float cr=fbm(zw*.95+vec2(.2,uT*.05));
    float seuil=mix(1.05,-.85,uVoile); float d=smoothstep(seuil-.10,seuil+.62,g+.22*(cr-.5)-(bas>.5?.30*(length(z)<2.?1.-length(z)*.7:0.):-.10));
    vec3 cf=mix(vec3(.60,.50,.47),vec3(1.,.91,.80),smoothstep(.28,.72,.6*g+.4*cr+.16*(.6-s.y)));
    cf=mix(cf,cf*vec3(.80,.78,.88),bas*.7);
    col=mix(col,cf,d*smoothstep(0.,.45,uVoile));
  }
  vec2 vg=(s-.5)*vec2(min(A,1.25),1.); col*=1.-.42*smoothstep(.36,.95,length(vg))*(1.-uVoile);
  col+=(hash(gl_FragCoord.xy+fract(uT)*61.)-.5)*.022;
  o=vec4(col,1);
}`;

const toile = $('#gl');
const gl = toile.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) secours(); else demarre().catch((e) => { console.error(e); secours(); });

function secours() {
  document.documentElement.classList.add('fixe');
  toile.hidden = true; $('.secours').hidden = false;
}

async function demarre() {
  const prog = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const lp = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(prog, i); U[name] = gl.getUniformLocation(prog, name); }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const texture = (rep) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const w = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    return t;
  };
  const envoie = (t, img) => { gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); };
  const lie = (nom, unite, t) => { gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[nom], unite); };
  const image = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return createImageBitmap(await r.blob()); };

  // bruit doux qui se repete sans couture
  const tBruit = texture(true); {
    const T = 256, px = new Uint8Array(T * T * 4), v = new Float32Array(T * T); let graine = 7; const al = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
    for (const [c, amp] of [[8, .5], [16, .27], [32, .15], [64, .08]]) {
      const g = Float32Array.from({ length: c * c }, al), I = new Uint8Array(T), J = new Uint8Array(T), W = new Float32Array(T);
      for (let x = 0; x < T; x++) { const f = x / T * c, i = f | 0, a = f - i; I[x] = i; J[x] = (i + 1) % c; W[x] = a * a * a * (a * (a * 6 - 15) + 10); }
      for (let y = 0; y < T; y++) { const h = I[y] * c, b = J[y] * c, wy = W[y]; for (let x = 0; x < T; x++) { const i = I[x], j = J[x], w = W[x], s = g[h + i] + (g[h + j] - g[h + i]) * w, t = g[b + i] + (g[b + j] - g[b + i]) * w; v[y * T + x] += amp * (s + (t - s) * wy); } }
    }
    let lo = 1, hi = 0; for (const k of v) { lo = Math.min(lo, k); hi = Math.max(hi, k); }
    v.forEach((k, i) => { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255 * (k - lo) / (hi - lo); px[i * 4 + 3] = 255; });
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tBruit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, T, T, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
  }

  const FORMATS = {
    d: { n: 90, masques: 46, aspF: 16 / 9, photo: 'large', aspP: 1.6, ancre: [.5, 1], l1: [.300, .757], l2: [.6175, .732], haut: 0 },
    m: { n: 60, masques: 31, aspF: 9 / 16, photo: 'haute', aspP: 1030 / 1288, ancre: [.60, .62], l1: [.6115, .531], l2: [.6115, .531], haut: 1 },
  };
  const relief = { large: 'relief-large', haute: 'relief-haut' };

  const tA = texture(), tB = texture(), tMask = texture(), tTitre = texture(), tPhoto = texture(), tRelief = texture(), tFond = texture();
  const place = [{ t: tA, i: -1 }, { t: tB, i: -1 }]; let iMask = -1;
  let F, cle, vues, masques, piste, echelle = 1;

  async function choisit(k) {
    cle = k; F = FORMATS[k]; vues?.fin(); masques?.fin(); place[0].i = place[1].i = iMask = -1;
    vues = serie(`${RACINE}assets/tajine/${k}`, F.n, 4, { attente: geste }); masques = serie(`${RACINE}assets/tajine/${k}-masque`, F.masques, 3, { attente: geste });
    const moi = k; piste = await fetch(`${RACINE}assets/tajine/${k}.json`).then((r) => r.json()); if (cle !== moi) return;
    await vues.premier; // la terrasse n'arrive qu'après le tajine : elle ne lui vole pas de débit
    const [ph, re, fo] = await Promise.all([image(`${RACINE}assets/terrasse-${F.photo}.webp`), image(`${RACINE}assets/${relief[F.photo]}.webp`), image(`${RACINE}assets/fond-${F.photo}.webp`)]);
    if (cle !== moi) return; envoie(tPhoto, ph); envoie(tRelief, re); envoie(tFond, fo); ph.close();
  }

  function titre() {
    const c = document.createElement('canvas'), W = c.width = Math.min(2048, toile.width), H = c.height = Math.round(W * innerHeight / innerWidth), x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const pose = (mot, cx, y, larg) => { x.font = '100px Marcellus, serif'; x.font = `${100 * larg / x.measureText(mot).width}px Marcellus, serif`; x.fillText(mot, cx, y); };
    const A = innerWidth / innerHeight; const ech = Math.min(1, 1 / A / 2.05); if (F.haut && A < .6) { pose('TAJ’IN', W * .5, H * .205, W * .66 * ech); pose('DARNA', W * .5, H * .292, W * .72 * ech); }
    else {
      x.font = '100px Marcellus, serif'; const g = x.measureText('TAJ’IN').width, d = x.measureText('DARNA').width, vide = F.haut ? H * .135 : Math.max(H * .205, W * .06);
      const t = Math.min(100 * (W * .465 - vide / 2) / Math.max(g, d), H * .26); x.font = `${t}px Marcellus, serif`; const y = F.haut ? H * (.46 - .172 * A) : H * (.314 + .024 * borne((W / H - .9) / .8));
      // les deux mots encadrent le bouton du couvercle, bien centre dans la page
      x.textAlign = 'right'; x.fillText('TAJ’IN', W * .5 - vide / 2, y); x.textAlign = 'left'; x.fillText('DARNA', W * .5 + vide / 2, y);
    }
    envoie(tTitre, c);
  }

  function taille() {
    const r = Math.min(devicePixelRatio || 1, 1.6) * echelle; const w = Math.round(toile.clientWidth * r), h = Math.round(toile.clientHeight * r);
    if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; gl.viewport(0, 0, w, h); }
    const k = innerWidth / innerHeight < .85 ? 'm' : 'd'; if (k !== cle) choisit(k).catch(console.error); titre();
  }
  taille(); document.fonts.load('100px Marcellus').then(titre, () => {}); addEventListener('resize', taille);
  await vues.premier;

  const souris = { x: 0, y: 0, vx: 0, vy: 0 };
  if (!calme) addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { souris.vx = e.clientX / innerWidth * 2 - 1; souris.vy = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  const voyage = $('.voyage'), textes = [...voyage.querySelectorAll('.texte')].map((el) => ({ el, de: +el.dataset.de, a: +el.dataset.a }));
  const cible = () => borne(-voyage.getBoundingClientRect().top / (voyage.offsetHeight - innerHeight));
  let p = cible(), avant = performance.now(), peint = false, lents = 0, vus = 0;

  function dessine(t) {
    requestAnimationFrame(dessine);
    if (voyage.getBoundingClientRect().bottom < 0) { avant = t; return; } // hors de l'ecran : la carte graphique se repose
    const dt = Math.min(.1, (t - avant) / 1000); avant = t; if (!piste) return;
    if (dt < .1 && ++vus > 30) { lents += dt > .027 ? 1 : -1; lents = Math.max(0, lents); if (lents > 45 && echelle > .55) { echelle *= .8; lents = 0; vus = 0; taille(); } }
    let c = cible(); if (c < .6) c = Math.round(c / .6 * (F.n - 1)) / (F.n - 1) * .6; // a l'arret, toujours une image nette
    p = calme ? c : p + (c - p) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(c - p) < 1e-5) p = c;
    const am = 1 - Math.exp(-dt * 4); souris.x += (souris.vx - souris.x) * am; souris.y += (souris.vy - souris.y) * am;
    const u = borne(p / .60), f = u * (F.n - 1);
    vues.vise(f); const a = vues.avant(f), b = vues.apres(f); const i0 = a < 0 ? b : a, i1 = b < 0 ? a : b;
    if (i0 >= 0) {
      for (const i of [i0, i1]) if (place[0].i !== i && place[1].i !== i) { const l = place[0].i === i0 || place[0].i === i1 ? place[1] : place[0]; envoie(l.t, vues.img(i)); l.i = i; }
      const A = place[0].i === i0 ? place[0] : place[1], B = place[0].i === i1 ? place[0] : place[1]; lie('uA', 0, A.t); lie('uB', 1, B.t); const x = i1 > i0 ? (f - i0) / (i1 - i0) : 0; gl.uniform1f(U.uMix, i1 - i0 > 1 ? Math.round(x) : x);
    }
    const titreA = 1 - pas(.055, .125, p);
    if (titreA > 0) { const fm = Math.min(f, F.masques - 1); masques.vise(fm); let m = masques.avant(fm + .5); if (m < 0) m = masques.apres(fm); if (m >= 0 && m !== iMask) { envoie(tMask, masques.img(m)); iMask = m; } }
    lie('uMask', 2, tMask); lie('uTitre', 3, tTitre); lie('uPhoto', 4, tPhoto); lie('uRelief', 5, tRelief); lie('uBruit', 6, tBruit); lie('uFond', 7, tFond);

    const j = Math.min(piste.length - 2, f | 0), fr = f - j, P = piste[j], Q = piste[j + 1], L = (k, i) => P[k][i] + (Q[k][i] - P[k][i]) * fr;
    const asp = toile.width / toile.height, kx = asp > F.aspF ? 1 : asp / F.aspF, ky = asp > F.aspF ? F.aspF / asp : 1;
    const ex = (x) => (x - .5) / kx + .5, ey = (y) => (1 - y - .46 * (1 - ky)) / ky;
    gl.uniform2f(U.uPot, ex(L('pot', 0)), ey(L('pot', 1))); gl.uniform1f(U.uLarg, Math.max(.05, (ex(L('r', 0)) - ex(L('l', 0))) * asp / 2));
    gl.uniform2f(U.uRes, toile.width, toile.height); gl.uniform1f(U.uT, calme ? 12 : t / 1000); gl.uniform2f(U.uSouris, souris.x, souris.y);
    gl.uniform1f(U.uAspF, F.aspF); gl.uniform1f(U.uAspP, F.aspP); gl.uniform2fv(U.uAncre, F.ancre); gl.uniform2fv(U.uLampe1, F.l1); gl.uniform2fv(U.uLampe2, F.l2); gl.uniform1f(U.uHaut, F.haut);
    gl.uniform1f(U.uTitreA, titreA); gl.uniform1f(U.uFil, 1 - pas(.18, .30, p));
    gl.uniform1f(U.uOuvre, pas(.17, .30, p) * (1 - .62 * pas(.34, .45, p) - .38 * pas(.60, .635, p)) + .5 * pas(.52, .60, p) * (1 - pas(.625, .64, p)));
    gl.uniform1f(U.uVoile, pas(.525, .625, p) * (1 - pas(.645, .81, p))); gl.uniform1f(U.uBascule, p > .635 ? 1 : 0);
    gl.uniform1f(U.uAvance, pas(.60, 1.02, p)); gl.uniform1f(U.uNuit, pas(.84, 1, p));
    gl.drawArrays(gl.TRIANGLES, 0, 3); if (i0 >= 0 && !peint) { peint = true; toile.classList.add('peint'); }
    const tn = p > .578 && p < .70 ? 'brume' : 'nuit'; if (voyage.dataset.ton !== tn) voyage.dataset.ton = tn;
    for (const x of textes) x.el.classList.toggle('vu', p >= x.de && p < x.a);
  }
  requestAnimationFrame(dessine);
}
