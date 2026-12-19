const ENG = require('../src/engine.js');
const V = { pub0: 0, pub100: 100, pub250: 250, pub500: 500 };
for (const pack of ['coiffure', 'esthetique']) for (const diff of [2, 4]) {
  const acc = {}, cli = {};
  for (let seed = 1; seed <= 8; seed++) {
    const g = ENG.newGame({ code: 'A', packs: [pack], weeks: 6, seed, stock: true, diff });
    const n = Object.keys(V); n.forEach((k, i) => ENG.addFirm(g, 't' + i, k, k, pack)); g.phase = 'decide';
    for (let w = 1; w <= 6; w++) { n.forEach((k, i) => { const f = g.firms['t' + i]; const d = ENG.botDecision(g, f, 'bon'); d.pub = V[k]; f.dec = d; }); ENG.simulateWeek(g); g.week++; }
    n.forEach((k, i) => { const f = g.firms['t' + i]; (acc[k] = acc[k] || []).push(f.cum.res); const R = f.results; const tot = r => Object.values(r.served).reduce((a, b) => a + b, 0) + Object.values(r.lost || {}).reduce((a, b) => a + b, 0); (cli[k] = cli[k] || []).push([tot(R[0]), tot(R[5])]); });
  }
  const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
  console.log(pack, 'diff', diff, Object.keys(V).map(k => `${k}: rés ${avg(acc[k])} € demande S1 ${avg(cli[k].map(x => x[0]))} → S6 ${avg(cli[k].map(x => x[1]))}`).join(' | '));
}
