// Fabrique les six pages du site : node outils/construire.mjs
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARTE, VEDETTES } from './carte.mjs';
import { T, LANGUES, CHEMINS, INFOS } from './textes.mjs';
// SITE=https://www.exemple.com/ node outils/construire.mjs : adresses complètes. PUBLIC=1 : autorise Google.
const SITE = (process.env.SITE || '').replace(/\/?$/, '/').replace(/^\/$/, ''), PUBLIC = process.env.PUBLIC === '1';
const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHEM = JSON.parse(readFileSync(join(racine, 'assets/place.json'))).c;
const min = (k) => Math.round(CHEM[k].m / 75); // 4,5 km/h
const DEP = { koutoubia: '31.624150,-7.993050', souks: '31.627933,-7.988079', taxis: '31.624138,-7.991612', bahia: '31.62162,-7.98330' };
const trajet = (k) => INFOS.trajet + '&origin=' + encodeURIComponent(DEP[k]);
const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONES = {
  koutoubia: ic('<path d="M7 21V9h10v12M9.5 9V5h5v4M12 5V2.5M5 21h14M10.5 21v-4a1.5 1.5 0 013 0v4M9.5 12.5h5"/>'),
  souks: ic('<path d="M3 10h18l-1.6 9.2a1.5 1.5 0 01-1.5 1.3H6.1a1.5 1.5 0 01-1.5-1.3zM7 10c0-4 2-6.5 5-6.5S17 6 17 10M9 13.5v4M12 13.5v4M15 13.5v4"/>'),
  taxis: ic('<path d="M4 17v-4.2l2-5A2 2 0 017.9 6.5h8.2A2 2 0 0118 7.800l2 5V17zM4.500 12.500h15M9.500 6.500v-2h5v2M6 17v2M18 17v2M7.200 14.800h1.300M15.500 14.800h1.300"/>'),
  bahia: ic('<path d="M3 21V8.500L12 3l9 5.500V21M2 21h20M8.500 21v-6a3.500 3.500 0 017 0v6M7 11h.01M17 11h.01"/>'),
  ici: ic('<path d="M12 21.500s6.500-6 6.500-11a6.500 6.500 0 10-13 0c0 5 6.500 11 6.500 11z"/><circle cx="12" cy="10.500" r="2.300"/>'),
};
const plats = CARTE.flatMap((c) => c.plats);
const parNom = (n) => plats.find((x) => x.nom[0] === n);
const h = (s) => s.replace(/&(?!\w+;)/g, '&amp;').replace(/"/g, '&quot;');

function page(type, i) {
  const t = (x) => x[i].replace(/'/g, '’').replace(/« /g, '«&nbsp;').replace(/ »/g, '&nbsp;»').replace(/ ([?!:])/g, '&nbsp;$1').replace(/Jemaa el-Fna/g, '<span class="nw">Jemaa el-Fna</span>'), brut = (x) => x[i], ici = CHEMINS[type][i], b = '../'.repeat(ici.split('/').length - 1), acc = b + CHEMINS.accueil[i], carte = b + CHEMINS.carte[i];
  const a = acc || './', ancre = (x) => (type === 'accueil' ? '' : a) + '#' + x, venir = ancre('reserver');
  const relief = (src, alt, w = 1024, hh = 1024, plus = '') => `<div class="relief" data-relief${plus}><img src="${b}assets/${src}.webp" srcset="${b}assets/${src}-p.webp 640w, ${b}assets/${src}.webp ${w}w" sizes="(max-width: 820px) 64vw, 50vw" data-carte="${b}assets/${src}-relief.webp" alt="${h(alt.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " "))}" width="${w}" height="${hh}" loading="lazy" decoding="async"></div>`;
  const langues = LANGUES.map((l, k) => `<a href="${b + CHEMINS[type][k] || './'}" hreflang="${l}" lang="${l}"${k === i ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('');
  const liens = `<a href="${carte}"${type === 'carte' ? ' aria-current="page"' : ''}>${t(T.nav[0])}</a><a href="${ancre('a-propos')}">${t(T.nav[1])}</a><a href="${ancre('lieux')}">${t(T.nav[2])}</a><a href="${ancre('trouver')}">${t(T.nav[4])}</a><a href="${ancre('galerie')}">${t(T.nav[3])}</a>`;
  const ld = { '@context': 'https://schema.org', '@type': 'Restaurant', name: "Taj'in Darna", telephone: INFOS.tel, email: INFOS.mail, servesCuisine: ['Moroccan', 'International'], address: { '@type': 'PostalAddress', streetAddress: '50 Place Jemaa el-Fna', addressLocality: 'Marrakech', postalCode: '40000', addressCountry: 'MA' }, geo: { '@type': 'GeoCoordinates', latitude: 31.6255725, longitude: -7.987739 }, hasMap: INFOS.carte, ...(SITE && { url: SITE + ici, image: SITE + 'assets/partage.jpg', menu: SITE + CHEMINS.carte[i] }), currenciesAccepted: 'MAD', openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '07:00', closes: '01:00' }] };
  const tete = `<!doctype html>
<html lang="${LANGUES[i]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${h(brut(type === 'carte' ? T.titreCarte : T.titre))}</title>
<meta name="description" content="${h(brut(type === 'carte' ? T.descCarte : T.desc))}">
${PUBLIC ? '' : '<meta name="robots" content="noindex">\n'}<meta name="theme-color" content="#0b0d14">
<meta property="og:title" content="${h(brut(type === 'carte' ? T.titreCarte : T.titre))}">
<meta property="og:description" content="${h(brut(type === 'carte' ? T.descCarte : T.desc))}">
<meta property="og:type" content="restaurant">
${SITE ? `<link rel="canonical" href="${SITE + ici}">\n<meta property="og:url" content="${SITE + ici}">\n<meta property="og:image" content="${SITE}assets/partage.jpg">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}<link rel="icon" href="${b}assets/icone.png">
${LANGUES.map((l, k) => `<link rel="alternate" hreflang="${l}" href="${SITE ? SITE + CHEMINS[type][k] : b + CHEMINS[type][k] || './'}">`).join('\n')}${type === 'accueil' ? `\n<link rel="preload" as="image" href="${b}assets/tajine/m/000.webp" media="(max-aspect-ratio: 849/1000)">\n<link rel="preload" as="image" href="${b}assets/tajine/d/000.webp" media="(min-aspect-ratio: 85/100)">` : ''}
<link rel="preload" href="${b}assets/fonts/marcellus.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${b}style.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body class="${type}">
<a class="sr saut" href="#contenu">${t(T.aller)}</a>
<header class="top" data-ton="${type === 'carte' ? 'matin' : 'nuit'}">
  <a class="logo" href="${a}" aria-label="Taj'in Darna"><span></span></a>
  <nav class="liens" aria-label="Navigation">${liens}</nav>
  <div class="langues">${langues}</div>
  <a class="btn" href="${venir}">${t(T.reserver)}</a>
  <button class="ouvre" type="button" aria-expanded="false" aria-controls="volet">${t(T.menu)}</button>
</header>
<div class="volet" id="volet" hidden><button class="ferme" type="button">${t(T.fermer)}</button><nav>${liens}</nav><div class="langues">${langues}</div></div>
`;
  const pied = `<footer class="pied">
  <span class="logo" role="img" aria-label="Taj'in Darna"><span></span></span>
  <p>50 place Jemaa el-Fna, Marrakech</p>
  <nav aria-label="Navigation">${liens}</nav>
  <div class="langues">${langues}</div>
</footer>
`;
  if (type === 'carte') {
    const ligne = (x) => `<li${x.v ? ' data-v' : ''}${x.photo ? ' class="avec"' : ''}>${x.photo ? `<img src="${b}assets/plats/${x.photo}-p.webp" alt="" width="640" height="640" loading="lazy" decoding="async">` : ''}<div><h3>${t(x.nom)}</h3>${x.detail ? `<p>${t(x.detail)}</p>` : ''}</div><b>${x.prix}</b></li>`;
    return tete + `<main id="contenu" class="page-carte">
  <div class="carte-tete"><h1>${t(T.nav[0])}</h1><p>${t(T.carteIntro)}</p>
    <label class="bascule"><input type="checkbox" id="vege"><i></i>${t(T.vege)}</label><p class="vege-note" hidden>${t(T.vegeNote)}</p></div>
  <nav class="rubriques" aria-label="${t(T.rubriques)}">${CARTE.map((c) => `<a href="#${c.id}">${t(c.nom)}</a>`).join('')}</nav>
  ${CARTE.map((c) => `<section id="${c.id}" class="rubrique"><div class="rub-titre"><h2>${t(c.nom)}</h2>${c.note ? `<p>${t(c.note)}</p>` : ''}</div><ul>${c.plats.map(ligne).join('')}</ul></section>`).join('\n  ')}
  <p class="fin-carte"><a class="btn plein" href="${a}#reserver">${t(T.reserverTable)}</a></p>
</main>
${pied}<script type="module" src="${b}js/site.js"></script>
</body>
</html>
`;
  }
  const form = CARTE[0].plats.slice(0, 4), v = VEDETTES.map((k) => plats.find((x) => x.photo === k)), avec = [parNom('Pâtisserie marocaine'), parNom('Virgin mojito'), parNom("Jus d'orange")];
  return tete + `<main id="contenu">
  <section class="voyage" data-ton="nuit">
    <div class="scene">
      <img class="secours" src="${b}assets/terrasse-large.webp" alt="" hidden>
      <picture class="affiche"><source media="(max-aspect-ratio: 849/1000)" srcset="${b}assets/tajine/m/000.webp"><img src="${b}assets/tajine/d/000.webp" alt="" fetchpriority="high"></picture>
      <canvas id="gl" aria-hidden="true"></canvas>
      <h1 class="sr">${brut(T.h1)}</h1>
      <div class="texte debut" data-de="-1" data-a=".075"><p>${t(T.accroche)}</p><div class="debut-d"><a class="lien" href="${carte}">${t(T.menuCourt)}</a><span class="defile">${t(T.defile)}</span></div></div>
      <div class="texte plat" data-de=".425" data-a=".545"><h2>${t(T.plat[0])}</h2><p>${t(T.plat[1])}</p><p class="prix">110 DH</p></div>
      <div class="texte fin" data-de=".80" data-a="2"><h2>${t(T.place[0])}</h2><p>${t(T.place[1])}</p>
        <div class="actions"><a class="btn plein" href="#reserver">${t(T.reserverTable)}</a><a class="lien" href="${carte}">${t(T.touteCarte)}</a></div></div>
    </div>
  </section>

  <section class="matin" data-ton="matin">
    <div class="matin-img">${relief('lieux/petit-dejeuner', t(CARTE[0].nom), 1200, 1500)}</div>
    <div class="matin-txt"><h2>${t(T.matin[0])}</h2><p class="chapo">${t(T.matin[1])}</p>
      <ul class="formules">${form.map((x) => `<li><h3>${t(x.nom)}</h3><b>${x.prix} DH</b><p>${t(x.detail)}</p></li>`).join('')}</ul></div>
  </section>

  <section class="midi" data-ton="midi">
    <div class="midi-tete"><h2>${t(T.midi[0])}</h2><p>${t(T.midi[1])}</p></div>
    <div class="manege" role="group" aria-roledescription="carousel" aria-label="${t(T.nav[0])}">
      <div class="piste">${v.map((x, k) => `<div class="assiette" data-k="${k}">${relief('plats/' + x.photo, t(x.nom))}</div>`).join('')}</div>
    </div>
    <div class="legende"><button type="button" class="fleche" data-pas="-1" aria-label="${t(T.prec)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="legendes" aria-live="polite">${v.map((x, k) => `<div data-k="${k}"${k ? ' hidden' : ''}><h3>${t(x.nom)}</h3><p>${x.detail ? t(x.detail) : ''}</p><b>${x.prix} DH</b></div>`).join('')}</div>
      <button type="button" class="fleche" data-pas="1" aria-label="${t(T.suiv)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
    <p class="vers"><a class="btn clair" href="${carte}">${t(T.touteCarte)}</a></p>
  </section>

  <section class="the" data-ton="the">
    <div class="scene"><canvas id="the" role="img" aria-label="${h(brut(T.serveur))}" data-mots="${h(brut(T.theMots))}" data-mots-larges="${h(brut(T.theMotsLarges))}"></canvas>
      <div class="texte the1" data-de="-1" data-a=".20"><h2>${t(T.the[0])}</h2><p>${t(T.the[1])}</p><p class="prix">${t(parNom('Thé').nom)}, ${parNom('Thé').prix} DH</p></div>
      <div class="texte the1 the2" data-de=".715" data-a=".905"><h2>${t(T.the[2])}</h2><ul>${avec.map((x) => `<li><span>${t(x.nom)}</span><b>${x.prix} DH</b></li>`).join('')}</ul></div>
    </div>
  </section>

  <section class="propos" id="a-propos" data-ton="propos">
    <div class="propos-img"><img src="${b}assets/lieux/rez.webp" alt="${h(brut(T.maison))}" width="1024" height="1024" loading="lazy" decoding="async">${relief('lieux/service', brut(T.service))}</div>
    <div class="propos-txt"><h2>${t(T.propos[0])}</h2><p class="chapo">${t(T.propos[1])}</p><p>${t(T.propos[2])}</p>
      <div class="fete"><p>${t(T.propos[3])}</p><a class="btn clair" href="https://wa.me/${INFOS.tel.slice(1)}?text=${encodeURIComponent(brut(T.proposMessage))}" target="_blank" rel="noopener">${t(T.propos[4])}</a></div></div>
  </section>

  <section class="lieux" id="lieux" data-ton="lieux">
    <div class="lieux-txt"><h2>${t(T.lieux[0])}</h2>
      <div class="onglets" role="tablist" aria-label="${t(T.nav[2])}">${T.lieux.slice(1).map((x, k) => `<button type="button" role="tab" id="o${k}" aria-controls="p${k}" aria-selected="${!k}"${k ? ' tabindex="-1"' : ''}><strong>${t(x[0])}</strong><span>${t(x[1])}</span></button>`).join('')}</div></div>
    <div class="lieux-img">${['terrasse-jour', 'terrasse-nuit', 'salle', 'ombre'].map((f, k) => `<div role="tabpanel" id="p${k}" aria-labelledby="o${k}"${k ? ' inert' : ' class="vu"'}>${relief('lieux/' + f, t(T.lieux[k + 1][0]))}</div>`).join('')}</div>
  </section>

  <section class="trouver" id="trouver" data-ton="resa" data-etat="choix">
    <p class="attente" role="status">${t(T.attente)}</p>
    <canvas tabindex="0" role="img" aria-label="${h(brut(T.maquette))}"></canvas>
    <div class="etiquettes" aria-hidden="true">${Object.entries(T.departs).map(([k, x]) => `<span class="etiquette" data-k="${k}">${t(x)}</span>`).join('')}<span class="etiquette resto" data-k="resto"><i></i></span></div>
    <div class="trouver-txt"><h2>${t(T.trouver[0])}</h2><p class="chapo">${t(T.trouver[1])}</p></div>
    <div class="quai">
      <div class="choix"><div class="choix-tete"><h3 id="question">${t(T.question)}</h3><a class="ici" href="${INFOS.trajet}" target="_blank" rel="noopener">${ICONES.ici}${t(T.maPosition)}</a></div>
        <div class="departs" role="group" aria-labelledby="question">${Object.entries(T.departs).map(([k, x]) => `<button type="button" data-k="${k}" aria-pressed="false" data-arrivee="${h(min(k) + ' ' + brut(T.apied) + ' ' + brut(T.depuis[k]))}" data-carte="${h(trajet(k))}">${ICONES[k]}<span><strong>${t(x)}</strong><small>${min(k)} ${t(T.apied)}</small></span></button>`).join('')}</div></div>
      <div class="arrivee" role="status" hidden><p><strong>${t(T.arrive)}</strong><span></span></p><div><a class="btn plein" href="${INFOS.trajet}" target="_blank" rel="noopener">${t(T.ouvrirMaps)}</a><button type="button" class="btn autre">${t(T.autre)}</button></div></div>
    </div>
    <p class="credit"><span>${t(T.glisser)}</span> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></p>
  </section>

  <section class="galerie" id="galerie" data-ton="matin">
    <div class="scene"><div class="gal-titre"><h2>${t(T.galerie)}</h2><p>${t(T.galerieAide)}</p></div>
      <div class="couloir">${T.photos.map(([s, p, x], k) => `<button type="button" class="tirage" data-x="${p[0]}" data-y="${p[1]}" data-l="${p[2]}" data-r="${(s[0] / s[1]).toFixed(3)}"><img src="${b}assets/galerie/${String(k + 1).padStart(2, '0')}.webp" srcset="${b}assets/galerie/${String(k + 1).padStart(2, '0')}-p.webp 640w, ${b}assets/galerie/${String(k + 1).padStart(2, '0')}.webp ${s[0]}w" sizes="(max-width: 820px) 40vw, 40vw" alt="${h(brut(x))}" width="${s[0]}" height="${s[1]}" loading="lazy" decoding="async"></button>`).join('')}</div></div>
    <dialog class="grand" aria-label="${t(T.nav[3])}"><img alt=""><p></p><button type="button" class="fleche" data-pas="-1" aria-label="${t(T.photoPrec)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="fleche" data-pas="1" aria-label="${t(T.photoSuiv)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><button type="button" class="fermer">${t(T.fermer)}</button></dialog>
  </section>

  <section class="resa" id="reserver" data-ton="resa">
    <div class="resa-g"><h2>${t(T.resa[0])}</h2>
      <form id="resa" novalidate data-tel="${INFOS.tel.slice(1)}" data-message="${h(brut(T.message))}" data-nom="${brut(T.nomCourt)}" data-manque="${h(brut(T.manque))}">
        <label class="large">${t(T.champs.nom)}<input name="nom" autocomplete="name" required></label>
        <label>${t(T.champs.date)}<input name="date" type="date" required></label>
        <label>${t(T.champs.heure)}<input name="heure" type="time" step="900" value="19:30" required></label>
        <div class="pers" role="group" aria-label="${t(T.champs.pers)}"><span>${t(T.champs.pers)}</span><div><button type="button" data-n="-1" aria-label="${t(T.champs.pers)} -1">−</button><output name="pers">2</output><button type="button" data-n="1" aria-label="${t(T.champs.pers)} +1">+</button></div></div>
        <fieldset><legend>${t(T.champs.ou)}</legend>${T.choixOu.map((x, k) => `<label><input type="radio" name="ou" value="${h(t(x))}"${k ? '' : ' checked'}><span>${t(x)}</span></label>`).join('')}</fieldset>
        <p class="erreur" role="alert" hidden></p>
        <button class="btn plein large" type="submit">${t(T.envoyer)}</button>
        <p class="note large">${t(T.resa[1])}</p>
      </form></div>
    <div class="resa-d"><img src="${b}assets/lieux/assiette.webp" alt="${h(brut(T.assiette))}" width="1200" height="1500" loading="lazy" decoding="async">
      <dl><div><dt>${t(T.adresse)}</dt><dd>50 place Jemaa el-Fna, Marrakech<br><a href="${INFOS.carte}" target="_blank" rel="noopener">${t(T.itineraire)}</a></dd></div>
        <div><dt>${t(T.ouvert)}</dt><dd>${T.horaires.map(t).join('<br>')}</dd></div>
        <div><dt>${t(T.contact)}</dt><dd><a href="tel:${INFOS.tel}">${INFOS.telVu}</a><br><a href="mailto:${INFOS.mail}">${INFOS.mail}</a></dd></div></dl></div>
  </section>
</main>
${pied}<script type="module" src="${b}js/voyage.js"></script>
<script type="module" src="${b}js/site.js"></script>
<script type="module" src="${b}js/maquette.js"></script>
</body>
</html>
`;
}
for (const type of ['accueil', 'carte']) LANGUES.forEach((_, i) => { const d = join(racine, CHEMINS[type][i]); mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'index.html'), page(type, i)); });
writeFileSync(join(racine, '404.html'), `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Taj’in Darna</title><style>html{background:#96330f;color:#f6e8d0;font:400 1.1rem/1.6 system-ui,sans-serif}body{min-height:100vh;margin:0;display:grid;place-content:center;gap:34px;padding:24px}h1{font:400 clamp(2rem,6vw,3.6rem)/1.1 Georgia,serif;margin:0 0 6px}a{color:inherit;text-underline-offset:5px}</style>${LANGUES.map((l, i) => `<div lang="${l}"><h1>${T.introuvable[0][i]}</h1><a href="${(SITE || '/') + CHEMINS.accueil[i]}">${T.introuvable[1][i]}</a></div>`).join('')}</html>\n`);
if (SITE) writeFileSync(join(racine, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.values(CHEMINS).flat().map((c) => `<url><loc>${SITE + c}</loc></url>`).join('')}</urlset>\n`);
console.log('6 pages');
