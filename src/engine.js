/* ===================== MOTEUR DE SIMULATION ===================== */
if (typeof module !== 'undefined' && typeof PACKS === 'undefined') {
  Object.assign(globalThis, require('./data.js'));
}
const ENG = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r2 = x => Math.round(x * 100) / 100;
  function rng(seed) {
    let a = (seed ^ 0x9E3779B9) >>> 0; a = Math.imul(a ^ a >>> 16, 0x45d9f3b) >>> 0; a = Math.imul(a ^ a >>> 16, 0x45d9f3b) >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const GAMME = { eco: { cout: 0.7, q: 0.88, attr: 0.98, t: 0.8, nom: 'Économique' }, std: { cout: 1, q: 1, attr: 1, t: 1, nom: 'Standard' }, prem: { cout: 1.45, q: 1.12, attr: 1.04, t: 1.1, nom: 'Premium' } };
  const STOCKP = ['coiffure', 'esthetique', 'prothese'], PORT = 25;
  // paramètres du métier, avec les réglages éventuels de l'enseignant
  // versions du sujet : mêmes métiers, chiffres différents (produits, charges fixes, salaire, fréquentation)
  const VARIANTS = {
    A: { prod: 1, fix: 1, sal: 0, cli: 1 },
    B: { prod: 1.15, fix: 0.9, sal: 0.3, cli: 0.92 },
    C: { prod: 0.88, fix: 1.12, sal: -0.2, cli: 1.08 },
    D: { prod: 1.25, fix: 1.05, sal: 0.5, cli: 0.95 },
    E: { prod: 0.95, fix: 1.2, sal: 0.2, cli: 1.12 }
  };
  const DOSC = new WeakMap(), PKC = new WeakMap();
  const cacheOf = (W, g) => { let m = W.get(g); if (!m) { m = {}; W.set(g, m); } return m; };
  function dossierOf(g, id) {
    const D = typeof DOSSIER !== 'undefined' && DOSSIER[id]; if (!D) return null;
    const L = g.variant || 'A'; if (L === 'A') return D;
    const cache = cacheOf(DOSC, g); if (cache[id]) return cache[id];
    const V = VARIANTS[L], jit = key => 0.95 + (hash(L + id + key) % 1000) / 10000;
    const fmt = x => (Math.round(x * 100) / 100).toString().replace('.', ',');
    const produits = {};
    for (const [k, lines] of Object.entries(D.produits)) produits[k] = lines.map((ln, i) => {
      const f = V.prod * jit(k + i); const m = /(\d+(?:,\d+)?) €/.exec(ln[1]);
      if (m) { const old = parseFloat(m[1].replace(',', '.')); const neu = old >= 5 ? Math.max(1, Math.round(old * f)) : Math.round(old * f * 100) / 100; return [ln[0], ln[1].replace(m[0], fmt(neu) + ' €'), ln[2], r2(ln[3] * neu / old)]; }
      return [ln[0], ln[1], ln[2], r2(ln[3] * f)];
    });
    return cache[id] = { ...D, fixes: D.fixes.map((x, i) => [x[0], Math.round(x[1] * V.fix * jit('f' + i))]), produits, clientsSem: Math.round(D.clientsSem * V.cli) };
  }
  function PK(g, id) {
    const cache = cacheOf(PKC, g); if (cache[id]) return cache[id];
    return cache[id] = PK0(g, id);
  }
  function PK0(g, id) {
    let b = PACKS[id];
    const L = g.variant || 'A';
    if (L !== 'A' && VARIANTS[L]) {
      const V = VARIANTS[L], D0 = DOSSIER[id], D = dossierOf(g, id);
      const fixes = D.fixes.reduce((a, x) => a + x[1], 0), sal = r2(b.salaire + V.sal);
      const cr = (mat, salH, fx, cli, p) => mat + salH * 1.3 / 60 * p.min + fx / cli;
      b = { ...b, fixes, salaire: sal, prestations: b.prestations.map(p => {
        const mat = D.produits[p.k] ? r2(D.produits[p.k].reduce((a, x) => a + x[3], 0)) : r2(p.mat * V.prod);
        const old = cr(p.mat, PACKS[id].salaire, PACKS[id].fixes, D0.clientsSem, p), neu = cr(mat, sal, fixes, D.clientsSem, p);
        return { ...p, mat, base: Math.round(p.base * V.cli * 10) / 10, ref: Math.round(p.ref * neu / old * 2) / 2 };
      }) };
    }
    const c = g.custom && g.custom[id]; if (!c) return b;
    return { ...b, tresor: c.tresor > 0 ? +c.tresor : b.tresor, tva: c.tva >= 0 && c.tva !== '' && c.tva !== null ? +c.tva : b.tva, salaire: c.mensuel > 0 ? Math.round(c.mensuel / 151.67 * 100) / 100 : b.salaire,
      prestations: b.prestations.map(p => ({ ...p, ref: c.refs && c.refs[p.k] > 0 ? +c.refs[p.k] : p.ref })) };
  }
  const stockOn = (g, f) => !!g.options.stock && STOCKP.includes(f.pack);
  const kitPrice = (g, f, p) => r2(p.mat * GAMME[f.gamme].cout * g.mods.cout);
  // qualité de service (moyenne géométrique, ~1 = normal) : compétence, humeur de l'équipe, disponibilité, réputation
  function svcQ(f) {
    const st = f.staff.length ? f.staff : [{ skill: 1, mot: 70, boost: 0 }];
    const skill = st.reduce((a, x) => a + x.skill, 0) / st.length;
    const mood = clamp(st.reduce((a, x) => a + clamp(x.mot + (x.boost || 0), 0, 110), 0) / st.length / 70, 0.5, 1.3);
    const L = f.results[f.results.length - 1];
    let dispo = 1;
    if (L) { const sv = Object.values(L.served || {}).reduce((a, b) => a + b, 0), ls = Object.values(L.lost || {}).reduce((a, b) => a + b, 0); dispo = 1 - 0.8 * (ls / Math.max(1, sv + ls)); }
    const rep = 0.5 + f.rep / 100;
    return { serv: Math.sqrt(skill * mood), rep, dispo };
  }
  const surcharge = f => f.cash < -1500 ? 20 : f.cash < 0 ? 10 : 0;
  const CHARGES = 0.30, ANNONCE = 150, FORMATION = 250, ENQUETE = 50, ETUDE = 40, PSY = 60, SEGETUDE = 50;
  // Segments de clientèle (métiers non simplifiés) : sensibilité au prix et préférence de gamme
  const SEGS = {
    eco: { nom: 'Petit budget', eM: 1.45, fit: { eco: 1.5, std: 1, prem: 0.5 }, repW: 0.7, attente: 'des prix bas, une prestation simple et rapide', px: 0.8 },
    std: { nom: 'Clientèle classique', eM: 1, fit: { eco: 0.95, std: 1, prem: 0.85 }, repW: 1, attente: 'un bon rapport qualité-prix', px: 1 },
    prem: { nom: 'Clientèle exigeante', eM: 0.4, fit: { eco: 0.3, std: 0.7, prem: 1.8 }, repW: 1.5, attente: 'des produits haut de gamme, un accueil soigné, une équipe motivée ; le prix compte peu', px: 1.4 }
  };
  // Difficulté 1 (facile) à 5 (expert)
  const DIFF = {
    1: { dem: 1.1, prod: 1.15, sens: 0.75, rep: 60, stock: 3, liv: 0.1, fact: 0.15, mot: 0.6 },
    2: { dem: 1.05, prod: 1.08, sens: 0.87, rep: 56, stock: 2.5, liv: 0.17, fact: 0.22, mot: 0.8 },
    3: { dem: 0.98, prod: 0.97, sens: 1.05, rep: 52, stock: 2, liv: 0.25, fact: 0.3, mot: 1 },
    4: { dem: 0.95, prod: 0.93, sens: 1.15, rep: 50, stock: 1.7, liv: 0.3, fact: 0.35, mot: 1.15 },
    5: { dem: 0.92, prod: 0.9, sens: 1.28, rep: 47, stock: 1.5, liv: 0.35, fact: 0.4, mot: 1.3 }
  };
  const DF = g => DIFF[g.options?.diff || 3];
  const DIFF_NOMS = { 1: 'Découverte', 2: 'Facile', 3: 'Normal', 4: 'Difficile', 5: 'Expert' };
  const segsOf = g => g.segs || { eco: 0.3, std: 0.5, prem: 0.2 };
  const openOf = g => g.segOpen || { one: 0.5, two: 0.3, all: 0.2 };
  const NEIGH = { eco: ['std'], std: ['eco', 'prem'], prem: ['std'] };
  // groupes de clients : segment d'origine + gammes qu'ils acceptent (1, 2 ou 3)
  function segGroups(g) {
    const sg = segsOf(g), op = openOf(g), out = [];
    for (const [sid, share] of Object.entries(sg)) {
      out.push([sid, share * op.one, [sid]]);
      for (const nb of NEIGH[sid]) out.push([sid, share * op.two / NEIGH[sid].length, [sid, nb]]);
      out.push([sid, share * op.all, ['eco', 'std', 'prem']]);
    }
    return out;
  }

  function newGame(opts) {
    const seed = opts.seed ?? Math.floor(Math.random() * 1e9);
    const r = rng(seed);
    const sc = pick(r, SCENARIOS);
    const weeks = opts.weeks || 8;
    const dem = 0.92 + r() * 0.16;
    // 2 évènements automatiques tirés au hasard
    const pool = ['fete', 'fournisseur', 'lowcost', 'smic', 'greve', 'presse', 'maladie'];
    const auto = [];
    const wk = [Math.max(2, Math.round(weeks * 0.4)) + Math.floor(r() * 2), Math.max(3, Math.round(weeks * 0.7)) + Math.floor(r() * 2)];
    for (const w of wk) { let e; do { e = pick(r, pool); } while (auto.some(a => a.id === e)); if (w <= weeks) auto.push({ week: w, id: e }); }
    return {
      v: 1, code: opts.code, seed, packs: opts.packs, weeks, week: 1, phase: 'lobby',
      variant: VARIANTS[opts.variant] ? opts.variant : pick(r, Object.keys(VARIANTS)), custom: opts.custom || null, options: { net: ['auto', 'peer', 'relay'].includes(opts.net) ? opts.net : 'auto', stock: opts.stock !== false, seuils: opts.seuils !== false, aide: opts.aide ?? (opts.guide === false ? 0 : 2), guide: (opts.aide ?? (opts.guide === false ? 0 : 2)) > 0, paie: opts.paie !== false, auto: true, aideCout: (opts.aide ?? 2) === 2, qcm: opts.qcm !== false, indiceMax: opts.indiceMax || 3, diff: opts.diff || 3, taux: opts.taux || 0.02, duree: opts.duree || 480, brief: opts.brief ?? 300 },
      scenario: { id: sc.id, nom: sc.nom, courbe: sc.courbe, sens: sc.sens, dem },
      segOpen: { one: 0.5, two: 0.3, all: 0.2 },
      segs: (() => { const e = r2(0.22 + r() * 0.18), pm = r2(0.14 + r() * 0.16); return { eco: e, prem: pm, std: r2(1 - e - pm) }; })(),
      events: auto, mods: { cout: 1, lowcost: false, smic: 1 }, news: [],
      firms: {}, order: [], history: [], deadline: null
    };
  }

  function mkStaff(r, pack, i, wsr) {
    return {
      id: 's' + Math.floor(r() * 1e9).toString(36), nom: pick(r, PRENOMS),
      wage: pack.salaire, skill: r2(0.92 + r() * 0.16), mot: Math.round(66 + r() * 10), boost: 0, fatigue: 10,
      wsr: wsr ?? (5 + Math.floor(r() * 5)), wish: pick(r, ['salaire', 'salaire', 'salaire', 'formation', 'reconnaissance', 'horaires']),
      raises: [], newbie: 0, low: 0, since: 0
    };
  }

  function addFirm(g, token, student, nomEnt, packId) {
    const pack = PK(g, packId);
    const r = rng(g.seed ^ hash(token));
    const staff = []; const used = new Set();
    for (let i = 0; i < pack.nbSal; i++) { let s; do { s = mkStaff(r, pack, i); } while (used.has(s.nom)); used.add(s.nom); staff.push(s); }
    const prices = {}; pack.prestations.forEach(p => prices[p.k] = Math.round(p.ref * 0.85 * 2) / 2);
    const stock = {}; pack.prestations.forEach(p => stock[p.k] = Math.round(p.base * DF(g).stock));
    g.firms[token] = {
      token, student: String(student).slice(0, 30), nom: String(nomEnt).slice(0, 40), pack: packId,
      cash: pack.tresor, rep: DF(g).rep, pub: 130, prices, gamme: 'std', horaires: 'normal', ot: 0,
      staff, candidates: [], cum: { ca: 0, res: 0 }, results: [], diag: [], qcm: [], seenQ: [], hints: [],
      validated: false, dec: null, rank: null, prevRank: null, avatar: null, stock, order: null, docs: null, loan: null, paie: mkPaie(r, pack, staff[0]), paieRes: null
    };
    // prix de départ : 12, 15 ou 20 % SOUS le coût de revient, tiré au hasard pour chaque prestation
    const cr0 = coutRevient(g, g.firms[token]);
    pack.prestations.forEach(p => { g.firms[token].prices[p.k] = Math.max(1, Math.round(cr0[p.k].total * (1 - pick(r, [0.12, 0.15, 0.2])) * 2) / 2); });
    g.order.push(token);
    return g.firms[token];
  }

  // Bulletin de paie avec une erreur à trouver
  function mkPaie(r, pack, s) {
    const t = s.wage, hs = 8;
    const base = r2(151.67 * t), sup = r2(hs * t * 1.25), brut = r2(base + sup), cot = r2(brut * 0.22), net = r2(brut - cot);
    const L = [
      { lib: 'Salaire de base', det: `151,67 h × ${t.toFixed(2).replace('.', ',')} €`, v: base },
      { lib: 'Heures supplémentaires (majorées de 25 %)', det: `${hs} h × ${t.toFixed(2).replace('.', ',')} € × 1,25`, v: sup },
      { lib: 'Salaire brut', det: 'base + heures supplémentaires', v: brut },
      { lib: 'Cotisations salariales (22 % du brut)', det: '22 % × brut', v: cot },
      { lib: 'Net à payer', det: 'brut − cotisations', v: net }
    ];
    const kind = Math.floor(r() * 5);
    let err;
    if (kind === 0) { L[0].v = r2(151.67 * (t - 0.5)); L[2].v = r2(L[0].v + sup); L[3].v = r2(L[2].v * 0.22); L[4].v = r2(L[2].v - L[3].v); err = 0; }
    else if (kind === 1) { L[1].v = r2(hs * t * 1.1); L[2].v = r2(base + L[1].v); L[3].v = r2(L[2].v * 0.22); L[4].v = r2(L[2].v - L[3].v); err = 1; }
    else if (kind === 2) { L[2].v = r2(brut - 50); L[3].v = r2(L[2].v * 0.22); L[4].v = r2(L[2].v - L[3].v); err = 2; }
    else if (kind === 3) { L[3].v = r2(brut * 0.32); L[4].v = r2(brut - L[3].v); err = 3; }
    else { L[4].v = r2(brut - cot - 40); err = 4; }
    return { nom: s.nom, id: s.id, taux: t, lines: L, err };
  }

  // Coût de revient unitaire (pédagogique) sur la base de la semaine
  function coutRevient(g, f, normal) {
    const pack = PK(g, f.pack);
    const salH = f.staff.reduce((s, x) => s + x.wage, 0) / Math.max(1, f.staff.length);
    const coutMin = salH * (1 + CHARGES) / 60;
    const last = normal ? null : f.results[f.results.length - 1];
    const units = last ? Math.max(1, pack.prestations.reduce((s, p) => s + last.served[p.k], 0)) : pack.prestations.reduce((s, p) => s + p.base, 0);
    const minTot = last ? pack.prestations.reduce((s, p) => s + last.served[p.k] * p.min, 0) : pack.prestations.reduce((s, p) => s + p.base * p.min, 0);
    const out = {};
    for (const p of pack.prestations) {
      const mat = p.mat * GAMME[f.gamme].cout * g.mods.cout;
      const tg = pack.simple ? 1 : GAMME[f.gamme].t; const mo = coutMin * p.min * tg;
      const fixe = pack.fixes * (p.min / Math.max(1, minTot));
      out[p.k] = { mat: r2(mat), mo: r2(mo), fixe: r2(fixe), total: r2(mat + mo + fixe) };
    }
    out.coutMin = r2(coutMin);
    return out;
  }

  function defaultDec(f) {
    return { prices: { ...f.prices }, raises: {}, primes: {}, fire: [], hire: null, annonce: false, ot: 0, training: null, pub: 0, gamme: f.gamme, horaires: f.horaires, survey: false, interviews: false, study: false, segstudy: false, psy: false, order: {}, contest: false, loan: 0, diag: '' };
  }

  function sanitizeDec(g, f, d) {
    const pack = PK(g, f.pack); const out = defaultDec(f);
    if (!d || typeof d !== 'object') return out;
    for (const p of pack.prestations) { const v = Number(d.prices?.[p.k]); if (isFinite(v) && v > 0) out.prices[p.k] = clamp(r2(v), 1, p.ref * 5); }
    const ids = new Set(f.staff.map(s => s.id));
    for (const [k, v] of Object.entries(d.raises || {})) if (ids.has(k) && [3, 5, 10].includes(+v)) out.raises[k] = +v;
    for (const [k, v] of Object.entries(d.primes || {})) if (ids.has(k) && [50, 100, 200].includes(+v)) out.primes[k] = +v;
    out.fire = (d.fire || []).filter(x => ids.has(x)).slice(0, 3);
    if (d.hire && f.candidates.some(c => c.id === d.hire)) out.hire = d.hire;
    out.annonce = !!d.annonce;
    out.interviews = !!d.interviews; out.psy = !!d.psy; out.contest = !!d.contest;
    if (!f.loan && [1000, 2000, 3000].includes(+d.loan) && g.week < g.weeks) out.loan = +d.loan;
    if (stockOn(g, f)) for (const p of pack.prestations) { const q = Math.floor(Number(d.order?.[p.k])); if (q > 0) out.order[p.k] = Math.min(q, 999); }
    if (stockOn(g, f) && d.seuils && typeof d.seuils === 'object') {
      const sv = {}; for (const p of pack.prestations) { const x = d.seuils[p.k] || {}; const n = v => { const q = Math.floor(Number(v)); return q >= 0 && q < 10000 ? q : null; }; sv[p.k] = { min: n(x.min), al: n(x.al), max: n(x.max) }; }
      f.seuils = sv;
    }
    if (!pack.simple) {
      out.ot = [0, 4, 8].includes(+d.ot) ? +d.ot : 0;
      if (d.training && ids.has(d.training)) out.training = d.training;
      out.pub = [0, 100, 250, 500].includes(+d.pub) ? +d.pub : 0;
      if (GAMME[d.gamme]) out.gamme = d.gamme;
      if (['normal', 'elargi'].includes(d.horaires)) out.horaires = d.horaires;
      out.survey = !!d.survey; out.study = !!d.study; out.segstudy = !!d.segstudy;
    } else { out.survey = !!d.survey; }
    out.diag = String(d.diag || '').slice(0, 300);
    return out;
  }

  function activeEvents(g, w) { return g.events.filter(e => e.week === w).map(e => ({ ...EVENEMENTS[e.id], id: e.id })); }

  function simulateWeek(g) {
    const w = g.week;
    const evs = activeEvents(g, w);
    let demMult = 1, sick = false;
    for (const e of evs) {
      if (e.demande) demMult *= e.demande;
      if (e.cout) g.mods.cout = r2(g.mods.cout * e.cout);
      if (e.lowcost) g.mods.lowcost = true;
      if (e.smic) g.mods.smic = r2(g.mods.smic * e.smic);
      if (e.malade) sick = true;
    }
    const firms = g.order.map(t => g.firms[t]);
    const ctx = {};
    // 1. appliquer décisions
    for (const f of firms) {
      const pack = PK(g, f.pack);
      const r = rng(g.seed + w * 7919 + hash(f.token));
      const d = f.dec = sanitizeDec(g, f, f.dec);
      const kS = 1 + surcharge(f) / 100;
      if (!pack.simple) {
        // publicité : effet de la semaine + la moitié de l'effet précédent ; sans pub, érosion cumulée des clients non fidèles
        const E = { 0: 0, 100: 0.06, 250: 0.10, 500: 0.14 }[d.pub || 0] || 0;
        f.noto = Math.round(((f.noto || 0) * 0.5 + E) * 1000) / 1000;
        f.erosion = f.erosion ?? 1;
        f.erosion = d.pub > 0 ? Math.min(1, f.erosion + 0.035) : Math.max(0.5, f.erosion * 0.935);
        f.erosion = Math.round(f.erosion * 1000) / 1000;
      }
      const c = ctx[f.token] = { r, pack, kS, cost: { primes: 0, formation: 0, recrut: 0, indem: 0, pub: Math.round(d.pub * kS), enquetes: 0 }, msgs: [], fired: [], hired: null, trained: null };
      f.prices = { ...d.prices }; f.gamme = d.gamme; f.horaires = d.horaires; f.ot = d.ot;
      c.stockCash = 0; c.cost.avoir = 0; c.cost.perteFact = 0; c.cost.port = 0; c.cost.litige = 0;
      if (stockOn(g, f)) {
        const D = f.docs;
        if (D && !D.closed) {
          D.closed = true;
          if (d.contest) {
            if (D.err) { c.cost.avoir = r2(D.totalFact - D.totalJuste); c.msgs.push({ t: 'rh', m: `Contestation acceptée : le fournisseur te rembourse ${c.cost.avoir.toLocaleString('fr-FR')} € (avoir).` }); D.res = 'ok'; }
            else { c.cost.litige = 30; c.msgs.push({ t: 'alerte', m: 'Contestation refusée : la facture du fournisseur était juste. Frais de gestion : 30 €.' }); D.res = 'faux'; }
          } else if (D.err) { c.cost.perteFact = r2(D.totalFact - D.totalJuste); c.msgs.push({ t: 'alerte', m: `La facture fournisseur de la semaine ${D.week} contenait une erreur que tu n'as pas contestée : ${c.cost.perteFact.toLocaleString('fr-FR')} € perdus.` }); D.res = 'perdu'; }
        }
        f.docs = null;
        if (f.order) {
          const lines = pack.prestations.filter(p => f.order[p.k] > 0).map(p => ({ k: p.k, nom: p.nom, cmd: f.order[p.k], pu: r2(kitPrice(g, f, p) * (f.order[p.k] >= 50 ? 0.95 : 1)) }));
          lines.forEach(l => l.liv = l.cmd);
          if (lines.length && r() < DF(g).liv) { const l = pick(r, lines); l.liv = Math.floor(l.cmd * 0.7); }
          const fact = lines.map(l => ({ k: l.k, nom: l.nom, q: l.liv, pu: l.pu }));
          let err = false;
          if (fact.length && r() < DF(g).fact) { const i = Math.floor(r() * fact.length); if (lines[i].liv < lines[i].cmd) fact[i].q = lines[i].cmd; else fact[i].pu = r2(fact[i].pu * 1.12); err = true; }
          const totalFact = r2(fact.reduce((a, l) => a + l.q * l.pu, 0) + PORT), totalJuste = r2(lines.reduce((a, l) => a + l.liv * l.pu, 0) + PORT);
          lines.forEach(l => f.stock[l.k] += l.liv);
          c.stockCash = totalFact; c.cost.port = PORT;
          f.docs = { week: w, num: 'F' + w + '-' + Math.floor(r() * 900 + 100), lines, fact, totalFact, totalJuste, err, closed: false };
          if (lines.some(l => l.liv < l.cmd)) c.msgs.push({ t: 'rh', m: 'Livraison incomplète : le fournisseur n\'a pas livré toute ta commande. Vérifie le bon de livraison.' });
        }
        f.order = Object.keys(d.order).length ? { ...d.order } : null;
      }
      c.cost.interets = 0; c.loanCash = 0;
      if (w === 1 && g.options.paie && f.paie) {
        const s0 = f.staff.find(x => x.id === f.paie.id);
        if (f.paieRes === 'ok') { if (s0) s0.mot += 6; c.msgs.push({ t: 'rh', m: `Tu as repéré l'erreur sur la fiche de paie de ${f.paie.nom} avant de la remettre : ${f.paie.nom} apprécie ta rigueur.` }); }
        else { if (s0) s0.mot -= 10; c.cost.indem += 40; c.msgs.push({ t: 'alerte', m: `${f.paie.nom} a découvert une erreur sur sa fiche de paie. Il a fallu la corriger (40 € de frais) et ${f.paie.nom} est mécontent·e.` }); }
      }
      if (d.loan) {
        const n = Math.max(1, g.weeks - w);
        f.loan = { capital: d.loan, reste: d.loan, mens: r2(d.loan / n), taux: g.options.taux || 0.02, from: w };
        c.loanCash += d.loan;
        c.msgs.push({ t: 'rh', m: `La banque t'accorde un prêt de ${d.loan.toLocaleString('fr-FR')} €, remboursable en ${n} semaine${n > 1 ? 's' : ''} (intérêts : ${Math.round((g.options.taux || 0.02) * 100)} % par semaine sur le capital restant).` });
      } else if (f.loan && f.loan.reste > 0) {
        const it = r2(f.loan.reste * f.loan.taux), cap = Math.min(f.loan.reste, f.loan.mens);
        f.loan.reste = r2(f.loan.reste - cap); c.cost.interets = it; c.loanCash -= cap;
      }
      // SMIC
      const minWage = r2(pack.salaire * g.mods.smic);
      for (const s of f.staff) if (s.wage < minWage) { s.wage = minWage; }
      // départs
      for (const id of d.fire) {
        const s = f.staff.find(x => x.id === id); if (!s) continue;
        c.cost.indem += s.wage * 35 * 2; c.fired.push(s.nom);
        f.staff = f.staff.filter(x => x.id !== id);
        f.staff.forEach(x => x.mot -= 6);
        c.msgs.push({ t: 'rh', m: `${s.nom} a quitté l'entreprise (indemnité : ${Math.round(s.wage * 70)} €). L'équipe a été marquée par ce départ.` });
      }
      // augmentations (effet sur la motivation dans 2 semaines)
      for (const [id, pct] of Object.entries(d.raises)) {
        const s = f.staff.find(x => x.id === id); if (!s) continue;
        s.wage = r2(s.wage * (1 + pct / 100)); s.raises.push({ at: w + 2, pct }); s.wsr = 0;
        c.msgs.push({ t: 'rh', m: `${s.nom} a été augmenté·e de ${pct} %. ${s.nom} vous remercie.` });
      }
      for (const [id, amt] of Object.entries(d.primes)) {
        const s = f.staff.find(x => x.id === id); if (!s) continue;
        s.boost += amt / 15 * (s.wish === 'reconnaissance' ? 1.8 : 1); c.cost.primes += amt * (1 + CHARGES);
      }
      if (d.training) { const s = f.staff.find(x => x.id === d.training); if (s) { c.trained = s; c.cost.formation = Math.round(FORMATION * c.kS); } }
      // embauche
      if (d.hire) {
        const cand = f.candidates.find(x => x.id === d.hire);
        const s = { id: cand.id, nom: cand.nom, wage: cand.wage, skill: cand._skill, mot: cand._mot, boost: 0, fatigue: 0, wsr: 0, wish: cand._wish, raises: [], newbie: 1, low: 0, since: 0 };
        for (const o of f.staff) if (o.wage < s.wage - 0.2) { o.mot -= 5; c.msgs.push({ t: 'rh', m: `${o.nom} a appris que ${s.nom} est mieux payé·e et semble contrarié·e.` }); }
        f.staff.push(s); c.hired = s;
        c.msgs.push({ t: 'rh', m: `${s.nom} rejoint l'équipe cette semaine (période d'intégration).` });
      }
      f.candidates = [];
      if (d.annonce) c.cost.recrut += Math.round(ANNONCE * c.kS);
      if (d.survey) c.cost.enquetes += Math.round(ENQUETE * c.kS);
      if (d.study) c.cost.enquetes += Math.round(ETUDE * c.kS);
      if (d.segstudy) c.cost.enquetes += Math.round(SEGETUDE * c.kS);
      if (d.psy) c.cost.enquetes += Math.round(PSY * c.kS);
      if (c.kS > 1) c.msgs.push({ t: 'alerte', m: `Trésorerie négative : vos fournisseurs et prestataires vous facturent +${surcharge(f)} % sur la publicité, les formations, les annonces et les études.` });
      // absences
      const sickIdx = sick && f.staff.length ? Math.floor(r() * f.staff.length) : -1;
      c.cap = 0; c.present = [];
      f.staff.forEach((s, i) => {
        const effMot = clamp(s.mot + s.boost, 0, 110);
        let hours = 35 + d.ot;
        if (c.trained === s) hours -= 7;
        if (d.interviews) hours -= 1;
        const pSick = w === 1 ? 0 : 0.012 + (effMot < 35 ? 0.08 : 0) + s.fatigue / 900;
        s.absent = (i === sickIdx) || r() < pSick;
        if (s.absent) { hours = Math.max(0, hours - 21); c.msgs.push({ t: 'rh', m: `${s.nom} a été absent·e 3 jours cette semaine (arrêt maladie).` }); }
        const prod = DF(g).prod * s.skill * (0.6 + 0.006 * effMot) * (s.newbie > 0 ? 0.5 : 1) * (1 - s.fatigue / 250);
        s._prod = prod; s._hours = hours;
        c.cap += hours * 60 * prod;
        c.present.push(s);
      });
    }
    // 2. demande par métier
    for (const pid of new Set(firms.map(f => f.pack))) {
      const pack = PK(g, pid);
      const group = firms.filter(f => f.pack === pid);
      const n = group.length + 2;
      const curve = g.scenario.courbe[Math.min(w - 1, g.scenario.courbe.length - 1)];
      const e = g.scenario.sens * DF(g).sens * 2.6;   // calibré : prix +10 % ≈ ventes −20 % au niveau 2
      for (const p of pack.prestations) {
        const vPrice = p.ref * (g.mods.lowcost ? 0.8 : 1) * (1 + 0.01 * (w - 1));
        const ratios = group.map(f => f.prices[p.k] / p.ref).concat([vPrice / p.ref, p.ref * (1 + 0.01 * (w - 1)) / p.ref]);
        const avgRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
        const total = n * p.base * curve * g.scenario.dem * DF(g).dem * demMult * Math.pow(avgRatio, -0.6);
        const segList = pack.simple ? [['std', 1, ['std']]] : segGroups(g);
        const vRatio = [vPrice / p.ref, 1 + 0.01 * (w - 1)];
        for (const [sid, share, acc] of segList) {
          const S = SEGS[sid], es = e * S.eM;
          const attr = group.map(f => {
            const pr = f.prices[p.k] / p.ref;
            const pubF = 1;
            const qual = f.staff.length ? f.staff.reduce((a, x) => a + x.skill, 0) / f.staff.length : 1;
            const qualF = Math.pow(qual, sid === 'prem' ? 3 : sid === 'std' ? 1.2 : 0.3);
            const fit = pack.simple ? GAMME[f.gamme].attr : Math.max(...acc.map(a => SEGS[a].fit[f.gamme] * (a === sid ? 1 : 0.9)));
            const repF = Math.pow(0.5 + f.rep / 100, S.repW);
            // méfiance : plus de 25 % sous le prix attendu pour la gamme, la baisse de prix n'attire plus et inquiète
            const gx = pack.simple ? 1 : ({ eco: SEGS.eco.px, std: 1, prem: SEGS.prem.px })[f.gamme] || 1;
            const rr = pr / gx;
            const cheapPenalty = (sid === 'prem' && pr < 0.85 ? 0.75 : 1) * (rr < 0.75 ? Math.pow(rr / 0.75, es) * Math.exp(-3 * (0.75 - rr)) : 1);
            if (acc.length === 3) {
              // 20 % de clients mobiles : la qualité de service compte double par rapport au prix
              const q = svcQ(f);
              return Math.pow(pr, -es) * Math.pow(q.serv, 2 * es) * Math.pow(q.rep, es) * Math.pow(q.dispo, es) * (f.horaires === 'elargi' ? 1.08 : 1) * cheapPenalty;
            }
            return Math.pow(pr, -es) * repF * pubF * qualF * (f.horaires === 'elargi' ? 1.08 : 1) * fit * cheapPenalty;
          });
          const vAttr = [Math.pow(vRatio[0], -es) * (g.mods.lowcost ? 0.92 : 1) * (pack.simple ? 1 : Math.max(...acc.map(a => SEGS[a].fit[g.mods.lowcost ? 'eco' : 'std']))), Math.pow(vRatio[1], -es) * 1.02 * (pack.simple ? 1 : Math.max(...acc.map(a => SEGS[a].fit.std)))];
          const sum = attr.reduce((a, b) => a + b, 0) + vAttr[0] + vAttr[1];
          group.forEach((f, i) => {
            const c = ctx[f.token]; c.dem = c.dem || {}; c.seg = c.seg || {};
            const v = 0.7 * total * share * attr[i] / sum;
            c.dem[p.k] = (c.dem[p.k] || 0) + v; c.seg[sid] = (c.seg[sid] || 0) + v;
          });
        }
        group.forEach(f => {
          const c = ctx[f.token];
          const loyal = 0.3 * total / n * clamp(f.rep / 60, 0.6, 1.1);   // 30 % de fidèles
          let v = (c.dem[p.k] * (f.erosion ?? 1) * (1 + (f.noto || 0)) + loyal) * (0.95 + c.r() * 0.1);
          f.dem0 = f.dem0 || {};
          const prev = f.dem0[p.k];
          if (prev > 0) v = clamp(v, prev * 0.7, prev * 1.3);            // au plus 30 % de clients qui changent d'une semaine à l'autre
          f.dem0[p.k] = v;
          // au-delà de +10 % au-dessus du marché, la fuite des clients s'accélère fortement
          const gpx = pack.simple ? 1 : ({ eco: SEGS.eco.px, std: 1, prem: SEGS.prem.px })[f.gamme] || 1;
          const over = f.prices[p.k] / (p.ref * gpx) - 1.10;   // référence : le prix attendu pour sa gamme
          c.dem[p.k] = over > 0 ? v * Math.exp(-6.2 * Math.pow(over, 1.3)) : v;
        });
        g._mkt = g._mkt || {}; g._mkt[p.k] = r2((group.reduce((s, f) => s + f.prices[p.k], 0) + vPrice + p.ref * (1 + 0.01 * (w - 1))) / n);
      }
    }
    // 2 bis. clients refusés par une entreprise pleine : 60 % vont chez les concurrents qui ont de la place
    for (const pid of [...new Set(firms.map(f => f.pack))]) {
      const grp = firms.filter(f => f.pack === pid); if (grp.length < 2) continue;
      const pk = PK(g, pid);
      const info = grp.map(f => { const c = ctx[f.token]; const tg = pk.simple ? 1 : GAMME[f.gamme].t; const need = pk.prestations.reduce((a, p) => a + c.dem[p.k] * p.min * tg, 0); return { f, c, tg, need, spare: Math.max(0, (c.cap || 0) - need) }; });
      for (const p of pk.prestations) {
        let pool = 0;
        for (const x of info) if (x.c.cap > 0 && x.need > x.c.cap) pool += 0.6 * x.c.dem[p.k] * (1 - x.c.cap / x.need);
        const free = info.filter(x => x.spare > 0); const totSpare = free.reduce((a, x) => a + x.spare, 0);
        if (pool <= 0 || totSpare <= 0) continue;
        for (const x of free) { const add = Math.min(pool * x.spare / totSpare, x.spare / (p.min * x.tg)); x.c.dem[p.k] += add; x.spare -= add * p.min * x.tg; }
      }
    }
    // 3. production, finances, mises à jour
    for (const f of firms) {
      const c = ctx[f.token], pack = c.pack, d = f.dec, r = c.r;
      const tg = pack.simple ? 1 : GAMME[f.gamme].t; const demMin = pack.prestations.reduce((s, p) => s + c.dem[p.k] * p.min * tg, 0);
      const load = c.cap > 0 ? demMin / c.cap : 9;
      const frac = Math.min(1, 1 / Math.max(load, 1e-9));
      const served = {}, lost = {}, dem = {};
      let ca = 0, achats = 0, totServed = 0, totLost = 0, rupture = 0, pertes = 0, stockage = 0;
      const sOn = stockOn(g, f), stockInfo = {};
      for (const p of pack.prestations) {
        dem[p.k] = Math.round(c.dem[p.k]);
        served[p.k] = Math.floor(c.dem[p.k] * frac);
        if (sOn) {
          const before = served[p.k]; served[p.k] = Math.min(served[p.k], f.stock[p.k]); rupture += before - served[p.k];
          f.stock[p.k] -= served[p.k];
          const over = Math.max(0, f.stock[p.k] - Math.round(dem[p.k] * 1.5));
          const lostK = Math.round(over * 0.1); f.stock[p.k] -= lostK; pertes += lostK * kitPrice(g, f, p);
          stockage += f.stock[p.k] * kitPrice(g, f, p) * 0.02;
          stockInfo[p.k] = { reste: f.stock[p.k], perdu: lostK, conso: served[p.k] };
        }
        lost[p.k] = Math.max(0, dem[p.k] - served[p.k]);
        ca += served[p.k] * f.prices[p.k];
        achats += served[p.k] * p.mat * GAMME[f.gamme].cout * g.mods.cout;
        totServed += served[p.k]; totLost += lost[p.k];
      }
      const lostRatio = totLost / Math.max(1, totServed + totLost);
      if (rupture > 0) c.msgs.push({ t: 'alerte', m: `Rupture de stock : ${rupture} ${pack.clients} n'ont pas pu être servi·e·s faute de produits.` });
      if (pertes > 0) c.msgs.push({ t: 'rh', m: `Stock trop important : des produits se sont abîmés ou ont périmé (${Math.round(pertes)} € perdus).` });
      let salaires = 0;
      for (const s of f.staff) salaires += s.wage * (35 + d.ot * 1.25);
      const cotis = salaires * CHARGES;
      const bank = f.cash < 0 ? -f.cash * 0.04 + 15 : 0;
      const ch = { salaires: r2(salaires), cotis: r2(cotis), achats: r2(achats), fixes: pack.fixes, pub: c.cost.pub, primes: r2(c.cost.primes), formation: c.cost.formation, recrut: c.cost.recrut, indem: r2(c.cost.indem), enquetes: c.cost.enquetes, banque: r2(bank), port: c.cost.port, pertes: r2(pertes), stockage: r2(stockage), litige: c.cost.litige, perteFact: c.cost.perteFact, avoir: -c.cost.avoir, interets: c.cost.interets };
      const charges = Object.values(ch).reduce((a, b) => a + b, 0);
      const res = ca - charges;
      // trésorerie : les produits sont payés à la facture fournisseur, pas à la consommation
      const cashFlow = sOn ? res + ch.achats + ch.pertes + ch.perteFact - c.stockCash + c.cost.port : res;
      f.cash = r2(f.cash + cashFlow + c.loanCash);
      f.cum.ca += ca; f.cum.res += res;
      // qualité, satisfaction, réputation
      const pres = c.present.length ? c.present : f.staff;
      const avgMot = pres.length ? pres.reduce((s, x) => s + clamp(x.mot + x.boost, 0, 110), 0) / pres.length : 0;
      const avgFat = pres.length ? pres.reduce((s, x) => s + x.fatigue, 0) / pres.length : 0;
      const staffQ = pres.length ? pres.reduce((s, x) => s + x.skill * (0.75 + 0.25 * clamp(x.mot + x.boost, 0, 110) / 70), 0) / pres.length : 0.7;
      const quality = staffQ * GAMME[f.gamme].q - avgFat / 300;
      const pr = pack.prestations.reduce((s, p) => s + f.prices[p.k] / (g._mkt[p.k] || p.ref), 0) / pack.prestations.length;
      const rush = load > 0.95 ? 5 : 0;
      const sat = clamp(50 + 70 * (quality - 1) - 25 * (pr - 1) - 35 * lostRatio + 0.25 * (avgMot - 60) - rush + (f.horaires === 'elargi' ? 3 : 0) + (r() - 0.5) * 6, 0, 100);
      const repBefore = f.rep;
      f.rep = r2(clamp(f.rep + 0.3 * (sat - f.rep), 0, 100));
      // motivation & fatigue
      const resign = [];
      const signals = [];
      for (const s of f.staff) {
        let dm = -Math.min(5, 0.5 * s.wsr) * DF(g).mot;
        if (s.wage < pack.salaire * g.mods.smic * 1.04) dm -= 1;
        if (load > 1.0) dm -= Math.min(6, 12 * (load - 1)) * DF(g).mot;
        if (load < 0.6) dm -= 2;
        dm -= 0.5 * d.ot * (s.wish === 'horaires' ? 2 : 1);
        if (f.horaires === 'elargi') dm -= (s.wish === 'horaires' ? 3 : 1);
        for (const ra of s.raises) if (ra.at === w) dm += ra.pct * 2.4 * (s.wish === 'salaire' ? 1.4 : 1);
        if (c.trained === s) { dm += 6 * (s.wish === 'formation' ? 2 : 1); s.skill = r2(Math.min(1.4, s.skill + 0.08)); }
        if (avgMot > 65 && load > 0.7 && load <= 1) dm += 1;
        dm += (r() - 0.5) * 3;
        s.mot = r2(clamp(s.mot + dm, 0, 100));
        s.boost = r2(s.boost * 0.4);
        s.fatigue = r2(clamp(s.fatigue + (load > 0.95 ? 25 * (Math.min(load, 1.6) - 0.95) : -8) + d.ot * 1.5, 0, 100));
        s.wsr += 1; s.since += 1;
        if (s.newbie > 0) s.newbie -= 1;
        s.low = s.mot < 30 ? s.low + 1 : 0;
        if ((s.low >= 2 && r() < 0.35) || (s.mot < 15 && r() < 0.5)) resign.push(s);
        // signaux faibles
        const eff = s.mot + s.boost;
        if (!s.absent) {
          if (eff < 45 && r() < 0.75) signals.push(pick(r, SIGNAUX.demotive).replace('{n}', s.nom));
          else if (s.fatigue > 45 && r() < 0.7) signals.push(pick(r, SIGNAUX.fatigue).replace('{n}', s.nom));
          else if (eff > 72 && r() < 0.35) signals.push(pick(r, SIGNAUX.motive).replace('{n}', s.nom));
          if (c.hired === s) signals.push(SIGNAUX.nouveau[0].replace('{n}', s.nom));
        }
      }
      for (const s of resign) {
        f.staff = f.staff.filter(x => x !== s);
        c.msgs.push({ t: 'alerte', m: `${s.nom} a posé sa démission et quitte l'entreprise dès maintenant.` });
        f.staff.forEach(x => x.mot -= 2);
      }
      f.pub = r2(f.pub * 0.55 + d.pub);
      // avis clients
      const pool = [];
      if (lostRatio > 0.05) pool.push('attente', 'attente');
      if (pr > 1.12) pool.push('prix', 'prix');
      if (pr < 0.85) pool.push('pasCher');
      if (quality < 0.95) pool.push('qualite');
      if (avgMot < 50) pool.push('accueil', 'accueil');
      if (load > 0.95 && lostRatio <= 0.05) pool.push('rush');
      if (sat > 55) pool.push('bien', 'bien');
      if (!pool.length) pool.push('bien');
      const avis = []; const usedA = new Set();
      for (let i = 0; i < 3; i++) { const cat = pick(r, pool); const a = pick(r, AVIS[cat]); if (!usedA.has(a)) { usedA.add(a); avis.push(a); } }
      // infos payantes
      const info = {};
      if (d.survey) {
        const reasons = [];
        if (pr > 1.1) reasons.push('prix jugés élevés');
        if (lostRatio > 0.05) reasons.push('difficile d\'obtenir un rendez-vous');
        if (avgMot < 50) reasons.push('accueil et ambiance');
        if (quality < 0.95) reasons.push('qualité du travail ou des produits');
        if (!reasons.length) reasons.push('pas de reproche particulier');
        info.survey = { note: r2(sat / 10), raisons: reasons.slice(0, 2) };
      }
      if (d.interviews) info.interviews = f.staff.map(s => ({ nom: s.nom, humeur: humeur(s.mot + s.boost), souhait: SOUHAITS[s.wish] }));
      if (d.study) info.study = Object.fromEntries(pack.prestations.map(p => [p.k, g._mkt[p.k]]));
      if (d.segstudy && !pack.simple) { const sg = segsOf(g); const op = openOf(g); info.segOpen = { one: Math.round(op.one * 100), two: Math.round(op.two * 100), all: Math.round(op.all * 100) }; info.segments = Object.entries(SEGS).map(([k, S]) => ({ k, nom: S.nom, part: Math.round(sg[k] * 100), attente: S.attente, prix: Object.fromEntries(pack.prestations.map(p => [p.k, Math.round(p.ref * S.px * 2) / 2])) })); }
      if (d.survey && !pack.simple && c.seg) { const tot = Object.values(c.seg).reduce((a, b) => a + b, 0) || 1; info.survey.mix = Object.entries(SEGS).map(([k, S]) => ({ nom: S.nom, part: Math.round((c.seg[k] || 0) / tot * 100) })); }
      if (d.psy) info.psy = Object.fromEntries(pack.prestations.map(p => { const c0 = p.ref * (1 + 0.01 * w) * (0.97 + r() * 0.06); const hi = g.scenario.sens >= 2.8 ? 1.12 : 1.22; return [p.k, { bas: r2(Math.round(c0 * 0.72 * 2) / 2), prix: r2(Math.round(c0 * 2) / 2), haut: r2(Math.round(c0 * hi * 2) / 2) }]; }));
      // candidats
      if (d.annonce) f.candidates = mkCandidates(g, f, r);
      const result = {
        week: w, dem, served, lost, ca: r2(ca), ch, charges: r2(charges), res: r2(res), cash: f.cash,
        load: r2(load), cap: Math.round(c.cap), rupture, loanCash: r2(c.loanCash), stock: sOn ? stockInfo : null, paidSupplier: r2(c.stockCash), cashFlow: r2(cashFlow), lostRatio: r2(lostRatio), avis, signals, msgs: c.msgs, info,
        note: r2(Math.round((repBefore / 20) * 2) / 2), staffN: f.staff.length, prices: { ...f.prices }, gamme: f.gamme,
        dsum: { raise: Object.keys(d.raises).length, prime: Object.keys(d.primes).length, hire: !!c.hired, fire: d.fire.length, pub: d.pub, ot: d.ot, training: !!d.training, info: !!(d.survey || d.study || d.psy || d.interviews || d.segstudy), order: Object.values(d.order).reduce((a, b) => a + b, 0), loan: d.loan, contest: d.contest, seg: d.segstudy },
        _true: { mot: r2(avgMot), rep: f.rep, sat: r2(sat), fat: r2(avgFat), quality: r2(quality), pr: r2(pr) }
      };
      f.results.push(result);
      f.diag.push({ week: w, text: d.diag, vrai: diagnose(g, f)[0].id });
      f.dec = null; f.validated = false;
    }
    // classement
    const ranked = firms.slice().sort((a, b) => rentab(b) - rentab(a) || b.cum.res - a.cum.res);
    ranked.forEach((f, i) => { f.prevRank = f.rank; f.rank = i + 1; });
    g.history.push({ week: w, events: evs.map(e => e.id), ranking: ranked.map(f => ({ t: f.token, rent: r2(rentab(f)), res: r2(f.cum.res) })) });
    g.news = evs.map(e => e.annonce);
    delete g._mkt;
    return g;
  }

  const rentab = f => f.cum.ca > 0 ? f.cum.res / f.cum.ca * 100 : (f.cum.res < 0 ? -100 : 0);
  const humeur = m => m >= 70 ? 'Motivé·e' : m >= 50 ? 'Correct·e' : m >= 32 ? 'Démotivé·e' : 'Prêt·e à partir';

  function mkCandidates(g, f, r) {
    const pack = PK(g, f.pack); const out = [];
    const taken = new Set(f.staff.map(s => s.nom));
    const comments = [
      ['Très souriant·e, a posé beaucoup de questions sur l\'équipe.', 0.06, 8], ['Réponses courtes, semble pressé·e d\'en finir.', -0.04, -8],
      ['A apporté un book de ses réalisations.', 0.05, 4], ['Arrivé·e en retard à l\'entretien.', -0.03, -6],
      ['Parle surtout du salaire et des horaires.', 0, -3], ['Très calme, un peu réservé·e.', 0.02, 2], ['Excellentes références de son ancien employeur.', 0.07, 5]
    ];
    for (let i = 0; i < 3; i++) {
      let nom; do { nom = pick(r, PRENOMS); } while (taken.has(nom)); taken.add(nom);
      const exp = pick(r, [0, 1, 2, 4, 7, 10]);
      const cm = pick(r, comments);
      const skill = r2(clamp(0.82 + exp * 0.025 + cm[1] + (r() - 0.5) * 0.18, 0.7, 1.35));
      out.push({
        id: 'c' + Math.floor(r() * 1e9).toString(36), nom: nom + ' ' + pick(r, NOMS),
        exp, diplome: exp >= 4 ? pick(r, ['BP', 'Bac pro', 'BTS']) : pick(r, ['CAP', 'Bac pro', 'CAP']),
        wage: r2(pack.salaire * g.mods.smic * (1 + exp * 0.025 + r() * 0.04)), comment: cm[0],
        _skill: skill, _mot: Math.round(clamp(68 + cm[2] + (r() - 0.5) * 14, 40, 90)), _wish: pick(r, ['salaire', 'salaire', 'formation', 'reconnaissance', 'horaires'])
      });
    }
    return out;
  }

  // Vrai diagnostic (pour l'enseignant et les indices)
  function diagnose(g, f) {
    const last = f.results[f.results.length - 1];
    const sc = [];
    const mot = f.staff.length ? f.staff.reduce((s, x) => s + x.mot, 0) / f.staff.length : 0;
    const wsr = f.staff.length ? f.staff.reduce((s, x) => s + x.wsr, 0) / f.staff.length : 0;
    const fat = f.staff.length ? f.staff.reduce((s, x) => s + x.fatigue, 0) / f.staff.length : 0;
    if (mot < 52) sc.push({ id: 'motivation', s: (52 - mot) * 2.2 + (wsr >= 5 ? 12 : 0) });
    if (last) {
      if (last.load > 1.03) sc.push({ id: mot >= 50 ? 'capacite' : 'motivation', s: (last.load - 1) * 180 });
      if (last.load > 1.03 && mot >= 50) sc.push({ id: 'capacite', s: (last.load - 1) * 200 + 5 });
      if (f.ot >= 4 && fat > 35) sc.push({ id: 'surcharge', s: 20 + fat / 2 });
      const cr = coutRevient(g, f);
      const pack = PK(g, f.pack);
      const under = pack.prestations.filter(p => f.prices[p.k] < cr[p.k].total);
      if (under.length) sc.push({ id: 'prixBas', s: 35 + 15 * under.length });
      if (last._true.pr > 1.12 && last.load < 0.9) sc.push({ id: 'prixHaut', s: (last._true.pr - 1) * 220 });
      if (last.load < 0.68) sc.push({ id: 'sousEffectif', s: (0.72 - last.load) * 200 });
      if (f.rep < 42) sc.push({ id: 'qualite', s: (45 - f.rep) * 2 + (f.gamme === 'eco' ? 15 : 0) });
    }
    if (last && last.rupture > 3) sc.push({ id: 'stock', s: 25 + last.rupture * 2 });
    if (last && last.ch && last.ch.pertes > 60) sc.push({ id: 'surstock', s: 20 + last.ch.pertes / 10 });
    if (f.cash < 0) sc.push({ id: 'tresorerie', s: 30 + Math.min(40, -f.cash / 100) });
    sc.sort((a, b) => b.s - a.s);
    return sc.length ? sc : [{ id: 'ok', s: 0 }];
  }

  /* ---------- QCM ---------- */
  function genCalc(r) {
    const gens = [
      () => { const ht = pick(r, [20, 25, 30, 40, 50, 60]); const ttc = r2(ht * 1.2); return [`Une prestation coûte ${ht} € HT. Avec une TVA à 20 %, son prix TTC est :`, `${ttc} €`, [`${r2(ht * 0.8)} €`, `${ht + 20} €`, `${r2(ht * 1.02)} €`, `${r2(ht * 2)} €`]]; },
      () => { const mat = pick(r, [3, 4, 5, 6, 8]); const mo = pick(r, [10, 12, 15, 18]); const fx = pick(r, [4, 5, 6, 7]); const t = mat + mo + fx; return [`Produits : ${mat} €, main-d'œuvre : ${mo} €, part des frais fixes : ${fx} €. Le coût de revient est :`, `${t} €`, [`${mat + mo} €`, `${mo + fx} €`, `${t + mat} €`, `${mat * mo} €`]]; },
      () => { const pv = pick(r, [30, 35, 40, 45, 55]); const cr = pick(r, [18, 22, 25, 28]); return [`Prix de vente HT : ${pv} €. Coût de revient : ${cr} €. Le résultat par prestation est :`, `${pv - cr} €`, [`${pv + cr} €`, `${cr - pv} €`, `${r2(pv / cr)} €`, `${pv} €`]]; },
      () => { const h = pick(r, [12, 12.5, 13, 14]); const b = r2(h * 35); return [`Un salarié payé ${h} € brut de l'heure travaille 35 h. Son salaire brut de la semaine est :`, `${b} €`, [`${r2(h * 39)} €`, `${r2(b * 0.78)} €`, `${r2(h * 7)} €`, `${r2(b * 1.3)} €`]]; },
      () => { const b = pick(r, [400, 450, 500, 600]); return [`Salaire brut : ${b} €. Les charges patronales représentent 30 % du brut. Le coût total employeur est :`, `${r2(b * 1.3)} €`, [`${r2(b * 0.7)} €`, `${b + 30} €`, `${b} €`, `${r2(b * 0.3)} €`]]; },
      () => { const ca = pick(r, [2000, 2500, 3000, 4000]); const res = pick(r, [200, 300, 400, 500]); const t = r2(res / ca * 100); return [`Chiffre d'affaires : ${ca} €, résultat : ${res} €. Le taux de rentabilité (marge nette) est :`, `${t} %`, [`${r2(ca / res)} %`, `${r2(t * 2)} %`, `${r2(100 - t)} %`, `${res / 10} %`]]; },
      () => { const n = pick(r, [60, 70, 80, 90]); const p = pick(r, [25, 30, 32, 40]); return [`${n} clients payent chacun ${p} € HT. Le chiffre d'affaires est :`, `${n * p} €`, [`${n + p} €`, `${n * p / 2} €`, `${n * p * 1.2} €`, `${p * 10} €`]]; },
      () => { const fx = pick(r, [300, 400, 500, 600]); const m = pick(r, [10, 15, 20, 25]); const s = Math.ceil(fx / m); return [`Charges fixes : ${fx} € par semaine. Chaque client rapporte ${m} € de marge sur coûts variables. Combien de clients faut-il au minimum pour ne pas perdre d'argent ?`, `${s}`, [`${fx}`, `${Math.round(s / 2)}`, `${fx * m}`, `${s * 3}`]]; },
      () => { const p = pick(r, [20, 30, 40, 50]); const pc = pick(r, [5, 10, 20]); return [`Un prix de ${p} € augmente de ${pc} %. Le nouveau prix est :`, `${r2(p * (1 + pc / 100))} €`, [`${p + pc} €`, `${r2(p * (1 - pc / 100))} €`, `${r2(p * pc / 100)} €`, `${p * 2} €`]]; },
      () => { const c = pick(r, [4, 5, 6]); const cap = pick(r, [80, 90, 100]); const d = cap + pick(r, [10, 15, 20, 30]); return [`Une équipe peut servir ${cap} clients par semaine. ${d} clients se présentent. Combien repartent sans être servis ?`, `${d - cap}`, [`${d}`, `${cap}`, `0`, `${d + cap}`]]; }
    ];
    return pick(r, gens)();
  }
  function makeQcm(g, f, seedExtra) {
    const r = rng(g.seed ^ hash(f.token + ':' + seedExtra + ':' + f.qcm.length));
    const bank = QCM.map((q, i) => ({ id: 'g' + i, q })).concat((QCM_FILIERE[f.pack] || []).map((q, i) => ({ id: f.pack + i, q })));
    let avail = bank.filter(b => !f.seenQ.includes(b.id));
    if (avail.length < 6) { f.seenQ = []; avail = bank; }
    const chosen = [];
    while (chosen.length < 6) { const i = Math.floor(r() * avail.length); chosen.push(avail.splice(i, 1)[0]); }
    const qs = chosen.map(b => { f.seenQ.push(b.id); const [q, ok, ...bad] = b.q; return { q, ok, bad }; });
    const usedCalc = new Set();
    while (qs.length < 10) { const [q, ok, bad] = genCalc(r); if (usedCalc.has(q.slice(0, 25))) continue; usedCalc.add(q.slice(0, 25)); qs.push({ q, ok, bad }); }
    // mélange questions + réponses
    for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
    return qs.map(x => { const opts = [x.ok, ...x.bad.slice(0, 4)]; for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; } return { q: x.q, opts, ok: opts.indexOf(x.ok) }; });
  }
  function gradeQcm(qs, answers) {
    let score = 0;
    qs.forEach((q, i) => { const a = answers[i]; if (a === null || a === undefined || a === -1) return; score += (a === q.ok) ? 1 : -0.5; });
    return Math.max(0, score);
  }
  function hintFor(g, f, score) {
    if (score < 6) return null;
    const lvl = Math.min(score >= 10 ? 2 : score >= 8 ? 1 : 0, (g.options.indiceMax || 3) - 1);
    const d = diagnose(g, f)[0].id;
    const r = rng(g.seed ^ hash(f.token + 'h' + f.qcm.length + g.week));
    const variants = INDICES[d][lvl];
    const used = f.hints.map(h => h.text);
    const fresh = variants.filter(v => !used.includes(v));
    return { level: lvl + 1, text: pick(r, fresh.length ? fresh : variants), cause: d };
  }



  // Entreprises virtuelles (simulation / démonstration enseignant)
  const BOTS = {
    excellent: { nom: 'Très bonne gestion', pm: 1.08, ord: 1.1, raise: 2, rep: 5, hireAt: 0.95, info: true, pub: 0 },
    bon: { nom: 'Bonne gestion', pm: 1.02, ord: 1.0, raise: 3, rep: 5, hireAt: 1.0, info: false, pub: 100 },
    correct: { nom: 'Gestion correcte', pm: 0.97, ord: 0.8, raise: 4, rep: 3, hireAt: 1.1, info: false, pub: 100 },
    faible: { nom: 'Gestion faible', pm: 0.85, ord: 0.55, raise: 0, rep: 0, hireAt: 9, info: true, pub: 250 },
    passif: { nom: 'Ne fait rien', passif: true },
    premium: { nom: 'Haut de gamme', pm: 1.3, ord: 1.0, raise: 2, rep: 5, hireAt: 1.05, info: false, pub: 100, gamme: 'prem' },
    eco: { nom: 'Petits prix', pm: 0.95, ord: 1.0, raise: 3, rep: 3, hireAt: 1.05, info: false, pub: 0, gamme: 'eco' }
  };
  function botDecision(g, f, prof) {
    let B = BOTS[prof] || BOTS.bon; if (B.passif) return { diag: '' };
    const pack = PK(g, f.pack), w = g.week, L = f.results[f.results.length - 1];
    if (pack.simple && B.gamme) B = BOTS.bon;   // pas de gamme dans ces métiers
    const d = { prices: {}, raises: {}, order: {}, diag: 'Décision automatique' };
    pack.prestations.forEach(p => {
      d.prices[p.k] = Math.round(p.ref * B.pm * 2) / 2;
      if (stockOn(g, f)) { const cons = L ? (L.served[p.k] + (L.lost[p.k] || 0)) : p.base; d.order[p.k] = Math.max(0, Math.round(cons * B.ord * 2 - f.stock[p.k])); }
    });
    if (B.raise && (w === B.raise || (w > B.raise && (w - B.raise) % 4 === 0))) f.staff.forEach(s => d.raises[s.id] = B.rep);
    if (L && L.load > B.hireAt && !f.candidates.length && f.staff.length < 5) d.annonce = true;
    if (f.candidates.length && L && L.load > Math.min(B.hireAt, 1.2) - 0.1) d.hire = f.candidates[0].id;
    if (!pack.simple) { if (B.gamme) d.gamme = B.gamme; if (B.pub) d.pub = (B === BOTS.faible || w % 2 === 0) ? B.pub : 0; }
    if (B.info && (w === 2 || B === BOTS.faible)) { d.survey = true; if (!pack.simple) d.study = true; }
    if (B === BOTS.excellent && w % 3 === 0) d.interviews = true;
    if (f.docs && f.docs.err && (B === BOTS.excellent || B === BOTS.bon)) d.contest = true;
    return d;
  }
  function addBots(g, plan) {
    let i = 0; const cnt = {};
    for (const { pack: pk, prof, n } of plan) for (let j = 0; j < n; j++) {
      i++; const key = pk + prof; cnt[key] = (cnt[key] || 0) + 1; const k = cnt[key] - 1;
      const tok = 'bot' + i + Math.random().toString(36).slice(2, 6);
      const f = addFirm(g, tok, BOTS[prof].nom, BOTS[prof].nom + ' ' + (k + 1) + ' (' + (PACKS[pk].court || pk) + ')', pk);
      f.bot = prof; f.paieRes = (prof === 'excellent' || prof === 'bon') ? 'ok' : 'ko';
    }
  }
  function botsPlay(g) { for (const t of g.order) { const f = g.firms[t]; if (f.bot) { f.dec = botDecision(g, f, f.bot); f.validated = true; } } }

  // Analyse chiffrée de fin de partie : valeur, explication, conséquence à long terme, idéal, recommandation
  const COEF_MID = { coiffure: 1.4, esthetique: 1.45, prothese: 1.4, assp: 1.3, aepa: 1.3 };
  function analyse(g, f) {
    const pack = PK(g, f.pack), R = f.results, out = [];
    if (!R.length) return [];
    const fr = v => Math.round(v).toLocaleString('fr-FR'), eu = v => fr(v) + ' €', pc = v => (Math.round(v * 10) / 10).toLocaleString('fr-FR') + ' %';
    const n = R.length, diff = g.options.diff || 3;
    const ideR = { 1: [15, 25], 2: [12, 22], 3: [10, 18], 4: [6, 14], 5: [4, 10] }[diff];
    const rent = rentab(f);
    const add = (lib, val, ideal, ok, expl, cons, reco) => out.push({ lib, val, ideal, ok, expl, cons, reco });
    // 0. CA et résultat cumulés
    const caPot = R.reduce((a, r) => { const dm = pack.prestations.reduce((s, p) => s + (r.dem[p.k] || 0) * p.min, 0) || 1; const ratio = Math.min(1, (r.cap || dm) / dm); return a + ratio * pack.prestations.reduce((s, p) => s + (r.dem[p.k] || 0) * p.ref, 0); }, 0);
    add("Chiffre d'affaires cumulé (CA)", eu(f.cum.ca), `≈ ${eu(caPot)} (ton équipe pleinement occupée, au prix du marché)`, f.cum.ca >= caPot * 0.8,
      `C'est tout l'argent payé par tes clients (hors TVA) pendant ${n} semaines, soit en moyenne ${eu(f.cum.ca / n)} par semaine. Ce n'est PAS ce que tu as gagné : il faut encore payer toutes les charges.`,
      f.cum.ca < caPot * 0.8 ? "Un CA trop faible par rapport à la demande veut dire que des clients sont partis ailleurs (prix, attente, réputation) : sur une année, c'est un gros manque à gagner." : 'Ton entreprise attire bien la clientèle du quartier.',
      f.cum.ca < caPot * 0.8 ? 'Sers tous les clients qui se présentent (capacité, stock) et vérifie que tes prix ne les font pas fuir.' : 'Pour aller plus loin, travaille ta marge (prix, coûts).');
    const resW = f.cum.res / n;
    add('Résultat cumulé (bénéfice ou perte)', eu(f.cum.res), `positif, ≈ ${eu(f.cum.ca * ideR[0] / 100)} ou plus`, f.cum.res > 0,
      `Résultat = CA − toutes les charges (salaires, produits, loyer, publicité, études…). ${f.cum.res >= 0 ? `Tu as gagné en moyenne ${eu(resW)} par semaine.` : `Tu as perdu en moyenne ${eu(-resW)} par semaine.`}`,
      f.cum.res < 0 ? `À ce rythme, sur une année (52 semaines), la perte atteindrait environ ${eu(-resW * 52)} : l'entreprise devrait emprunter beaucoup ou fermer.` : `À ce rythme, sur une année, le bénéfice atteindrait environ ${eu(resW * 52)}, de quoi investir ou se verser un salaire.`,
      f.cum.res < 0 ? 'Repère tes plus grosses charges dans le compte de résultat et vérifie tes prix.' : 'Garde le contrôle des charges quand l\'activité augmente.');
    // 1. rentabilité
    add('Rentabilité (résultat ÷ CA)', pc(rent), `${ideR[0]} à ${ideR[1]} %`, rent >= ideR[0],
      `Sur 100 € encaissés, il t'est resté ${(Math.round(rent * 10) / 10).toLocaleString('fr-FR')} € une fois toutes les charges payées.`,
      rent < 0 ? "Une entreprise qui perd de l'argent chaque mois épuise sa trésorerie : au bout de quelques mois, elle ne peut plus payer ses salariés ni ses fournisseurs et doit fermer (cessation de paiements)." : rent < ideR[0] ? "Une marge trop faible ne permet pas d'investir (matériel, formation), ni de résister à un mauvais mois ou à une hausse des coûts." : "Ce niveau permet d'investir, d'augmenter les salariés et de faire face aux imprévus.",
      rent < ideR[0] ? 'Vérifie d\'abord que chaque prix couvre le coût de revient, puis supprime les dépenses qui ne rapportent rien.' : 'Garde ce cap et surveille chaque semaine que la marge ne se dégrade pas.');
    // 2. prix vs coût de revient
    const cr = coutRevient(g, f, true), co = COEF_MID[f.pack] || 1.35, e2 = v => (Math.round(v * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    const lines = pack.prestations.map(p => { const c = cr[p.k].total, ideal = Math.round(c * co * 2) / 2, prix = f.prices[p.k]; return { p, c, ideal, prix, m: prix / c }; });
    const under = lines.filter(l => l.prix < l.c);
    add('Prix de vente final', lines.map(l => `${l.p.nom} : ${e2(l.prix)}`).join(' · '), lines.map(l => `${l.p.nom} ≈ ${e2(l.ideal)}`).join(' · '), !under.length && lines.every(l => l.m >= 1.15),
      `Ton coût de revient pour une activité normale : ${lines.map(l => `${l.p.nom} ${(Math.round(l.c * 100) / 100).toLocaleString('fr-FR')} €`).join(', ')}. Le prix idéal = coût de revient × coefficient de la branche (≈ ${co.toLocaleString('fr-FR')}).`,
      under.length ? "Vendre sous le coût de revient, c'est perdre de l'argent à chaque client : plus tu as de clients, plus tu perds." : "Un prix qui couvre le coût et laisse une marge permet de payer les imprévus et de dégager un bénéfice.",
      under.length ? `Remonte en priorité : ${under.map(l => l.p.nom).join(', ')}.` : 'Compare aussi ton prix à celui des concurrents (étude de prix) avant de l\'augmenter.');
    // 3. remplissage du planning
    const loadAvg = R.reduce((a, r) => a + r.load, 0) / n;
    add('Remplissage moyen du planning', pc(loadAvg * 100), '85 à 100 %', loadAvg >= 0.8 && loadAvg <= 1.02,
      'C\'est la part du temps de travail de ton équipe utilisée par les clients.',
      loadAvg > 1.02 ? "Au-delà de 100 %, des clients repartent, la réputation baisse et l'équipe s'épuise : à long terme, démissions et perte de clientèle." : loadAvg < 0.8 ? "Une équipe sous-occupée coûte des salaires sans rapporter de chiffre d'affaires : la rentabilité baisse." : "Ton équipe était bien occupée sans être débordée.",
      loadAvg > 1.02 ? 'Recrute dès que le planning dépasse 95 % deux semaines de suite (il faut 2 semaines pour qu\'une recrue soit efficace).' : loadAvg < 0.8 ? 'Attire plus de clients (prix, publicité, gamme) ou évite de recruter trop tôt.' : 'Continue à surveiller ce chiffre chaque semaine.');
    // 4. clients non servis
    const dem = R.reduce((a, r) => a + pack.prestations.reduce((s, p) => s + (r.dem[p.k] || 0), 0), 0);
    const lost = R.reduce((a, r) => a + pack.prestations.reduce((s, p) => s + (r.lost[p.k] || 0), 0), 0) + R.reduce((a, r) => a + (r.rupture || 0), 0);
    const lr = dem ? lost / dem * 100 : 0;
    const caPerdu = R.reduce((a, r) => a + pack.prestations.reduce((s, p) => s + (r.lost[p.k] || 0) * (r.prices ? r.prices[p.k] : f.prices[p.k]), 0), 0);
    add('Clients non servis', `${fr(lost)} sur ${fr(dem)} (${pc(lr)})`, 'moins de 5 %', lr < 5,
      `Ces clients voulaient venir mais n'ont pas pu être servis (planning plein ou rupture de stock). Cela représente environ ${eu(caPerdu)} de chiffre d'affaires perdu.`,
      "Un client renvoyé va chez un concurrent et ne revient souvent pas : la réputation baisse et la clientèle fond semaine après semaine.",
      lr >= 5 ? 'Anticipe : recrutement, heures supplémentaires ponctuelles et stock suffisant avant les périodes chargées.' : 'Bonne gestion de la capacité : garde une petite marge de sécurité.');
    // 5. trésorerie
    const minCash = Math.min(...R.map(r => r.cash)), start = pack.tresor;
    const agios = R.reduce((a, r) => a + (r.ch.banque || 0) + (r.ch.interets || 0), 0);
    add('Trésorerie', `finale ${eu(f.cash)} · plus bas ${eu(minCash)}`, `toujours au-dessus de 0, finale ≥ ${eu(start)}`, minCash >= 0 && f.cash >= start,
      `C'est l'argent disponible sur le compte. Elle a varié de ${eu(start)} au départ à ${eu(f.cash)} à la fin.${agios > 0 ? ` Agios et intérêts payés : ${eu(agios)}.` : ''}`,
      minCash < 0 ? "Un découvert qui dure coûte des agios et inquiète la banque et les fournisseurs : à long terme, la banque peut refuser les prêts et l'entreprise ne peut plus payer ses factures." : "Une trésorerie positive permet de payer à temps et d'investir.",
      minCash < 0 ? 'Anticipe les gros achats et demande un prêt avant de passer à découvert.' : 'Garde une réserve d\'au moins deux semaines de charges.');
    // 6. équipe
    const motLast = R[n - 1]._true ? R[n - 1]._true.mot : 60;
    const raised = R.filter(r => r.dsum && (r.dsum.raise || r.dsum.prime)).length;
    add('Climat social de l\'équipe', motLast >= 60 ? 'bon' : motLast >= 45 ? 'moyen' : 'mauvais', 'bon (équipe motivée)', motLast >= 60,
      `Tu as augmenté ou récompensé tes salariés ${raised} semaine${raised > 1 ? 's' : ''} sur ${n}.`,
      motLast < 45 ? "Des salariés démotivés travaillent moins vite, font moins attention aux clients et finissent par démissionner : il faut alors recruter et former, ce qui coûte cher." : "Une équipe motivée est plus productive et fidélise les clients.",
      motLast < 60 ? 'Fais des entretiens individuels pour connaître les attentes de chacun, et prévois des augmentations régulières.' : 'Continue les entretiens et récompense les efforts.');
    // 7. réputation
    const note = R[n - 1].note;
    add('Réputation (note en ligne)', `${String(note).replace('.', ',')}/5`, '3/5 ou plus', note >= 3,
      'La note résume l\'avis des clients : accueil, qualité, attente, prix.',
      note < 2.5 ? "Une mauvaise note fait fuir les nouveaux clients pendant longtemps : la réputation remonte beaucoup plus lentement qu'elle ne baisse." : "Une bonne note attire de nouveaux clients sans dépenser en publicité.",
      note < 3 ? 'Lis les avis chaque semaine : ils te disent ce qui ne va pas (attente, prix, accueil, qualité).' : 'Entretiens ta réputation avec une équipe motivée et un planning bien géré.');
    // 8. stock
    if (stockOn(g, f)) {
      const rup = R.reduce((a, r) => a + (r.rupture || 0), 0), pertes = R.reduce((a, r) => a + (r.ch.pertes || 0) + (r.ch.stockage || 0) + (r.ch.perteFact || 0), 0);
      add('Gestion du stock et des factures', `${fr(rup)} prestation${rup > 1 ? 's' : ''} perdue${rup > 1 ? 's' : ''} par rupture · ${eu(pertes)} de pertes`, '0 rupture, pertes < 100 €', rup === 0 && pertes < 100,
        'Le stock doit couvrir la consommation de la semaine, car la commande n\'arrive que la semaine suivante. Les pertes regroupent produits périmés, frais de stockage et factures fausses non contestées.',
        rup > 0 ? 'Les ruptures font perdre des clients ET de la réputation.' : pertes >= 100 ? "Le surstock immobilise de l'argent qui manque ensuite en trésorerie." : 'Stock bien maîtrisé.',
        'Commande chaque semaine l\'équivalent de ta consommation, et vérifie bon de commande, bon de livraison et facture.');
      if (g.options.seuils !== false) {
        let ok = 0, tot = 0; const S = f.seuils || {};
        for (const p of pack.prestations) { const C = Math.round(p.base); const V = { min: Math.round(C * 0.5), al: Math.round(C * 1.5), max: Math.round(C * 2.5) }; for (const k of ['min', 'al', 'max']) { tot++; if (S[p.k] && S[p.k][k] != null && Math.abs(S[p.k][k] - V[k]) <= 1) ok++; } }
        add('Seuils de stock', `${ok}/${tot} seuils justes`, `${tot}/${tot}`, ok === tot,
          "Les seuils (minimum, alerte, maximum) te disent quand commander et combien garder. Ils dépendent de ta consommation, du délai de livraison et de la sécurité que tu veux garder.",
          ok === tot ? 'Des seuils justes évitent à la fois les ruptures et le surstock.' : "Avec des seuils faux, les signaux 'commande' ou 'surstock' arrivent au mauvais moment : ruptures ou argent immobilisé.",
          ok === tot ? 'Revois tes seuils si ta consommation change (pub, saison, recrutement).' : "Reprends la méthode : stock minimum = sécurité ; alerte = minimum + consommation pendant le délai ; maximum = alerte + une semaine de consommation.");
      }
    }
    // 9. publicité (lecture des effets, sans dévoiler les coefficients)
    const totDem = r => pack.prestations.reduce((a, p) => a + (r.dem[p.k] || 0), 0);
    if (!pack.simple && n >= 3) {
      const pubs = R.map(r => (r.dsum && r.dsum.pub) || 0), sans = pubs.filter(x => !x).length, gros = pubs.filter(x => x >= 500).length;
      const d0 = totDem(R[0]), d1 = totDem(R[n - 1]), evo = d0 > 0 ? (d1 / d0 - 1) * 100 : 0;
      const val = sans === n ? 'aucune publicité' : `${n - sans} semaine${n - sans > 1 ? 's' : ''} sur ${n} avec de la publicité`;
      add('Publicité', val, 'un budget modéré, chaque semaine', sans <= 1 && gros <= 1,
        `Ta demande est passée de ${fr(d0)} à ${fr(d1)} clients par semaine (${evo >= 0 ? '+' : ''}${fr(evo)} %). Une partie de la clientèle est fidèle ; les autres clients oublient vite un commerce qu'ils ne voient plus, et l'effet d'une publicité s'estompe en quelques semaines.`,
        sans > n / 2 ? "Sans publicité, la clientèle de passage glisse peu à peu vers les concurrents : sur une année, l'entreprise ne garde que ses fidèles." : gros >= 2 ? 'Un très gros budget attire du monde, mais chaque euro supplémentaire rapporte de moins en moins : la publicité finit par coûter plus qu\'elle ne rapporte.' : 'Une présence régulière entretient la notoriété.',
        sans > n / 2 ? 'Un petit budget régulier vaut mieux que rien, ou qu\'un gros coup de temps en temps.' : gros >= 2 ? 'Compare ce que la pub t\'a coûté et les clients gagnés : un budget plus modeste suffit souvent.' : 'Vérifie que ton équipe peut servir les clients que la publicité attire.');
    }
    // 10. prix et planning
    if (n >= 3) {
      const loadAvg = R.reduce((a, r) => a + (r.load || 0), 0) / n;
      const pr = pack.prestations.reduce((a, p) => a + f.prices[p.k] / p.ref, 0) / pack.prestations.length;
      if (loadAvg > 1.1 && pr <= 1.03) add('Prix et planning', `planning rempli à ${fr(loadAvg * 100)} % · prix ${pr >= 1 ? '+' : ''}${fr((pr - 1) * 100)} % / marché`, 'des prix qui suivent la demande', false,
        "Ton planning était souvent plein : des clients sont repartis sans être servis. Quand la demande dépasse ce que l'équipe peut faire, on peut monter un peu les prix ou recruter.",
        'Un commerce débordé et pas cher s\'épuise : salariés fatigués, clients qui attendent, marge trop faible.',
        'Teste une petite hausse de prix et observe les clients ; ou recrute si la demande reste forte plusieurs semaines.');
      else if (pr > 1.15 && totDem(R[n - 1]) < totDem(R[0])) add('Prix et clientèle', `prix ${fr((pr - 1) * 100)} % au-dessus du marché`, 'un prix justifié par la qualité', false,
        'Les clients comparent : un prix nettement plus élevé fait partir une partie d\'entre eux, sauf si la qualité du service suit.',
        'Sur la durée, un prix trop haut sans qualité réserve l\'entreprise à quelques clients.',
        'Justifie ton prix (gamme premium, équipe formée, pas d\'attente) ou rapproche-toi du marché.');
    }
    // 11. qualité de service
    if (n >= 3) {
      const train = R.filter(r => r.dsum && r.dsum.training).length, rais = R.filter(r => r.dsum && r.dsum.raise).length;
      const lostT = R.reduce((a, r) => a + Object.values(r.lost || {}).reduce((x, y) => x + y, 0), 0), servT = R.reduce((a, r) => a + Object.values(r.served || {}).reduce((x, y) => x + y, 0), 0);
      const okS = (train > 0 || pack.simple) && rais > 0 && lostT < 0.1 * (lostT + servT);
      add('Qualité de service', `${train} formation${train > 1 ? 's' : ''} · ${rais} semaine${rais > 1 ? 's' : ''} avec augmentation · ${fr(lostT / Math.max(1, lostT + servT) * 100)} % de clients non servis`, 'équipe formée, motivée, disponible', okS,
        "Une partie des clients compare les commerces, et pour eux la qualité du service compte encore plus que le prix : une équipe compétente, de bonne humeur, disponible, et une bonne réputation.",
        okS ? 'Ces clients exigeants restent et font venir les autres.' : "Sans formation ni reconnaissance, l'équipe s'use et ces clients partent chez les concurrents.",
        okS ? 'Continue : forme régulièrement, reconnais les efforts, évite les longues attentes.' : 'Forme tes salariés, augmente-les au bon moment et recrute avant que le planning déborde.');
    }
    return out;
  }

  // Recommandations personnalisées de fin de partie
  function recos(g, f) {
    const pack = PK(g, f.pack), R = f.results, out = [];
    if (!R.length) return [];
    const add = (pri, kind, m) => out.push({ pri, kind, m });
    const wl = a => a.length === 1 ? 'la semaine ' + a[0] : 'les semaines ' + a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
    const T = r => r._true || {};
    // prix
    const prs = R.map(r => T(r).pr).filter(x => x);
    const avgPr = prs.reduce((a, b) => a + b, 0) / Math.max(1, prs.length);
    const cr = coutRevient(g, f);
    const under = pack.prestations.filter(p => f.prices[p.k] < cr[p.k].total);
    if (under.length) add(9, '-', `À la fin de la partie, ton prix « ${under.map(p => p.nom).join(' », « ')} » était <b>sous ton coût de revient</b> : chaque client te faisait perdre de l'argent. Recalcule le coût de revient et applique le coefficient de la branche.`);
    else if (avgPr < 0.93) add(7, '-', `Tes prix sont restés en moyenne <b>${Math.round((1 - avgPr) * 100)} % sous le prix du marché</b>. Tu travaillais beaucoup pour une petite marge. Une étude de prix t'aurait montré que tu pouvais augmenter.`);
    else if (avgPr > 1.3) add(7, '-', `Tes prix étaient en moyenne <b>${Math.round((avgPr - 1) * 100)} % au-dessus du marché</b> : des clients sont partis chez les concurrents. Regarde les avis « trop cher » et l'étude de prix.`);
    else add(2, '+', 'Tes prix étaient cohérents avec le marché et couvraient tes coûts.');
    // motivation
    const lowMot = R.filter(r => T(r).mot < 45).map(r => r.week);
    const raised = R.filter(r => r.dsum && (r.dsum.raise || r.dsum.prime)).map(r => r.week);
    if (lowMot.length) add(9, '-', `Ton équipe était <b>démotivée ${wl(lowMot)}</b>. ${raised.length ? `Tu as fait un geste (augmentation ou prime) ${wl(raised)}, mais trop tard ou pas assez : une augmentation met 2 semaines à agir.` : "Tu n'as jamais augmenté ni récompensé tes salariés."} Un entretien individuel t'aurait permis de connaître leurs attentes.`);
    else if (raised.length) add(3, '+', `Tu as pensé à tes salariés (${wl(raised)}) : leur motivation est restée correcte.`);
    // capacité
    const lostW = R.filter(r => r.lostRatio > 0.1).map(r => r.week);
    const hires = R.filter(r => r.dsum && r.dsum.hire).map(r => r.week);
    if (lostW.length) add(8, '-', `Des clients sont repartis faute de place ${wl(lostW)} (planning plein). ${hires.length ? `Tu as recruté ${wl(hires)}` : "Tu n'as pas recruté"} : un recrutement demande une annonce, puis une semaine d'adaptation. Il faut l'anticiper dès que le planning dépasse 95 %.`);
    const idle = R.filter(r => r.load < 0.6).map(r => r.week);
    if (idle.length >= 2) add(6, '-', `Ton équipe était sous-occupée ${wl(idle)} (planning sous 60 %). Trop de salariés pour l'activité : soit attirer des clients (prix, publicité), soit ne pas recruter.`);
    // gamme / segment
    if (!pack.simple) {
      const prem = R.filter(r => r.gamme === 'prem').length, avgP = avgPr;
      if (prem >= R.length / 2 && avgP < 1.1) add(6, '-', 'Tu étais en <b>gamme premium</b> avec des prix proches du marché : tu payais des produits chers sans les faire payer. La clientèle exigeante accepte des prix plus élevés.');
      if (prem >= R.length / 2 && avgP >= 1.15 && f.cum.res > 0) add(3, '+', 'Ton positionnement haut de gamme (produits premium et prix élevés) était cohérent.');
      if (!R.some(r => r.dsum && r.dsum.seg)) add(3, '-', "L'étude de marché par segment t'aurait montré quelles clientèles vivent dans le quartier et ce qu'elles attendent.");
    }
    // stock
    const rup = R.filter(r => r.rupture > 0).map(r => r.week);
    if (rup.length) add(8, '-', `<b>Rupture de stock</b> ${wl(rup)} : des clients n'ont pas pu être servis. Commande chaque semaine environ ce que tu consommes, la livraison arrive la semaine suivante.`);
    const perte = R.reduce((a, r) => a + (r.ch.pertes || 0) + (r.ch.stockage || 0), 0);
    if (perte > 150) add(5, '-', `Ton surstock t'a coûté environ <b>${Math.round(perte)} €</b> (produits périmés et frais de stockage). Commande au plus juste.`);
    const fact = R.filter(r => r.ch.perteFact > 0).map(r => r.week);
    if (fact.length) add(7, '-', `Une facture fournisseur fausse n'a pas été contestée ${wl(fact)}. Compare toujours <b>bon de commande, bon de livraison et facture</b> avant de payer.`);
    else if (R.some(r => r.ch.avoir > 0)) add(3, '+', 'Tu as repéré une erreur de facturation et obtenu un avoir : bon réflexe !');
    // trésorerie
    const neg = R.filter(r => r.cash < 0).map(r => r.week);
    if (neg.length) add(8, '-', `Ta trésorerie était <b>négative ${wl(neg)}</b> : la banque t'a facturé des agios. ${f.loan ? 'Le prêt a aidé, mais il coûte des intérêts.' : 'Un prêt demandé à temps aurait coûté moins cher que le découvert.'}`);
    // informations
    if (!R.some(r => r.dsum && r.dsum.info)) add(5, '-', "Tu n'as utilisé aucune étude ni enquête : tu as pris tes décisions à l'aveugle. S'informer coûte un peu, mais évite de grosses erreurs.");
    // évènements
    for (const e of g.events) {
      const r = R.find(x => x.week === e.week), nx = R.find(x => x.week === e.week + 1); if (!r) continue;
      const ev = EVENEMENTS[e.id];
      if ((e.id === 'fete' || e.id === 'presse') && r.lostRatio > 0.08) add(6, '-', `Semaine ${e.week} (${ev.nom}) : la demande a bondi et tu as perdu ${Math.round(r.lostRatio * 100)} % des clients. Les heures supplémentaires ou un stock renforcé auraient permis d'en profiter.`);
      if ((e.id === 'fete' || e.id === 'presse') && r.lostRatio <= 0.08) add(2, '+', `Semaine ${e.week} (${ev.nom}) : tu as absorbé le surplus de clients.`);
      if (e.id === 'fournisseur') { const after = nx || r; const up = pack.prestations.some(p => after.prices[p.k] > r.prices[p.k] + 0.01); if (!up) add(6, '-', `Après la hausse des prix fournisseurs (semaine ${e.week}), tu n'as pas revu tes prix : ta marge a diminué. Quand un coût augmente, recalcule ton coût de revient.`); }
      if (e.id === 'lowcost') { const dn = (nx || r).lostRatio; const prev = R.find(x => x.week === e.week - 1); if (prev && r.ca < prev.ca * 0.9) add(5, '-', `Semaine ${e.week} : l'arrivée d'un concurrent low-cost t'a fait perdre du chiffre d'affaires. Face à lui, mise sur la qualité, l'accueil et la fidélité plutôt que sur une guerre des prix.`); }
      if (e.id === 'maladie' && r.lostRatio > 0.08) add(4, '-', `Semaine ${e.week} (épidémie) : un salarié absent, des clients perdus. Les heures supplémentaires servent à ce genre de situation.`);
    }
    // diagnostic
    const dg = f.diag.filter(x => x.week > 1);
    const empty = dg.filter(x => !x.text || x.text.trim().length < 10).length;
    if (dg.length && empty > dg.length / 2) add(4, '-', 'Ton journal de bord est souvent vide : écrire son diagnostic oblige à analyser avant de décider.');
    if (f.cum.res > 0) add(1, '+', `Ton entreprise termine avec un résultat cumulé positif de ${Math.round(f.cum.res).toLocaleString('fr-FR')} €.`);
    out.sort((a, b) => b.pri - a.pri);
    const bad = out.filter(x => x.kind === '-').slice(0, 5), good = out.filter(x => x.kind === '+').slice(0, 3);
    return [...bad, ...good].map(({ kind, m }) => ({ kind, m }));
  }

  // Vue élève (sans variables cachées)
  function studentView(g, f) {
    const pack = PK(g, f.pack);
    const strip = res => { if (!res) return null; const { _true, ...rest } = res; return rest; };
    return {
      token: f.token, student: f.student, nom: f.nom, pack: f.pack, cash: f.cash, surcharge: surcharge(f), prices: f.prices, gamme: f.gamme, horaires: f.horaires, ot: f.ot,
      staff: f.staff.map(s => ({ id: s.id, nom: s.nom, wage: s.wage, wsr: s.wsr, since: s.since, newbie: s.newbie > 0 })),
      candidates: f.candidates.map(c => ({ id: c.id, nom: c.nom, exp: c.exp, diplome: c.diplome, wage: c.wage, comment: c.comment })),
      results: f.results.map(strip), cum: f.cum, rank: f.rank, prevRank: f.prevRank, n: g.order.length, validated: f.validated,
      loan: f.loan, paie: g.options.paie && g.phase === 'brief' ? { nom: f.paie.nom, lines: f.paie.lines } : null, paieRes: f.paieRes, paieErr: f.paieRes ? f.paie.err : null, tva: pack.tva ?? 20, guide: g.options.guide, aide: g.options.aide ?? (g.options.guide ? 2 : 0), cr: { coutMin: coutRevient(g, f).coutMin }, recos: g.phase === 'end' ? recos(g, f) : null, analyse: g.phase === 'end' ? analyse(g, f) : null, avatar: f.avatar, mood: mood(f), seuilsOn: stockOn(g, f) && g.options.seuils !== false, seuils: f.seuils || null, stockOn: stockOn(g, f), stock: f.stock, order: f.order, docs: f.docs ? { ...f.docs, err: undefined, totalJuste: undefined } : null, port: PORT, kit: Object.fromEntries(pack.prestations.map(p => [p.k, kitPrice(g, f, p)])), pk: { salaire: pack.salaire, tresor: pack.tresor, fixes: pack.fixes, refs: Object.fromEntries(pack.prestations.map(p => [p.k, p.ref])), bases: Object.fromEntries(pack.prestations.map(p => [p.k, Math.round(p.base)])), mats: Object.fromEntries(pack.prestations.map(p => [p.k, p.mat])) }, dossier: dossierOf(g, f.pack), mods: { cout: g.mods.cout, smic: g.mods.smic },
      hints: f.hints, qcmDone: f.qcm.map(q => q.week), msgs: (g.msgs || []).filter(m => m.to === 'all' || m.to === f.token).slice(-20), diag: f.diag.map(d => ({ week: d.week, text: d.text })),
      dec: f.dec
    };
  }
  function publicView(g) {
    return {
      code: g.code, week: g.week, weeks: g.weeks, phase: g.phase, packs: g.packs, paused: !!g.paused, qcmWeeks: qcmWeeks(g), qcmOpen: qcmOpen(g), taux: g.options.taux || 0.02, options: { qcm: g.options.qcm, auto: g.options.auto, guide: g.options.guide, paie: g.options.paie, duree: g.options.duree, aideCout: g.options.aideCout },
      news: g.news, deadline: g.deadline, qcmBonus: qcmOpen(g) || (g.phase === 'brief' ? false : false), scenario: g.scenario.nom, nextEvents: g.events.filter(e => e.week === g.week).map(e => EVENEMENTS[e.id].annonce),
      board: g.order.map(t => { const f = g.firms[t]; return { t, avatar: f.avatar, mood: mood(f), nom: f.nom, student: f.student, pack: f.pack, rank: f.rank, prevRank: f.prevRank, rent: r2(rentab(f)), res: r2(f.cum.res), cash: f.cash, validated: f.validated, ca: f.results.length ? f.results[f.results.length - 1].ca : 0 }; })
    };
  }
  // humeur du personnage selon les résultats
  function mood(f) {
    const R = f.results; if (!R.length) return 'neutre';
    const L = R[R.length - 1], P = R[R.length - 2];
    const up = f.prevRank && f.rank < f.prevRank, down = f.prevRank && f.rank > f.prevRank;
    if (f.rank === 1 && R.length > 1) return 'nargue';
    if (P && Math.abs(L.res - P.res) > Math.max(300, Math.abs(P.res) * 0.8)) return L.res > P.res ? 'surpris' : 'colere';
    if (L.res < 0) return P && L.res < P.res ? 'colere' : 'triste';
    if (up) return 'joie';
    if (down) return 'triste';
    return L.res > 0 && f.cash > 0 ? 'fier' : 'neutre';
  }
  const qcmWeeks = g => { const a = Math.max(2, Math.ceil(g.weeks * 0.45)); return g.weeks >= 6 ? [a, g.weeks - 1] : [a]; };
  const qcmPlanned = g => !!g.options.qcm && qcmWeeks(g).includes(g.week);
  const qcmOnAt = (g, w) => !(g.qcmOff && g.qcmOff[w]) && ((g.qcmOn && g.qcmOn[w]) || g.qcmForce === w || (!!g.options.qcm && qcmWeeks(g).includes(w)));
  const qcmOpen = g => g.phase === 'decide' && qcmOnAt(g, g.week);

  return { VARIANTS, dossierOf, surcharge, BOTS, botDecision, addBots, botsPlay, analyse, qcmOnAt, DIFF_NOMS, qcmPlanned, SEGS, SEGETUDE, recos, qcmWeeks, PK, stockOn, kitPrice, PORT, mood, PSY, newGame, addFirm, simulateWeek, diagnose, coutRevient, makeQcm, gradeQcm, hintFor, studentView, publicView, rentab, humeur, qcmOpen, activeEvents, GAMME, CHARGES, ANNONCE, FORMATION, ENQUETE, ETUDE, r2, rng, hash };
})();
if (typeof module !== 'undefined') module.exports = ENG;
