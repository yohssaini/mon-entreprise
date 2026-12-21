const E = require('../src/engine.js');
const profs = Object.keys(E.BOTS);
for (const diff of [1, 2, 3, 4, 5]) {
  const acc = {};
  for (const pack of ['coiffure', 'esthetique', 'prothese', 'assp', 'aepa'])
    for (let seed = 1; seed <= 6; seed++) {
      const g = E.newGame({ code: 'A', packs: [pack], weeks: 6, seed, stock: true, diff });
      E.addBots(g, profs.map(p => ({ pack, prof: p, n: 1 })));
      g.phase = 'decide';
      for (let w = 1; w <= 6; w++) { E.botsPlay(g); E.simulateWeek(g); g.week++; }
      for (const t of g.order) { const f = g.firms[t]; (acc[f.bot] = acc[f.bot] || []).push(E.rentab(f)); }
    }
  console.log('niveau', diff, profs.map(p => `${p} ${Math.round(acc[p].reduce((a, b) => a + b, 0) / acc[p].length)}%`).join(' | '));
}
