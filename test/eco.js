const ENG = require('../src/engine.js');
const mk = (pm, raiseW, gamme='std') => (g,f,w) => { const pk=ENG.PK(g,f.pack); const d={prices:{},raises:{},order:{},gamme};
  pk.prestations.forEach(p=>{ d.prices[p.k]=p.ref*pm; if(ENG.stockOn(g,f)) d.order[p.k]=Math.max(0,Math.round(p.base*1.2*(w<8?2:1)-f.stock[p.k]));});
  if(w===raiseW) f.staff.forEach(s=>d.raises[s.id]=5);
  const last=f.results.at(-1); if(last && last.load>1.05 && !f.candidates.length && f.staff.length<4) d.annonce=true; if(f.candidates.length) d.hire=f.candidates[0].id;
  return d; };
const S = { passif:(g,f,w)=>({}), p100:mk(1,2), p110:mk(1.1,2), p120:mk(1.2,2), p135:mk(1.35,2), p150:mk(1.5,2), prem130:mk(1.3,2,'prem'), prem150:mk(1.5,2,'prem'), prem110:mk(1.1,2,'prem'), eco85:mk(0.85,2,'eco'), eco95:mk(0.95,2,'eco') };
for (const pack of ['coiffure','esthetique','prothese','assp','aepa']) {
 const agg={};
 for (let seed=1; seed<=6; seed++){
  const g = ENG.newGame({code:'ABCD', packs:[pack], weeks:8, seed, options:{stock:true}});
  const names=Object.keys(S); names.forEach((n,i)=>ENG.addFirm(g,'t'+i,n,n,pack)); g.phase='decide';
  for (let w=1; w<=8; w++){ names.forEach((n,i)=>{const f=g.firms['t'+i]; f.dec=S[n](g,f,w);}); ENG.simulateWeek(g); g.week++; }
  names.forEach((n,i)=>{const f=g.firms['t'+i]; (agg[n]=agg[n]||[]).push([Math.round(f.cum.res), Math.round(f.cash)]);});
  if(seed===1) names.forEach((n,i)=>{const f=g.firms['t'+i]; if(n==='p120') console.log(pack,n,'weekly res',f.results.map(r=>Math.round(r.res)).join(' '),'ch',JSON.stringify(f.results.at(-1).ch));});
 }
 console.log('==',pack, Object.entries(agg).map(([n,a])=>`${n}: res ${Math.round(a.reduce((s,x)=>s+x[0],0)/a.length)} cash ${Math.round(a.reduce((s,x)=>s+x[1],0)/a.length)}`).join(' | '));
}
