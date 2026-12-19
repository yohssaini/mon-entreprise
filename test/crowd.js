const ENG = require('../src/engine.js');
const mk = (pm, gamme) => (g,f,w) => { const pk=ENG.PK(g,f.pack); const d={prices:{},raises:{},order:{},gamme};
  pk.prestations.forEach(p=>{ d.prices[p.k]=p.ref*pm; d.order[p.k]=Math.max(0,Math.round(p.base*1.2*2-f.stock[p.k]));});
  if(w===2) f.staff.forEach(s=>d.raises[s.id]=5); const last=f.results.at(-1); if(last && last.load>1.05 && !f.candidates.length && f.staff.length<4) d.annonce=true; if(f.candidates.length) d.hire=f.candidates[0].id; return d; };
const mixes = { mix95: [['prem',1.3],['prem',1.3],['std',1.1],['eco',0.95]], mix85: [['prem',1.3],['prem',1.3],['std',1.1],['eco',0.85]], mix80: [['prem',1.3],['std',1.1],['std',1.1],['eco',0.8]], ecoVsStd: [['std',1.1],['std',1.1],['eco',0.9],['eco',0.9]] };
for (const pack of ['coiffure','esthetique']) for (const [n, m] of Object.entries(mixes)) {
  const res = m.map(()=>0);
  for (let seed=1; seed<=6; seed++){ const g = ENG.newGame({code:'A', packs:[pack], weeks:6, seed, options:{stock:true}});
    m.forEach((x,i)=>ENG.addFirm(g,'t'+i,'s'+i,'f'+i,pack)); g.phase='decide';
    for (let w=1; w<=6; w++){ m.forEach((x,i)=>{const f=g.firms['t'+i]; f.dec=mk(x[1],x[0])(g,f,w);}); ENG.simulateWeek(g); g.week++; }
    m.forEach((x,i)=>res[i]+=ENG.rentab(g.firms['t'+i])/6); }
  console.log(pack, n.padEnd(8), m.map((x,i)=>x[0]+':'+Math.round(res[i])).join(' '));
}
