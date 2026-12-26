// une serie d'images : telechargee du plus grossier au plus fin, decodee seulement autour de la position courante
export function serie(dossier, n, garde, { attente, vite } = {}) {
  const blobs = new Array(n), prets = new Map(), encours = new Set(); let arret = false;
  const ordre = []; for (const p of [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += p) if (!ordre.includes(i)) ordre.push(i); if (!ordre.slice(0, 8).includes(n - 1)) ordre.splice(6, 0, n - 1);
  const co = navigator.connection, leger = co && (co.saveData || /2g|3g/.test(co.effectiveType || '')); // connexion lente : une image sur deux
    const essais = {}, file = [...new Set(ordre)].filter((i) => !leger || i % 2 === 0 || i === n - 1); let resolu; const premier = new Promise((r) => (resolu = r));
  const gros = Math.ceil(n / 4) + 1; let faits = 0; // d'abord une image sur quatre ; les autres quand le visiteur commence à défiler
    const ouvrier = async () => { while (file.length && !arret) { if (attente && faits >= gros) await attente; const i = file.shift(); faits++; if (i === undefined) return; try { const r = await fetch(`${dossier}/${String(i).padStart(3, '0')}.webp`, { priority: vite || i === 0 ? 'high' : 'low' }); if (r.ok) blobs[i] = await r.blob(); } catch { if ((essais[i] = (essais[i] || 0) + 1) < 4) { file.push(i); await new Promise((s) => setTimeout(s, 300)); } } if (i === 0) resolu(); } };
  for (let k = 0; k < 6; k++) ouvrier();
  const decode = (i) => { if (!blobs[i] || prets.has(i) || encours.has(i)) return; encours.add(i); createImageBitmap(blobs[i]).then((b) => { encours.delete(i); if (arret) return b.close(); prets.set(i, b); }, () => encours.delete(i)); };
  return {
    premier,
    vise(f) {
      const c = Math.round(Math.min(n - 1, Math.max(0, f))); for (let k = 0; k <= garde; k++) { decode(c + k); decode(c - k); }
      let trouve = blobs[c]; for (let k = 1; !trouve && k < n; k++) { for (const j of [c - k, c + k]) if (blobs[j]) { decode(j); trouve = true; break; } }
      if (prets.size > garde * 3 + 4) { const loin = [...prets.keys()].sort((a, b) => Math.abs(b - c) - Math.abs(a - c)); while (prets.size > garde * 3) { const k = loin.shift(); prets.get(k).close(); prets.delete(k); } }
    },
    avant(f) { let b = -1; for (const k of prets.keys()) if (k <= f && k > b) b = k; return b; },
    apres(f) { let b = 1e9; for (const k of prets.keys()) if (k >= f && k < b) b = k; return b === 1e9 ? -1 : b; },
    img: (i) => prets.get(i), fin() { arret = true; prets.forEach((b) => b.close()); prets.clear(); },
  };
}
