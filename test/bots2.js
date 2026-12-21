const E = require('../src/engine.js');
const run = (profs, diff, packs) => { const acc = {};
  for (const pack of packs) for (let seed = 1; seed <= 6; seed++) {
    const g = E.newGame({ code: 'A', packs: [pack], weeks: 6, seed, stock: true, diff });
    E.addBots(g, profs.map(p => ({ pack, prof: p, n: 1 }))); g.phase = 'decide';
    for (let w = 1; w <= 6; w++) { E.botsPlay(g); E.simulateWeek(g); g.week++; }
    for (const t of g.order) { const f = g.firms[t]; (acc[f.bot] = acc[f.bot] || []).push(E.rentab(f)); } }
  return profs.map(p => `${p} ${Math.round(acc[p].reduce((a, b) => a + b, 0) / acc[p].length)}%`).join(' | '); };
const all = ['coiffure', 'esthetique', 'prothese', 'assp', 'aepa'];
console.log('sans passif, niv 2      :', run(['excellent', 'bon', 'correct', 'faible', 'premium', 'eco'], 2, all));
console.log('avec passif, niv 2      :', run(['excellent', 'bon', 'correct', 'faible', 'passif'], 2, all));
console.log('premium coiff/esth niv 2:', run(['bon', 'premium', 'eco'], 2, ['coiffure', 'esthetique']));
console.log('premium simples niv 2   :', run(['bon', 'premium'], 2, ['prothese', 'assp', 'aepa']));
console.log('3 bons seuls niv 2      :', run(['bon', 'correct', 'excellent'], 2, all));
