/* ===================== PERSONNAGES ===================== */
const PERSOS = (() => {
  const SK = ['#f9d7c0', '#eab78f', '#c98b5e', '#8d5a3b', '#5e3a24'];
  const L = (id, nom, ton, skin, hair, hc, outfit, acc) => ({ id, nom, ton, skin: SK[skin], hair, hc, outfit, acc });
  const LIST = {
    coiffure: [
      L('cf1', 'Coco Crête', 'drôle', 1, 'crete', '#e64980', '#212529', ['ciseaux', 'boucle']),
      L('cf2', 'Mamie Brushing', 'drôle', 0, 'brushing', '#ced4da', '#ae3ec9', ['lunettes', 'peigne']),
      L('cf3', 'Rasta Rémy', 'drôle', 3, 'afro', '#2b2b2b', '#f59f00', ['ciseaux']),
      L('cf4', 'Mme Carré', 'sérieux', 2, 'carre', '#3b2314', '#0d7680', ['peigne']),
      L('cf5', 'Hugo Dégradé', 'sérieux', 4, 'court', '#111', '#343a40', ['ciseaux', 'barbe']),
      L('cf6', 'Lili Chignon', 'sérieux', 0, 'chignon', '#d9480f', '#495057', ['boucle'])
    ],
    esthetique: [
      L('es1', 'Glam Gloria', 'drôle', 2, 'volume', '#f783ac', '#d6336c', ['cils', 'vernis']),
      L('es2', 'Zen Zoé', 'drôle', 0, 'chignon', '#2f9e44', '#c3fae8', ['concombre']),
      L('es3', 'Paillette Paco', 'drôle', 1, 'crete', '#7048e8', '#fab005', ['cils']),
      L('es4', 'Mme Velours', 'sérieux', 3, 'carre', '#1b1b1b', '#862e9c', ['vernis', 'boucle']),
      L('es5', 'Inès Soin', 'sérieux', 1, 'queue', '#6b3e1f', '#ffffff', ['cils']),
      L('es6', 'Nadia Pro', 'sérieux', 4, 'boucles', '#1b1b1b', '#e64980', ['boucle'])
    ],
    prothese: [
      L('pr1', 'Docteur Molaire', 'drôle', 0, 'savant', '#f1f3f5', '#ffffff', ['blouse', 'loupe', 'dent']),
      L('pr2', 'Cro-Croc', 'drôle', 2, 'crete', '#1c7ed6', '#ffffff', ['blouse', 'dent']),
      L('pr3', 'Mme Céramique', 'sérieux', 1, 'chignon', '#3b2314', '#ffffff', ['blouse', 'lunettes']),
      L('pr4', 'Karim Précis', 'sérieux', 3, 'court', '#111', '#ffffff', ['blouse', 'loupe', 'barbe']),
      L('pr5', 'Jade Émail', 'sérieux', 0, 'queue', '#e8590c', '#ffffff', ['blouse', 'dent']),
      L('pr6', 'Prof Pivot', 'drôle', 4, 'chauve', '#111', '#ffffff', ['blouse', 'lunettes', 'moustache'])
    ],
    assp: [
      L('as1', 'Super Mamie', 'drôle', 0, 'brushing', '#e9ecef', '#2b8a3e', ['lunettes', 'cape']),
      L('as2', 'Tonton Câlin', 'drôle', 3, 'chauve', '#111', '#74b816', ['moustache', 'coeur']),
      L('as3', 'Fatou Soins', 'sérieux', 4, 'foulard', '#2b8a3e', '#d3f9d8', ['coeur']),
      L('as4', 'Julie Douceur', 'sérieux', 0, 'queue', '#b5651d', '#40c057', ['coeur']),
      L('as5', 'Mehdi Dispo', 'sérieux', 2, 'court', '#2b2b2b', '#2b8a3e', ['barbe']),
      L('as6', 'Turbo Tatie', 'drôle', 1, 'boucles', '#c92a2a', '#94d82d', ['lunettes'])
    ],
    aepa: [
      L('ae1', 'Doudou Dany', 'drôle', 2, 'afro', '#fab005', '#ff922b', ['hochet', 'noeud']),
      L('ae2', 'Mlle Bulle', 'drôle', 0, 'couettes', '#ff6b6b', '#4dabf7', ['noeud']),
      L('ae3', 'Capitaine Goûter', 'drôle', 3, 'crete', '#2b2b2b', '#fd7e14', ['hochet']),
      L('ae4', 'Mme Patience', 'sérieux', 1, 'carre', '#5c3d2e', '#e8590c', ['lunettes']),
      L('ae5', 'Sam Éveil', 'sérieux', 4, 'court', '#111', '#ffd43b', ['hochet']),
      L('ae6', 'Léa Câlinou', 'sérieux', 0, 'queue', '#f08c00', '#ffa8a8', ['noeud'])
    ]
  };
  const find = id => Object.values(LIST).flat().find(p => p.id === id);
  const dark = c => { const n = parseInt(c.slice(1), 16); const f = x => Math.max(0, Math.floor(x * 0.72)); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(x => x.toString(16).padStart(2, '0')).join(''); };

  function hair(p, back) {
    const c = p.hc, d = dark(c);
    switch (p.hair) {
      case 'crete': return back ? '' : `<path d="M50 32 L48 4 L58 22 L60 0 L66 22 L74 6 L70 32 Z" fill="${c}" stroke="${d}" stroke-width="2"/><path d="M36 42 Q40 28 54 26 L66 26 Q80 28 84 42 Q74 34 60 33 Q46 34 36 42Z" fill="${d}"/>`;
      case 'brushing': return back ? `<ellipse cx="60" cy="48" rx="40" ry="34" fill="${c}"/>` : `<path d="M30 52 Q24 20 60 16 Q96 20 90 52 Q86 34 74 32 Q66 40 50 34 Q38 36 30 52Z" fill="${c}" stroke="${d}" stroke-width="2"/>${[34, 46, 58, 70, 82].map(x => `<circle cx="${x}" cy="${x === 58 ? 16 : 22}" r="7" fill="${c}" stroke="${d}" stroke-width="1.5"/>`).join('')}`;
      case 'afro': return back ? `<circle cx="60" cy="44" r="42" fill="${c}"/>${[[22, 40], [98, 40], [30, 16], [90, 16], [60, 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="${c}"/>`).join('')}` : `<path d="M34 44 Q38 26 60 24 Q82 26 86 44 Q76 34 60 34 Q44 34 34 44Z" fill="${c}"/>`;
      case 'carre': return back ? `<path d="M26 50 Q24 18 60 16 Q96 18 94 50 L96 80 L80 80 L80 50 L40 50 L40 80 L24 80Z" fill="${c}"/>` : `<path d="M30 50 Q32 22 60 20 Q88 22 90 50 Q80 36 62 32 L58 40 Q44 36 30 50Z" fill="${c}" stroke="${d}" stroke-width="1.5"/>`;
      case 'court': return back ? '' : `<path d="M32 46 Q30 22 60 20 Q90 22 88 46 Q84 34 74 32 Q60 36 46 32 Q36 34 32 46Z" fill="${c}"/>`;
      case 'chignon': return back ? `<circle cx="60" cy="14" r="14" fill="${c}" stroke="${d}" stroke-width="2"/>` : `<path d="M30 50 Q30 22 60 22 Q90 22 90 50 Q84 34 60 32 Q36 34 30 50Z" fill="${c}" stroke="${d}" stroke-width="1.5"/>`;
      case 'queue': return back ? `<path d="M84 34 Q112 40 100 86 Q96 60 84 52Z" fill="${c}" stroke="${d}" stroke-width="2"/>` : `<path d="M30 50 Q30 20 60 20 Q90 20 90 50 Q80 32 56 32 Q38 34 30 50Z" fill="${c}" stroke="${d}" stroke-width="1.5"/>`;
      case 'boucles': return back ? `${[[28, 40], [26, 60], [92, 40], [94, 60], [36, 22], [84, 22], [60, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}"/>`).join('')}` : `${[[38, 30], [50, 24], [62, 23], [74, 26], [84, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}" stroke="${d}" stroke-width="1"/>`).join('')}`;
      case 'volume': return back ? `<path d="M18 70 Q10 10 60 8 Q110 10 102 70 Q96 40 60 36 Q24 40 18 70Z" fill="${c}"/>` : `<path d="M30 48 Q34 16 72 18 Q92 24 90 50 Q84 30 64 30 Q44 30 30 48Z" fill="${c}" stroke="${d}" stroke-width="2"/>`;
      case 'savant': return back ? `${[[26, 40], [94, 40], [30, 58], [90, 58]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}" stroke="#adb5bd" stroke-width="1.5"/>`).join('')}` : `<path d="M40 30 Q60 24 80 30" stroke="#adb5bd" stroke-width="2" fill="none"/>`;
      case 'chauve': return back ? '' : `<path d="M44 28 Q60 22 76 28" stroke="#fff8" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      case 'foulard': return back ? `<path d="M26 54 Q22 10 60 12 Q98 10 94 54 Z" fill="${c}"/>` : `<path d="M28 52 Q28 16 60 16 Q92 16 92 52 Q84 30 60 30 Q36 30 28 52Z" fill="${c}" stroke="${d}" stroke-width="2"/><circle cx="92" cy="30" r="7" fill="${d}"/>`;
      case 'couettes': return back ? `<circle cx="22" cy="44" r="13" fill="${c}"/><circle cx="98" cy="44" r="13" fill="${c}"/>` : `<path d="M30 50 Q30 20 60 20 Q90 20 90 50 Q80 30 60 34 Q40 30 30 50Z" fill="${c}"/>`;
    }
    return '';
  }

  function face(expr, skin) {
    const eye = (x) => {
      switch (expr) {
        case 'joie': return `<path d="M${x - 6} 52 Q${x} 44 ${x + 6} 52" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>`;
        case 'surpris': return `<circle cx="${x}" cy="50" r="7" fill="#fff" stroke="#222" stroke-width="2"/><circle cx="${x}" cy="50" r="3" fill="#222"/>`;
        case 'fier': return `<path d="M${x - 6} 50 L${x + 6} 50" stroke="#222" stroke-width="3" stroke-linecap="round"/><path d="M${x - 5} 51 Q${x} 55 ${x + 5} 51" fill="#222"/>`;
        case 'nargue': return x < 60 ? `<path d="M${x - 6} 51 Q${x} 46 ${x + 6} 51" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>` : `<circle cx="${x}" cy="50" r="4" fill="#222"/>`;
        default: return `<circle cx="${x}" cy="50" r="4" fill="#222"/>`;
      }
    };
    const brows = { colere: '<path d="M40 38 L54 44 M80 38 L66 44" stroke="#222" stroke-width="3.5" stroke-linecap="round"/>', triste: '<path d="M42 44 L54 39 M78 44 L66 39" stroke="#222" stroke-width="3" stroke-linecap="round"/>', surpris: '<path d="M40 36 Q47 31 54 36 M66 36 Q73 31 80 36" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>', nargue: '<path d="M66 38 Q73 33 80 38" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>' }[expr] || '';
    const mouth = {
      joie: '<path d="M46 62 Q60 80 74 62 Z" fill="#7a1f2b"/><path d="M50 64 Q60 68 70 64" stroke="#fff" stroke-width="3"/>',
      surpris: '<ellipse cx="60" cy="68" rx="6" ry="8" fill="#7a1f2b"/>',
      colere: '<path d="M46 70 L52 65 L58 70 L64 65 L70 70" stroke="#222" stroke-width="3" fill="none" stroke-linejoin="round"/>',
      triste: '<path d="M48 70 Q60 60 72 70" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>',
      fier: '<path d="M50 65 Q62 70 72 61" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>',
      nargue: '<path d="M48 63 Q60 72 72 63" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M56 66 Q60 78 66 66 Z" fill="#f06595" stroke="#c2255c" stroke-width="1.5"/>',
      neutre: '<path d="M52 66 Q60 69 68 66" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>'
    }[expr] || '';
    const extra = expr === 'triste' ? '<path d="M78 56 Q75 62 78 64 Q81 62 78 56Z" fill="#74c0fc"/>' : expr === 'colere' ? '<path d="M86 24 l4 -6 m2 8 l7 -3 m-5 9 l7 2" stroke="#e03131" stroke-width="3" stroke-linecap="round"/>' : (expr === 'joie' || expr === 'fier') ? `<ellipse cx="42" cy="60" rx="5" ry="3" fill="#ff8787" opacity=".6"/><ellipse cx="78" cy="60" rx="5" ry="3" fill="#ff8787" opacity=".6"/>` : '';
    return brows + eye(47) + eye(73) + mouth + extra;
  }

  function arms(expr, skin, outfit) {
    const d = dark(outfit);
    const arm = (path) => `<path d="${path}" stroke="${outfit}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="${path}" stroke="${d}" stroke-width="12" fill="none" stroke-linecap="round" opacity=".15"/>`;
    const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="${skin}" stroke="#0003"/>`;
    switch (expr) {
      case 'joie': return arm('M36 100 L18 76') + arm('M84 100 L102 76') + hand(16, 72) + hand(104, 72);
      case 'nargue': return arm('M36 102 L26 124') + arm('M84 100 L104 82') + hand(26, 128) + hand(107, 78) + '<path d="M107 70 l-3 -10 m6 10 l2 -11" stroke="' + skin + '" stroke-width="4" stroke-linecap="round"/>';
      case 'colere': return arm('M36 102 L24 116 L38 126') + arm('M84 102 L96 116 L82 126') + hand(40, 126) + hand(80, 126);
      case 'surpris': return arm('M36 100 L26 84') + arm('M84 100 L94 84') + hand(26, 80) + hand(94, 80);
      case 'fier': return arm('M36 102 L28 118 L50 116') + arm('M84 102 L92 118 L70 116') + hand(52, 116) + hand(68, 116);
      default: return arm('M36 102 L28 130') + arm('M84 102 L92 130') + hand(28, 134) + hand(92, 134);
    }
  }

  function accs(p) {
    const a = p.acc, out = [];
    if (a.includes('lunettes')) out.push('<g fill="none" stroke="#222" stroke-width="2.5"><circle cx="47" cy="50" r="9"/><circle cx="73" cy="50" r="9"/><path d="M56 50 L64 50"/></g>');
    if (a.includes('loupe')) out.push('<circle cx="73" cy="50" r="12" fill="#a5d8ff55" stroke="#495057" stroke-width="3"/><path d="M83 40 L90 30" stroke="#495057" stroke-width="3"/>');
    if (a.includes('barbe')) out.push(`<path d="M36 60 Q40 88 60 90 Q80 88 84 60 Q78 74 60 76 Q42 74 36 60Z" fill="${p.hc}"/>`);
    if (a.includes('moustache')) out.push(`<path d="M46 62 Q53 56 60 61 Q67 56 74 62 Q67 64 60 62 Q53 64 46 62Z" fill="${p.hc === '#f1f3f5' ? '#adb5bd' : p.hc}"/>`);
    if (a.includes('cils')) out.push('<path d="M40 46 l-4 -4 M43 44 l-2 -5 M77 44 l2 -5 M80 46 l4 -4" stroke="#222" stroke-width="2" stroke-linecap="round"/>');
    if (a.includes('boucle')) out.push('<circle cx="30" cy="62" r="4" fill="#fcc419" stroke="#e67700"/><circle cx="90" cy="62" r="4" fill="#fcc419" stroke="#e67700"/>');
    if (a.includes('noeud')) out.push('<path d="M60 20 L46 12 L46 28 Z M60 20 L74 12 L74 28 Z" fill="#f06595" stroke="#c2255c" stroke-width="1.5"/><circle cx="60" cy="20" r="4" fill="#c2255c"/>');
    if (a.includes('concombre')) out.push('<circle cx="47" cy="50" r="8" fill="#8ce99a" stroke="#2f9e44" stroke-width="2"/><circle cx="73" cy="50" r="8" fill="#8ce99a" stroke="#2f9e44" stroke-width="2"/>');
    return out.join('');
  }
  function bodyAcc(p) {
    const a = p.acc, out = [];
    if (a.includes('blouse')) out.push('<path d="M50 88 L60 104 L70 88" fill="none" stroke="#ced4da" stroke-width="3"/><rect x="66" y="108" width="12" height="10" rx="2" fill="#e9ecef" stroke="#ced4da"/><path d="M70 106 L70 112" stroke="#1c7ed6" stroke-width="2"/>');
    if (a.includes('ciseaux')) out.push('<g transform="translate(66 104)"><circle cx="0" cy="12" r="4" fill="none" stroke="#495057" stroke-width="2.5"/><circle cx="9" cy="12" r="4" fill="none" stroke="#495057" stroke-width="2.5"/><path d="M2 9 L12 -4 M7 9 L-2 -4" stroke="#868e96" stroke-width="2.5"/></g>');
    if (a.includes('peigne')) out.push('<g transform="translate(44 106)"><rect width="22" height="5" rx="1" fill="#f59f00"/>' + [2, 6, 10, 14, 18].map(x => `<path d="M${x + 1} 5 L${x + 1} 11" stroke="#f59f00" stroke-width="2"/>`).join('') + '</g>');
    if (a.includes('vernis')) out.push('<g transform="translate(68 104)"><rect x="0" y="6" width="12" height="14" rx="3" fill="#e64980"/><rect x="3" y="0" width="6" height="7" fill="#212529"/></g>');
    if (a.includes('dent')) out.push('<path d="M44 106 Q44 100 50 101 Q54 103 58 101 Q64 100 64 106 Q64 114 60 122 Q58 124 57 120 Q55 112 54 112 Q53 112 51 120 Q50 124 48 122 Q44 114 44 106Z" fill="#fff" stroke="#adb5bd" stroke-width="1.5"/>');
    if (a.includes('coeur')) out.push('<path d="M60 124 Q44 112 48 104 Q53 98 60 106 Q67 98 72 104 Q76 112 60 124Z" fill="#ff6b6b"/>');
    if (a.includes('hochet')) out.push('<g transform="translate(68 100)"><circle cx="6" cy="6" r="7" fill="#ffd43b" stroke="#f08c00" stroke-width="2"/><path d="M6 13 L6 24" stroke="#f08c00" stroke-width="3"/></g>');
    if (a.includes('cape')) out.push('<path d="M34 92 L20 150 L100 150 L86 92 Z" fill="#c92a2a" opacity=".85"/>');
    return out.join('');
  }

  function draw(id, expr = 'neutre', size = 80, cls = '') {
    const p = find(id) || LIST.coiffure[0];
    const o = p.outfit, od = dark(o === '#ffffff' ? '#dee2e6' : o);
    const cape = p.acc.includes('cape') ? bodyAcc({ acc: ['cape'] }) : '';
    return `<svg class="perso e-${expr} ${cls}" viewBox="0 0 120 150" width="${size}" height="${size * 1.25}" role="img" aria-label="${p.nom}">
      <g class="pb">${cape}
      <path d="M30 150 L32 104 Q34 88 60 86 Q86 88 88 104 L90 150 Z" fill="${o}" stroke="${od}" stroke-width="2"/>
      ${bodyAcc({ acc: p.acc.filter(x => x !== 'cape') })}
      ${arms(expr, p.skin, o === '#ffffff' ? '#f1f3f5' : o)}
      <g class="ph">${hair(p, true)}<rect x="53" y="76" width="14" height="14" fill="${p.skin}"/>
      <circle cx="60" cy="54" r="30" fill="${p.skin}" stroke="#0002" stroke-width="2"/>
      <ellipse cx="30" cy="56" rx="5" ry="7" fill="${p.skin}"/><ellipse cx="90" cy="56" rx="5" ry="7" fill="${p.skin}"/>
      ${hair(p, false)}${face(expr, p.skin)}${accs(p)}</g></g></svg>`;
  }
  const BULLES = {
    joie: ['Yes ! Ça paie !', 'Trop bien !', 'On est lancés !', 'Ça décolle !'],
    nargue: ['Trop facile !', 'Rattrapez-moi si vous pouvez !', 'Vous suivez, derrière ?', 'Le boss, c\'est moi !', 'Bisous la concurrence !'],
    colere: ['Mais c\'est quoi ce chiffre ?!', 'Grrr… ça ne va pas du tout !', 'Qui a cassé ma caisse ?!', 'Attendez la semaine prochaine !'],
    triste: ['Aïe… ça pique.', 'Pas ma semaine…', 'Il faut que je comprenne…', 'Snif.'],
    surpris: ['Quoi ?! Sérieux ?', 'Je ne m\'y attendais pas !', 'Ouah !', 'Hein ?!'],
    fier: ['Je gère, non ?', 'Tranquille.', 'Tout roule.', 'Pas mal du tout.'],
    neutre: ['On verra bien…', 'Au travail !', 'C\'est parti.']
  };
  const DEFI = ['Hé {x}, je vais te doubler !', '{x}, tu ne perds rien pour attendre !', '{x}, la semaine prochaine c\'est moi !', 'Profite bien {x}, ça ne va pas durer !'];
  const bulle = (expr, seed) => { const a = BULLES[expr] || BULLES.neutre; return a[Math.abs(seed) % a.length]; };
  return { LIST, find, draw, bulle, DEFI };
})();
