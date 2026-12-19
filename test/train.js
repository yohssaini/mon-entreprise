const ENG = require('../src/engine.js');
for (const pack of ['coiffure', 'esthetique']) {
  const acc = {}, cli = {};
  for (let seed = 1; seed <= 8; seed++) {
    const g = ENG.newGame({ code: 'A', packs: [pack], weeks: 6, seed, stock: true, diff: 2 });
    const n = ['premSans', 'premForm', 'stdSans']; n.forEach((k, i) => ENG.addFirm(g, 't' + i, k, k, pack)); g.phase = 'decide';
    for (let w = 1; w <= 6; w++) { n.forEach((k, i) => { const f = g.firms['t' + i]; const d = ENG.botDecision(g, f, k === 'stdSans' ? 'bon' : 'premium'); if (k === 'premForm' && w <= 4) d.training = f.staff[(w - 1) % f.staff.length].id; f.dec = d; }); ENG.simulateWeek(g); g.week++; }
    n.forEach((k, i) => { const f = g.firms['t' + i]; (acc[k] = acc[k] || []).push(f.cum.res); const tot = r => Object.values(r.served).reduce((a, b) => a + b, 0) + Object.values(r.lost || {}).reduce((a, b) => a + b, 0); (cli[k] = cli[k] || []).push(tot(f.results[5])); });
  }
  const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
  console.log(pack, ['premSans', 'premForm', 'stdSans'].map(k => `${k}: rés ${avg(acc[k])} € demande S6 ${avg(cli[k])}`).join(' | '));
}
