const ENG = require('../src/engine.js');
const ups = [1.05, 1.1, 1.15, 1.2, 1.3];
for (const pack of ['coiffure', 'assp']) { const out = [];
  for (const up of ups) { let a = 0, b = 0;
    for (let seed = 1; seed <= 10; seed++) for (const on of [0, 1]) {
      const g = ENG.newGame({ code: 'A', packs: [pack], weeks: 6, seed, stock: true, diff: 2, variant: 'A' });
      ['x', 'y', 'z', 'w'].forEach((k, i) => ENG.addFirm(g, 't' + i, k, k, pack)); g.phase = 'decide';
      let tot = 0;
      for (let w = 1; w <= 6; w++) {
        [0, 1, 2, 3].forEach(i => { const f = g.firms['t' + i]; const d = ENG.botDecision(g, f, 'bon'); ENG.PK(g, f.pack).prestations.forEach(p => d.prices[p.k] = p.ref * (i === 0 && on ? up : 1)); d.pub = 100; f.dec = d; });
        ENG.simulateWeek(g); g.week++;
        if (w >= 4) { const r = g.firms.t0.results.at(-1); tot += Object.values(r.served).reduce((x, y) => x + y, 0) + Object.values(r.lost).reduce((x, y) => x + y, 0); }
      }
      if (on) b += tot; else a += tot;
    }
    out.push(`+${Math.round((up - 1) * 100)}% → ${Math.round((b / a - 1) * 100)}%`);
  }
  console.log(pack, out.join(' | '));
}
