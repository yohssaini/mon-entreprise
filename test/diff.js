const ENG = require('../src/engine.js');
// "correct" : prix 0.95-1.0 x marché, commande 80 % de la conso, augmentation tardive (S3), recrute avec retard, une étude
const strat = {
  correct: (g,f,w)=>{ const pk=ENG.PK(g,f.pack); const d={prices:{},raises:{},order:{}}; const L=f.results.at(-1);
    pk.prestations.forEach(p=>{ d.prices[p.k]=Math.round(p.ref*0.97); if(ENG.stockOn(g,f)){const cons=L?L.served[p.k]+L.lost[p.k]:p.base; d.order[p.k]=Math.max(0,Math.round(cons*0.8*2-f.stock[p.k]));}});
    if(w===3) f.staff.forEach(s=>d.raises[s.id]=3); if(w===2) d.survey=true; if(w%2===0) d.pub=100;
    if(L&&L.load>1.15&&!f.candidates.length&&f.staff.length<4) d.annonce=true; if(f.candidates.length) d.hire=f.candidates[0].id; return d; },
  bon: (g,f,w)=>{ const pk=ENG.PK(g,f.pack); const d={prices:{},raises:{},order:{}}; const L=f.results.at(-1);
    pk.prestations.forEach(p=>{ d.prices[p.k]=p.ref*1.08; if(ENG.stockOn(g,f)){const cons=L?L.served[p.k]+L.lost[p.k]:p.base; d.order[p.k]=Math.max(0,Math.round(cons*1.1*2-f.stock[p.k]));}});
    if(w===2) f.staff.forEach(s=>d.raises[s.id]=5);
    if(L&&L.load>1.0&&!f.candidates.length&&f.staff.length<4) d.annonce=true; if(f.candidates.length) d.hire=f.candidates[0].id; return d; },
  faible: (g,f,w)=>{ const pk=ENG.PK(g,f.pack); const d={prices:{},order:{}}; const L=f.results.at(-1);
    pk.prestations.forEach(p=>{ d.prices[p.k]=Math.round(p.ref*0.85); if(ENG.stockOn(g,f)){const cons=L?L.served[p.k]:p.base; d.order[p.k]=Math.max(0,Math.round(cons*0.6));}}); d.pub=250; d.survey=true; d.study=true; return d; },
};
for (const diff of [1,2,3,4,5]) { const rows=[];
 for (const pack of ['coiffure','esthetique','prothese','assp','aepa']) { const acc={};
  for (let seed=1; seed<=6; seed++){ const g=ENG.newGame({code:'A',packs:[pack],weeks:6,seed,stock:true,diff});
   const n=Object.keys(strat); n.forEach((k,i)=>ENG.addFirm(g,'t'+i,k,k,pack)); g.phase='decide';
   for (let w=1; w<=6; w++){ n.forEach((k,i)=>{const f=g.firms['t'+i]; f.dec=strat[k](g,f,w);}); ENG.simulateWeek(g); g.week++; }
   n.forEach((k,i)=>{ (acc[k]=acc[k]||[]).push(ENG.rentab(g.firms['t'+i])); }); }
  rows.push(pack.slice(0,5)+' '+Object.entries(acc).map(([k,a])=>`${k} ${Math.round(a.reduce((x,y)=>x+y,0)/a.length)}% (min ${Math.round(Math.min(...a))})`).join(' | ')); }
 console.log('== niveau', diff); rows.forEach(r=>console.log('  '+r)); }
