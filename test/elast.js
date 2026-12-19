const ENG = require('../src/engine.js');
for (const pack of ['coiffure', 'esthetique', 'assp']) for (const diff of [1, 2, 3, 5]) {
  let a = 0, b = 0;
  for (let seed = 1; seed <= 10; seed++) for (const up of [0, 1]) {
    const g = ENG.newGame({ code: 'A', packs: [pack], weeks: 6, seed, stock: true, diff });
    ['x', 'y', 'z', 'w'].forEach((k, i) => ENG.addFirm(g, 't' + i, k, k, pack)); g.phase = 'decide';
    let tot = 0;
    for (let w = 1; w <= 6; w++) {
      [0, 1, 2, 3].forEach(i => { const f = g.firms['t' + i]; const d = ENG.botDecision(g, f, 'bon'); const pk = ENG.PK(g, f.pack); pk.prestations.forEach(p => d.prices[p.k] = p.ref * (i === 0 && up ? 1.1 : 1)); d.pub = 100; f.dec = d; });
      ENG.simulateWeek(g); g.week++;
      if (w >= 3) { const r = g.firms.t0.results.at(-1); tot += Object.values(r.served).reduce((x, y) => x + y, 0) + Object.values(r.lost).reduce((x, y) => x + y, 0); }
    }
    if (up) b += tot; else a += tot;
  }
  console.log(pack, 'diff', diff, 'prix +10 % → ventes', Math.round((b / a - 1) * 100) + ' %');
}
