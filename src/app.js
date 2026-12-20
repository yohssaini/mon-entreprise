/* ===================== INTERFACE ===================== */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (v, d = 0) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' €';
const pct = v => (Math.round(v * 10) / 10).toLocaleString('fr-FR') + ' %';
const NETMODE = { get() { try { return localStorage.getItem('eco-net') || 'auto'; } catch (e) { return 'auto'; } }, set(v) { try { localStorage.setItem('eco-net', v); } catch (e) { } } };
const NETLIB = { auto: '🔌 Auto', peer: '⚡ Directe', relay: '📡 Relais' };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const ROOT = $('#root');
const DEVMODE = { get() { return store.get('eco-mode') || (matchMedia('(max-width: 700px)').matches || /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'pc'); }, set(m) { store.set('eco-mode', m); this.apply(); }, apply() { const m = this.get(); document.body.classList.toggle('mobile', m === 'mobile'); document.body.classList.toggle('pc', m === 'pc'); } };
DEVMODE.apply();
const COLORS = ['#e8590c', '#1c7ed6', '#d6336c', '#2b8a3e', '#7048e8', '#f59f00', '#0ca678', '#c2255c', '#3b5bdb', '#e67700', '#5c940d', '#ae3ec9'];
const colorOf = s => COLORS[ENG.hash(s) % COLORS.length];
const baseUrl = () => location.href.split('#')[0];
const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function chartSvg(R) {
  const W = 600, H = 190, pad = 34;
  const vals = R.flatMap(r => [r.ca, r.res, r.cash]); const mx = Math.max(100, ...vals), mn = Math.min(0, ...vals);
  const y = v => H - pad - (v - mn) / (mx - mn) * (H - pad - 12); const n = Math.max(R.length, 4); const bw = (W - pad) / n;
  const bars = R.map((r, i) => `<rect x="${pad + i * bw + bw * .15}" y="${y(Math.max(0, r.ca))}" width="${bw * .32}" height="${Math.abs(y(r.ca) - y(0))}" fill="#0d7680" rx="3"/><rect x="${pad + i * bw + bw * .5}" y="${y(Math.max(0, r.res))}" width="${bw * .32}" height="${Math.abs(y(r.res) - y(0))}" fill="${r.res >= 0 ? '#2b8a3e' : '#c92a2a'}" rx="3"/><text x="${pad + i * bw + bw / 2}" y="${H - 14}" text-anchor="middle" font-size="12" fill="#5c6670">S${r.week}</text>`).join('');
  const line = R.map((r, i) => `${pad + i * bw + bw / 2},${y(r.cash)}`).join(' ');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="${pad}" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="#adb5bd"/>${bars}<polyline points="${line}" fill="none" stroke="#990f3d" stroke-width="3"/>${R.map((r, i) => `<circle cx="${pad + i * bw + bw / 2}" cy="${y(r.cash)}" r="4" fill="#990f3d"/>`).join('')}<text x="2" y="14" font-size="11" fill="#5c6670">${Math.round(mx)} €</text></svg>
    <div class="row tiny"><span><b style="color:#0d7680">■</b> Chiffre d'affaires</span><span><b style="color:#2b8a3e">■</b> Résultat</span><span><b style="color:#990f3d">●</b> Trésorerie</span></div>`;
}
function analyseHtml(me) {
  if (!me.analyse || !me.analyse.length) return '';
  return `<div class="card"><h3>Tes chiffres expliqués</h3><p class="small mut" style="margin-top:0">Pour chaque indicateur : ce que tu as obtenu, ce qu'il signifie, ce que cela donnerait à long terme dans une vraie entreprise, et le chiffre à viser dans ta situation.</p>
    ${me.analyse.map(a => `<div class="ana ${a.ok ? 'ok' : 'ko'}"><div class="anah"><b>${a.ok ? '✅' : '⚠'} ${esc(a.lib)}</b><span><span class="tiny mut">Toi :</span> <b>${esc(a.val)}</b></span><span><span class="tiny mut">Idéal :</span> <b>${esc(a.ideal)}</b></span></div>
      <div class="small">${esc(a.expl)}</div><div class="small"><b>À long terme :</b> ${esc(a.cons)}</div><div class="small"><b>👉 Conseil :</b> ${esc(a.reco)}</div></div>`).join('')}</div>`;
}
function recoHtml(me) {
  if (!me.recos || !me.recos.length) return '';
  return `<div class="card"><h3>Recommandations personnalisées</h3>${me.recos.map(r => `<div class="msg ${r.kind === '+' ? '' : 'news'}" style="margin:6px 0">${r.kind === '+' ? '✅' : '👉'} ${r.m}</div>`).join('')}</div>`;
}
function bilanHtml(me, extra) {
  const pack = PACKS[me.pack];
  const rent = me.cum.ca > 0 ? me.cum.res / me.cum.ca * 100 : 0;
  const lost = r => pack.prestations.reduce((a, p) => a + r.lost[p.k], 0);
  return `<div class="bilan"><div class="row" style="justify-content:space-between;align-items:center"><div><h1 style="margin:0">Bilan : ${esc(me.nom)}</h1><p class="mut" style="margin:4px 0 0">${esc(me.student)} · ${esc(pack.nom)} · classement final : <b>${me.rank || '–'}e sur ${me.n}</b></p></div>${me.avatar ? PERSOS.draw(me.avatar, me.mood, 80) : ''}</div>
    <div class="kpis"><div class="kpi"><span>CA cumulé</span><b>${eur(me.cum.ca)}</b></div><div class="kpi"><span>Résultat cumulé</span><b class="${me.cum.res >= 0 ? 'pos' : 'neg'}">${eur(me.cum.res)}</b></div><div class="kpi"><span>Rentabilité</span><b>${pct(rent)}</b></div><div class="kpi"><span>Trésorerie finale</span><b>${eur(me.cash)}</b></div></div>
    <div class="card"><h3>Évolution</h3>${chartSvg(me.results)}</div>
    ${analyseHtml(me)}
    ${recoHtml(me)}
    <div class="card"><h3>Semaine par semaine</h3><table><tr><th>Sem.</th><th class="n">CA</th><th class="n">Charges</th><th class="n">Résultat</th><th class="n">Trésorerie</th><th class="n">Planning</th><th class="n">Non servis</th><th>Mon diagnostic</th>${extra ? '<th>Vrai problème</th>' : ''}</tr>
    ${me.results.map((r, i) => `<tr><td>${r.week}</td><td class="n">${eur(r.ca)}</td><td class="n">${eur(r.charges)}</td><td class="n ${r.res < 0 ? 'neg' : ''}">${eur(r.res)}</td><td class="n">${eur(r.cash)}</td><td class="n">${Math.round(r.load * 100)} %</td><td class="n">${lost(r)}</td><td class="small">${esc(me.diag[i]?.text || '')}</td>${extra ? `<td class="small">${esc(extra[i] || '')}</td>` : ''}</tr>`).join('')}</table></div>
    ${me.hints?.length ? `<div class="card"><h3>QCM et indices</h3>${me.hints.map(h => `<p class="small">S${h.week} : ${String(h.score).replace('.', ',')}/10 · 💡 ${esc(h.text)}</p>`).join('')}</div>` : ''}
    <div class="card"><h3>Questions de bilan (à rédiger)</h3><ol>
      <li>À quel moment ton entreprise a-t-elle connu sa première vraie difficulté ? Quel signe aurais-tu pu voir plus tôt ?</li>
      <li>Tes salariés étaient-ils motivés ? Qu'as-tu fait (ou oublié de faire) pour eux ?</li>
      <li>Ton prix couvrait-il ton coût de revient ? Explique avec un calcul.</li>
      <li>As-tu recruté au bon moment ? Combien de clients as-tu perdus faute de place ?</li>
      <li>As-tu géré ton stock et ta trésorerie correctement (ruptures, factures, découvert, prêt) ?</li>
      <li>Si tu rejouais, quelles sont les trois décisions que tu changerais ?</li></ol>
      <div class="lines">${'<div></div>'.repeat(10)}</div></div></div>`;
}
function printHtml(html) {
  let el = document.getElementById('printarea'); if (!el) { el = document.createElement('div'); el.id = 'printarea'; document.body.appendChild(el); }
  el.innerHTML = html; document.body.classList.add('printing');
  setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove('printing'); el.innerHTML = ''; }, 500); }, 200);
}

/* ---------- Tutoriel animé ---------- */
const Tuto = {
  slides: [
    ['joie', 'cf2', 'Bienvenue dans « Mon entreprise » !', 'Tu deviens chef·fe d\'entreprise : salon, institut, laboratoire, service à domicile ou micro-crèche. Ton but : la meilleure rentabilité de la classe.', '🏪'],
    ['neutre', 'pr1', '1. Le briefing', 'Au départ, lis le dossier de ton entreprise : charges, salaires, produits. Calcule ton coût de revient puis ton prix de vente avec la fiche de calcul. Une fiche de paie cache peut-être une erreur…', '📋'],
    ['fier', 'es4', '2. Chaque semaine, tu décides', 'Prix, équipe (augmentation, prime, recrutement), stock à commander, publicité, études… Écris ton diagnostic, puis clique sur « Valider ma semaine » avant la fin du chrono.', '🗓️'],
    ['surpris', 'ae1', '3. Les résultats tombent', 'Chiffre d\'affaires, charges, résultat, trésorerie, avis clients. Ton personnage réagit : content, fâché, étonné… et le classement s\'affiche au tableau.', '📊'],
    ['colere', 'as2', '4. Attention aux pièges !', 'Tes salariés ne disent pas tout. Certaines décisions mettent 2 semaines à agir. Une commande arrive la semaine suivante. Une facture fournisseur peut être fausse : vérifie !', '⚠️'],
    ['nargue', 'cf1', '5. Des aides… à mériter', 'Deux fois dans la partie, réussis le QCM (6/10 minimum) pour gagner un indice. Si ta trésorerie baisse trop, la banque peut te prêter de l\'argent… avec des intérêts.', '💡'],
    ['joie', 'es1', 'À toi de jouer !', 'Observe, réfléchis, agis… et ne laisse pas les autres te narguer au classement !', '🏆']
  ],
  open() {
    const div = document.createElement('div'); div.className = 'modal tuto';
    div.innerHTML = `<div class="box"><div class="tstage"></div><div class="tprog"><i></i></div><div class="row" style="justify-content:space-between"><button class="ghost" data-t="prev">◀ Précédent</button><button class="ghost" data-t="pause">⏸ Pause</button><button data-t="next">Suivant ▶</button><button class="sec" data-t="close">Fermer</button></div></div>`;
    document.body.appendChild(div);
    let i = 0, paused = false, timer = null;
    const show = () => {
      const [ex, av, t, txt, ic] = this.slides[i];
      div.querySelector('.tstage').innerHTML = `<div class="tslide"><div class="tuav">${PERSOS.draw(av, ex, 150, 'hop')}<div class="bub on big">${esc(txt.split('.')[0])}…</div></div><div><div class="tic">${ic}</div><h2>${esc(t)}</h2><p>${esc(txt)}</p><p class="tiny mut">${i + 1} / ${this.slides.length}</p></div></div>`;
      const bar = div.querySelector('.tprog i'); bar.style.transition = 'none'; bar.style.width = '0%';
      clearTimeout(timer);
      if (!paused) { setTimeout(() => { bar.style.transition = 'width 8s linear'; bar.style.width = '100%'; }, 30); timer = setTimeout(() => { if (i < this.slides.length - 1) { i++; show(); } }, 8000); }
    };
    div.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t;
      if (t === 'close') { clearTimeout(timer); div.remove(); return; }
      if (t === 'prev') i = Math.max(0, i - 1); if (t === 'next') i = Math.min(this.slides.length - 1, i + 1);
      if (t === 'pause') { paused = !paused; b.textContent = paused ? '▶ Lecture' : '⏸ Pause'; }
      show(); };
    show();
  }
};

function route() {
  const h = location.hash.replace('#', '');
  if (h === 'prof') return Prof.start();
  if (h === 'ecran') return Screen.start();
  return Home.start();
}

/* =============== ACCUEIL / CONNEXION ÉLÈVE =============== */
const Home = {
  start() {
    const saved = store.get('eco-student');
    ROOT.innerHTML = `<div class="home">
      <div class="hero">
        ${heroSvg()}
        <h1>Mon entreprise</h1>
        <p>Une simulation de gestion : fixe tes prix, gère ton équipe, recrute au bon moment, et compare tes résultats à ceux de la classe.</p>
        <p><button class="sec" id="tutogo" style="background:#fff">▶ Comment jouer ? (tutoriel animé, 1 min)</button></p>
        <p class="small">Enseignant ? <a href="#prof" style="color:#fff;font-weight:700">Créer ou reprendre une partie</a></p>
      </div>
      <div class="side">
        <h2>Rejoindre la partie</h2>
        <form class="form" id="jf">
          <div><label>Je joue sur</label><div class="modepick"><label><input type="radio" name="devm" value="pc" ${DEVMODE.get() === 'pc' ? 'checked' : ''}>💻 Ordinateur</label><label><input type="radio" name="devm" value="mobile" ${DEVMODE.get() === 'mobile' ? 'checked' : ''}>📱 Téléphone</label></div></div>
          <div><label>Connexion</label><div class="modepick">${['auto', 'peer', 'relay'].map(v => `<label><input type="radio" name="netm" value="${v}" ${NETMODE.get() === v ? 'checked' : ''}>${NETLIB[v]}</label>`).join('')}</div><p class="tiny mut" style="margin:2px 0 0">Laisse « Auto ». Si la connexion bloque, essaie « Relais » (ou « Directe »).</p></div>
          <label>Code de la partie<input id="jcode" class="code-in" maxlength="4" autocomplete="off" required value="${esc(saved?.code || '')}"></label>
          <label>Ton prénom<input id="jname" maxlength="30" required value="${esc(saved?.student || '')}"></label>
          <label>Nom de ton entreprise<input id="jfirm" maxlength="40" required value="${esc(saved?.firm || '')}" placeholder="ex. Studio Lina"></label>
          <div id="jpack" class="packs"></div>
          <button id="jgo">Rejoindre</button>
          <p id="jmsg" class="mut small"></p>
        </form>
      </div></div>`;
    $('#tutogo').onclick = () => Tuto.open();
    document.querySelectorAll('input[name=devm]').forEach(x => x.onchange = () => DEVMODE.set(x.value));
    document.querySelectorAll('input[name=netm]').forEach(x => x.onchange = () => { NETMODE.set(x.value); if (Student.net && Student.net.setMode) Student.net.setMode(x.value); });
    $('#jf').addEventListener('submit', e => { e.preventDefault(); Student.connect($('#jcode').value.trim().toUpperCase(), $('#jname').value.trim(), $('#jfirm').value.trim()); });
    if (saved?.code && saved?.token) $('#jmsg').textContent = 'Tu étais connecté·e à la partie ' + saved.code + '. Clique sur Rejoindre pour revenir dans ton entreprise.';
  }
};
function heroSvg() {
  return `<svg viewBox="0 0 420 200" aria-hidden="true"><rect x="0" y="150" width="420" height="8" rx="4" fill="#ffffff55"/>
  <rect x="30" y="40" width="150" height="110" rx="8" fill="#fff"/><rect x="30" y="40" width="150" height="26" rx="8" fill="#990f3d"/>
  ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${30 + i * 25} 66 q12.5 14 25 0" fill="${i % 2 ? '#fff' : '#ffd8e1'}"/>`).join('')}
  <rect x="48" y="84" width="46" height="66" rx="4" fill="#0a5c64"/><rect x="108" y="84" width="56" height="38" rx="4" fill="#c3fae8"/>
  <text x="105" y="58" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" font-family="sans-serif">MON ENTREPRISE</text>
  <rect x="230" y="96" width="26" height="54" rx="4" fill="#ffd43b"/><rect x="266" y="72" width="26" height="78" rx="4" fill="#ffd43b"/><rect x="302" y="52" width="26" height="98" rx="4" fill="#ffd43b"/><rect x="338" y="30" width="26" height="120" rx="4" fill="#fff"/>
  <path d="M226 92 L276 66 L312 48 L366 20" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M352 16 L370 18 L364 34" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/* =============== ÉLÈVE =============== */
const Student = {
  net: null, me: null, pub: null, tab: 'dossier', dec: null, qcm: null, lastWeekSeen: 0, status: '', sendT: null,
  connect(code, name, firm, pack) {
    if (!/^[A-Z]{4}$/.test(code)) { $('#jmsg').textContent = 'Le code fait 4 lettres.'; return; }
    if (!name || !firm) return;
    const saved = store.get('eco-student');
    const same = saved && saved.code === code && saved.student?.toLowerCase() === name.toLowerCase() && saved.firm?.toLowerCase() === firm.toLowerCase();
    const token = same ? saved.token : null;
    this.code = code; this.name = name; this.firm = firm;
    $('#jmsg').textContent = 'Connexion à la partie…'; $('#jgo').disabled = true;
    if (this.net) this.net.close();
    this.net = NET.join(code, {
      mode: NETMODE.get(),
      onMsg: m => this.onMsg(m),
      onStatus: (s, why) => {
        this.status = s;
        const t = { ok: '', lent: 'Connexion lente… Si rien ne se passe après 20 secondes, le réseau bloque sans doute la connexion : essaie le partage de connexion 4G.', perdu: 'Connexion perdue, reconnexion…', introuvable: 'Partie introuvable : vérifie le code (l\'enseignant doit avoir ouvert la partie).', erreur: 'Problème réseau, nouvel essai…' }[s] || '';
        const el = $('#jmsg') || $('#netst'); if (el) el.textContent = t + (s === 'erreur' && why ? ' (code : ' + why + ')' + (/Brave/.test(navigator.userAgent) || navigator.brave ? ' Avec Brave, désactive les « Shields » (icône du lion) pour ce site, ou utilise Chrome.' : '') : '');
        if ($('#jgo') && s !== 'ok' && s !== 'lent') $('#jgo').disabled = false;
      }
    });
    this.net.onReady = () => this.net.send({ t: 'hello', token: this.token || token, name, firm, pack: pack || this.packChoice || null, avatar: this.avChoice || null });
  },
  onMsg(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'choosePack') { this.choosePack(m.packs); return; }
    if (m.t === 'netmode' && ['auto', 'peer', 'relay'].includes(m.mode)) { if (NETMODE.get() !== m.mode) { NETMODE.set(m.mode); const b = $('#tnet'); if (b) b.textContent = NETLIB[m.mode]; setTimeout(() => this.net && this.net.setMode && this.net.setMode(m.mode), 300); } return; }
    if (m.t === 'kicked') { store.set('eco-student', null); try { this.net.close(); } catch (e) { } this.net = null; $('#root').innerHTML = '<div class="center"><div class="card" style="max-width:480px"><h2>Tu as été retiré·e de la partie</h2><p>L\'enseignant t\'a retiré·e de cette partie. Demande-lui si tu dois la rejoindre à nouveau.</p><button onclick="location.reload()">Retour à l\'accueil</button></div></div>'; return; }
    if (m.t === 'err') { const el = $('#jmsg'); if (el) { el.textContent = m.m; $('#jgo').disabled = false; } return; }
    if (m.t === 'welcome') { this.token = m.token; store.set('eco-student', { code: this.code, token: m.token, student: this.name, firm: this.firm }); return; }
    if (m.t === 'pong') { return; }
    if (m.t === 'who') { this.net.onReady && this.net.onReady(); if (this.pendingVal) setTimeout(() => this.push(true), 800); return; }
    if (m.t === 'state') {
      const first = !this.me;
      const prevWeeks = this.me ? this.me.results.length : -1;
      this.pub = m.pub; this.me = m.me;
      if (first || prevWeeks !== this.me.results.length) { this.dec = this.me.dec ? JSON.parse(JSON.stringify(this.me.dec)) : this.defaultDec(); }
      if (first) this.renderShell();
      if (!first && prevWeeks !== -1 && prevWeeks < this.me.results.length) { this.tab = 'board'; this.showResultsSplash(); }
      const key = JSON.stringify([m.pub.phase, m.pub.qcmOpen, m.pub.paused, m.pub.week, m.me.results.length, m.me.validated, m.pub.nextEvents, m.me.candidates.length, m.me.hints.length, m.me.qcmDone, m.me.staff.length, m.me.paieRes, !!m.me.loan]);
      if (first || key !== this.key) { this.key = key; this.render(); } else this.renderTop();
      this.showMsgs();
      return;
    }
    if (m.t === 'qcm') { this.qcm = { qs: m.qs, answers: m.qs.map(() => -1) }; this.renderQcm(); return; }
    if (m.t === 'qcmResult') { this.qcmResult(m); return; }
  },
  choosePack(packs) {
    const box = $('#jpack'); if (!box) return;
    const f = $('#jf'); const nf = f.cloneNode(true); f.replaceWith(nf);
    const draw = () => {
      const pk = nf.querySelector('input[name=pk]:checked').value;
      const av = this.avChoice && PERSOS.LIST[pk].some(x => x.id === this.avChoice) ? this.avChoice : null;
      nf.querySelector('#javs').innerHTML = PERSOS.LIST[pk].map(x => `<button type="button" class="pk ${av === x.id ? 'on' : ''}" data-jav="${x.id}">${PERSOS.draw(x.id, av === x.id ? 'joie' : 'neutre', 70)}<b class="small">${esc(x.nom)}</b><span class="tiny">${esc(x.ton)}</span></button>`).join('');
      nf.querySelectorAll('[data-jav]').forEach(b => b.onclick = () => { this.avChoice = b.dataset.jav; draw(); });
    };
    nf.querySelector('#jpack').innerHTML = '<label>Ton métier</label>' + packs.map((p, i) => `<label class="packopt"><input type="radio" name="pk" value="${p}" ${i === 0 ? 'checked' : ''}> ${esc(PACKS[p].nom)}</label>`).join('') + '<label style="margin-top:8px">Ton personnage (il apparaîtra en grand sur ta page et au classement)</label><div id="javs" class="pick small-pick"></div>';
    nf.querySelectorAll('input[name=pk]').forEach(r => r.onchange = draw); draw();
    const go = nf.querySelector('#jgo'); go.disabled = false; go.textContent = 'Créer mon entreprise';
    nf.querySelector('#jmsg').textContent = 'Choisis ton métier et ton personnage, puis valide.';
    nf.addEventListener('submit', e => {
      e.preventDefault(); this.packChoice = nf.querySelector('input[name=pk]:checked').value;
      if (!this.avChoice || !PERSOS.LIST[this.packChoice].some(x => x.id === this.avChoice)) { nf.querySelector('#jmsg').textContent = 'Choisis d\'abord ton personnage.'; return; }
      this.net.send({ t: 'hello', token: null, name: this.name, firm: this.firm, pack: this.packChoice, avatar: this.avChoice });
    });
  },
  defaultDec() {
    const me = this.me;
    return { prices: { ...me.prices }, raises: {}, primes: {}, fire: [], hire: null, annonce: false, ot: me.ot || 0, training: null, pub: 0, gamme: me.gamme, horaires: me.horaires, survey: false, interviews: false, study: false, segstudy: false, psy: false, order: {}, contest: false, loan: 0, diag: '' };
  },
  pack() { const b = PACKS[this.me.pack], k = this.me.pk; if (!k) return b; return { ...b, salaire: k.salaire, tresor: k.tresor, fixes: k.fixes ?? b.fixes, prestations: b.prestations.map(p => ({ ...p, ref: k.refs[p.k] ?? p.ref, mat: (k.mats && k.mats[p.k]) ?? p.mat })) }; },
  renderShell() {
    ROOT.innerHTML = `<div class="app">
      <div class="top"><div id="tav" class="tav"></div><div><div class="name" id="tname"></div><div class="tiny" id="tsub" style="opacity:.75"></div></div>
        <div class="kv"><b id="tweek"></b><span>semaine</span></div><div class="kv"><b id="tcash"></b><span>trésorerie</span></div><div class="kv"><b id="trank"></b><span>classement</span></div>
        <div class="sp"></div><span id="netst" class="tiny"></span><button class="ghost" id="tnet" style="color:#fff;border-color:#fff6" title="Changer de mode de connexion">${NETLIB[NETMODE.get()]}</button><button class="ghost" id="tdev" style="color:#fff;border-color:#fff6" title="Changer d'affichage">${DEVMODE.get() === 'mobile' ? '💻' : '📱'}</button><button class="ghost" id="thelp" style="color:#fff;border-color:#fff6">? Aide</button><div class="chrono" id="tchrono">–</div></div><div class="alert30 hide" id="alert30">⏰ Plus que 30 secondes : ta semaine va être validée automatiquement !</div>
      <aside class="side"><nav class="nav" id="nav"></nav><div class="bigav" id="bigav"></div></aside>
      <main class="main" id="main"></main>
      <div class="bar" id="bar"></div></div><div id="pausebox" class="modal hide"><div class="card" style="text-align:center;max-width:460px"><div style="font-size:60px">⏸</div><h2>Partie en pause</h2><p>L'enseignant a mis la partie en pause. Ton entreprise est sauvegardée.</p><p class="small mut">Si la reprise a lieu un autre jour : rouvre ce lien, tape le même code, ton prénom et le nom de ton entreprise.</p></div></div>`;
    $('#thelp').onclick = () => Tuto.open();
    $('#tnet').onclick = () => { const o = ['auto', 'peer', 'relay']; const v = o[(o.indexOf(NETMODE.get()) + 1) % 3]; NETMODE.set(v); $('#tnet').textContent = NETLIB[v]; if (this.net && this.net.setMode) this.net.setMode(v); };
    $('#tdev').onclick = () => { DEVMODE.set(DEVMODE.get() === 'mobile' ? 'pc' : 'mobile'); $('#tdev').textContent = DEVMODE.get() === 'mobile' ? '💻' : '📱'; };
    clearInterval(this.tick); this.tick = setInterval(() => this.updChrono(), 500);
  },
  updChrono() {
    const el = $('#tchrono'); if (!el || !this.pub) return;
    const a0 = $('#alert30'); if (a0 && this.pub.phase !== 'decide') a0.classList.add('hide');
    if (this.pub.phase === 'brief' && this.pub.deadline) { const s = (this.pub.deadline - Date.now()) / 1000; el.textContent = 'Briefing ' + fmtTime(s); el.classList.toggle('low', s < 30); return; }
    const pz = $('#pausebox'); if (pz) pz.classList.toggle('hide', !this.pub.paused);
    if (this.pub.paused) { el.textContent = '⏸ Pause'; el.classList.remove('low'); return; }
    if (this.pub.phase !== 'decide' || !this.pub.deadline) { el.textContent = this.pub.phase === 'lobby' ? 'En attente' : this.pub.phase === 'end' ? 'Terminé' : '–'; el.classList.remove('low'); return; }
    const s = (this.pub.deadline - Date.now()) / 1000; el.textContent = (this.pub.qcmBonus ? 'QCM +2 min · ' : '') + fmtTime(s); el.classList.toggle('low', s < 30);
    const a = $('#alert30'); if (a) a.classList.toggle('hide', !(s <= 30 && s > 0 && this.pub.options.auto && !this.me.validated));
  },
  tabs() {
    const simple = this.pack().simple;
    const t = [['dossier', 'Dossier'], ['board', 'Tableau de bord'], ['prix', 'Prix'], ['equipe', 'Équipe'], ...(simple ? [] : [['com', 'Commercial']]), ['stocks', this.me.stockOn ? 'Achats & stocks' : 'Factures'], ['banque', 'Banque'], ['etudes', 'Études'], ['indice', 'Indices'], ['journal', 'Journal']];
    return t;
  },
  renderTop() {
    const me = this.me, pub = this.pub, pack = this.pack();
    $('#tav').innerHTML = me.avatar ? PERSOS.draw(me.avatar, me.mood, 40) : '';
    this.renderBigAv();
    $('#tname').textContent = me.nom; $('#tsub').textContent = pack.nom + ' · ' + me.student;
    $('#tweek').textContent = pub.phase === 'end' ? 'Fin' : pub.phase === 'lobby' ? '–' : `${pub.week}/${pub.weeks}`;
    $('#tcash').textContent = eur(me.cash); $('#tcash').className = me.cash < 0 ? 'neg' : '';
    $('#trank').textContent = me.rank ? `${me.rank}e / ${me.n}` : '–';
  },
  render() {
    const me = this.me, pub = this.pub, pack = this.pack();
    $('#tav').innerHTML = me.avatar ? PERSOS.draw(me.avatar, me.mood, 40) : '';
    this.renderBigAv();
    $('#tname').textContent = me.nom; $('#tsub').textContent = pack.nom + ' · ' + me.student;
    $('#tweek').textContent = pub.phase === 'end' ? 'Fin' : pub.phase === 'lobby' ? '–' : `${pub.week}/${pub.weeks}`;
    $('#tcash').textContent = eur(me.cash); $('#tcash').className = me.cash < 0 ? 'neg' : '';
    $('#trank').textContent = me.rank ? `${me.rank}e / ${me.n}` : '–';
    const qOpen = pub.phase === 'decide' && this.qcmAvailable();
    $('#nav').innerHTML = this.tabs().map(([k, l]) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${l}${k === 'indice' && qOpen ? '<span class="dot"></span>' : ''}${k === 'equipe' && me.candidates.length ? '<span class="dot"></span>' : ''}${k === 'stocks' && me.docs && !me.docs.closed ? '<span class="dot"></span>' : ''}</button>`).join('');
    $('#nav').onclick = e => { const b = e.target.closest('button'); if (b) { this.tab = b.dataset.tab; this.render(); } };
    const main = $('#main');
    if (pub.phase === 'lobby') { main.innerHTML = `<div class="wait"><h2>Bienvenue, ${esc(me.student)} !</h2><p>Ton entreprise <b>${esc(me.nom)}</b> (${esc(pack.nom)}) est prête. ${me.avatar ? 'Ton personnage est prêt. Tu peux encore en changer :' : 'Choisis ton personnage : il réagira à tes résultats et apparaîtra au classement.'}</p>${this.picker()}<p class="mut">La partie va commencer quand l'enseignant la lancera. Regarde l'écran.</p></div>`; $('#bar').innerHTML = ''; this.bindPicker(); return; }
    if (pub.phase === 'brief' && !this.briefSeen) { this.briefSeen = true; this.tab = 'dossier'; return this.render(); }
    if (pub.phase === 'end') { this.renderEnd(); return; }
    const keep = main.scrollTop;
    main.innerHTML = this['tab_' + this.tab]();
    main.scrollTop = keep;
    this.bind();
    this.renderBar();
  },
  renderBigAv() {
    const me = this.me, el = $('#bigav'); if (!el || !me.avatar) return;
    const key = me.avatar + me.mood + me.results.length; if (el.dataset.k === key) return; el.dataset.k = key;
    const p = PERSOS.find(me.avatar), L = this.last();
    const txt = L ? PERSOS.bulle(me.mood, L.week + (me.rank || 0)) : 'Prêt·e à travailler !';
    el.innerHTML = `<div class="bub on big">${esc(txt)}</div>${PERSOS.draw(me.avatar, me.mood, 120)}<b>${esc(p.nom)}</b><span class="tiny mut">${L ? 'Humeur de la semaine ' + L.week : 'Avant la semaine 1'}</span>`;
  },
  picker() {
    const me = this.me;
    return `<div class="pick">${PERSOS.LIST[me.pack].map(p => `<button class="pk ${me.avatar === p.id ? 'on' : ''}" data-av="${p.id}">${PERSOS.draw(p.id, me.avatar === p.id ? 'joie' : 'neutre', 84)}<b>${esc(p.nom)}</b><span class="tiny">${esc(p.ton)}</span></button>`).join('')}</div>`;
  },
  bindPicker() { document.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { this.me.avatar = b.dataset.av; this.net.send({ t: 'avatar', id: b.dataset.av }); this.render(); }); },
  showMsgs() {
    const seen = store.get('eco-seen') || [];
    const m = (this.me.msgs || []).find(x => !seen.includes(x.id));
    if (!m || $('#tmsg')) return;
    const K = { info: ['📣', 'Message de ton enseignant', '#0d7680'], indice: ['💡', 'Indice de ton enseignant', '#f59f00'], conseil: ['👉', 'Recommandation de ton enseignant', '#1c7ed6'], bravo: ['🎉', 'Félicitations !', '#2b8a3e'], alerte: ['⚠', 'Attention !', '#e03131'] }[m.kind] || ['📣', 'Message de ton enseignant', '#0d7680'];
    const div = document.createElement('div'); div.className = 'modal'; div.id = 'tmsg';
    div.innerHTML = `<div class="card" style="max-width:640px;width:100%;text-align:center;border:4px solid ${K[2]}"><div style="font-size:64px;line-height:1">${K[0]}</div><h2 style="color:${K[2]};margin:8px 0">${K[1]}</h2><p style="font-size:24px;font-weight:700;white-space:pre-wrap;margin:10px 0 18px">${esc(m.text)}</p><button id="tmsgok">J'ai compris</button></div>`;
    document.body.appendChild(div);
    div.querySelector('#tmsgok').onclick = () => { store.set('eco-seen', [...(store.get('eco-seen') || []), m.id].slice(-200)); div.remove(); this.showMsgs(); };
  },
  qcmAvailable() { return !!this.pub.qcmOpen && !this.me.qcmDone.includes(this.pub.week); },
  last() { return this.me.results[this.me.results.length - 1]; },
  kS() { return 1 + ((this.me && this.me.surcharge) || 0) / 100; },
  cst(v) { const sc = (this.me && this.me.surcharge) || 0; return sc ? `${Math.round(v * (1 + sc / 100))} € <b style="color:#c0392b">(+${sc} %)</b>` : `${v} €`; },
  estCost() {
    const d = this.dec, me = this.me; let c = 0;
    for (const v of Object.values(d.primes)) c += v * (1 + ENG.CHARGES);
    let o = 0; if (d.annonce) o += ENG.ANNONCE; if (d.training) o += ENG.FORMATION; o += +d.pub || 0; if (d.survey) o += ENG.ENQUETE; if (d.study) o += ENG.ETUDE; if (d.segstudy) o += ENG.SEGETUDE; if (d.psy) o += ENG.PSY; c += o * this.kS();
    for (const id of d.fire) { const s = me.staff.find(x => x.id === id); if (s) c += s.wage * 70; }
    return c;
  },
  renderBar() {
    const me = this.me, d = this.dec;
    if (this.pub.phase === 'brief') { $('#bar').innerHTML = `<div><b>Briefing</b> : lis le dossier, calcule tes coûts de revient et prépare tes prix. Tu pourras valider ta première semaine quand l'enseignant la lancera.</div>`; return; }
    const validated = me.validated;
    $('#bar').innerHTML = `<div><div class="tiny mut">Dépenses exceptionnelles prévues</div><div class="cost">${eur(this.estCost())}</div></div>
      <textarea id="diag" placeholder="Mon diagnostic : je pense que le problème principal de mon entreprise est… (obligatoire pour valider)" ${validated ? 'disabled' : ''}>${esc(d.diag)}</textarea>
      ${validated ? `<span class="pill">Semaine validée ✓</span><button class="sec" id="unval">Modifier</button>` : `<button id="val">Valider ma semaine</button>`}<div id="valerr" style="color:var(--bad);font-weight:700;font-size:13px;flex-basis:100%"></div>`;
    if (validated) this.pendingVal = false;
    const ta = $('#diag'); ta.oninput = () => { d.diag = ta.value; this.push(); };
    $('#val') && ($('#val').onclick = () => {
      const er = $('#valerr');
      if (me.results.length >= 1 && d.diag.trim().length < 10) { ta.focus(); ta.style.borderColor = 'var(--bad)'; er.textContent = '⚠ Écris d\'abord ton diagnostic (au moins une phrase), puis valide.'; return; }
      this.pendingVal = true; const b = $('#val'); b.disabled = true; b.textContent = 'Envoi…'; er.textContent = '';
      this.push(true);
      clearTimeout(this.valT);
      this.valT = setTimeout(() => {
        if (!this.pendingVal || this.me.validated) return;
        er.textContent = '⚠ L\'enseignant n\'a pas reçu ta validation. Reconnexion… Réessaie dans quelques secondes.';
        b.disabled = false; b.textContent = 'Valider ma semaine';
        this.net.reconnect && this.net.reconnect();
      }, 6000);
    });
    $('#unval') && ($('#unval').onclick = () => this.net.send({ t: 'dec', dec: this.dec, validate: false, unvalidate: true }));
  },
  push(validate) { clearTimeout(this.sendT); const send = () => this.net.send({ t: 'dec', dec: this.dec, validate: !!validate }); if (validate) send(); else this.sendT = setTimeout(send, 400); if (!validate) { const c = $('.bar .cost'); if (c) c.textContent = eur(this.estCost()); } },
  bind() {
    const d = this.dec, main = $('#main');
    main.querySelectorAll('[data-seuil]').forEach(el => el.addEventListener('input', () => {
      const [k, f] = el.dataset.seuil.split('.'); const S = this.seuilsDraft = JSON.parse(JSON.stringify(this.mesSeuils()));
      S[k] = S[k] || {}; const v = Math.floor(+el.value); S[k][f] = el.value === '' || !(v >= 0) ? null : v;
    }));
    const sb = $('#seuchk'); if (sb) sb.onclick = () => { d.seuils = this.mesSeuils(); this.seuilsChk = true; this.push(); this.render(); };
    main.querySelectorAll('[data-k]').forEach(el => {
      const ev = el.type === 'radio' || el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(ev, () => {
        const [k, sub] = el.dataset.k.split('.');
        let v = el.type === 'checkbox' ? el.checked : el.value;
        if (k === 'prices') { d.prices[sub] = parseFloat(String(v).replace(',', '.')) || 0; }
        else if (k === 'order') { const q = Math.max(0, Math.floor(+v || 0)); if (q) d.order[sub] = q; else delete d.order[sub]; const t = $('#ordtot'); if (t) t.innerHTML = this.orderTotal(); }
        else if (k === 'raises' || k === 'primes') { if (+v) d[k][sub] = +v; else delete d[k][sub]; }
        else if (k === 'fire') { d.fire = d.fire.filter(x => x !== sub); if (v) d.fire.push(sub); }
        else if (k === 'training') { d.training = v ? sub : null; main.querySelectorAll('[data-k^="training."]').forEach(o => { if (o !== el) o.checked = false; }); }
        else if (k === 'hire') d.hire = v === 'none' ? null : v;
        else if (['ot', 'pub', 'loan'].includes(k)) d[k] = +v;
        else d[k] = v;
        if (this.me.validated) this.net.send({ t: 'dec', dec: d, validate: false, unvalidate: true });
        this.push();
        if (el.dataset.re) this.render();
      });
    });
    main.querySelectorAll('[data-fi]').forEach(el => el.addEventListener('input', () => { this.fiche[el.dataset.fi] = el.value; }));
    const ck = $('#chk'); if (ck) ck.onclick = () => this.checkFiche();
    const pg = $('#paiego'); if (pg) pg.onclick = () => { const c = document.querySelector('input[name=paie]:checked'); if (!c) { pg.textContent = 'Choisis une ligne'; return; } pg.disabled = true; this.net.send({ t: 'paie', idx: +c.value }); };
    main.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { const v = parseFloat(String(this.fiche[b.dataset.use + '.pv'] || '').replace(',', '.')); if (!(v > 0)) { b.textContent = 'Calcule d\'abord le prix'; return; } d.prices[b.dataset.use] = Math.round(v * 100) / 100; this.push(); b.textContent = 'Prix appliqué ✓'; });
    const qb = $('#qcmgo'); if (qb) qb.onclick = () => { qb.disabled = true; this.net.send({ t: 'qcmStart' }); };
  },
  /* ----- onglets ----- */
  tab_board() {
    const me = this.me, pub = this.pub, pack = this.pack(), L = this.last();
    const news = (pub.nextEvents || []).map(n => `<div class="msg news">📰 ${esc(n)}</div>`).join('');
    if (!L) return `<h2>Semaine 1 : à toi de jouer</h2>${news}
      <div class="card"><p>Tu diriges <b>${esc(me.nom)}</b>, ${esc(pack.nom.toLowerCase())} avec ${me.staff.length} salarié·e·s et ${eur(me.cash)} en banque.</p>
      <p>Chaque semaine, tu prends tes décisions dans les onglets <b>Prix</b>, <b>Équipe</b>${pack.simple ? '' : ', <b>Commercial</b>'} et <b>Études</b>, puis tu valides. Les résultats tombent quand toute la classe a joué.</p>
      <p class="mut">Attention : certaines décisions mettent plusieurs semaines à produire leur effet, et tes salariés ne te disent pas tout…</p></div>`;
    const tot = k => pack.prestations.reduce((s, p) => s + L[k][p.k], 0);
    const prev = me.results[me.results.length - 2];
    const delta = (a, b) => b === undefined ? '' : `<i class="${a >= b ? 'pos' : 'neg'}">${a >= b ? '▲' : '▼'} ${eur(Math.abs(a - b))}</i>`;
    const rent = me.cum.ca > 0 ? me.cum.res / me.cum.ca * 100 : 0;
    const load = Math.min(100, Math.round(L.load * 100));
    const msgs = [...(pub.news || []).map(n => ({ t: 'news', m: n })), ...L.msgs].map(m => `<div class="msg ${m.t === 'alerte' ? 'alerte' : m.t === 'news' ? 'news' : ''}">${esc(m.m)}</div>`).join('') + L.signals.map(s => `<div class="msg sig">👀 ${esc(s)}</div>`).join('');
    return `<h2>Résultats de la semaine ${L.week}</h2>${news}
      <div class="kpis">
        <div class="kpi"><span>Chiffre d'affaires</span><b>${eur(L.ca)}</b> ${delta(L.ca, prev?.ca)}</div>
        <div class="kpi"><span>Résultat de la semaine</span><b class="${L.res >= 0 ? 'pos' : 'neg'}">${eur(L.res)}</b> ${delta(L.res, prev?.res)}</div>
        <div class="kpi"><span>Trésorerie</span><b class="${me.cash >= 0 ? '' : 'neg'}">${eur(me.cash)}</b>${me.loan && me.loan.reste > 0 ? `<span class="tiny mut">L'argent du prêt est déjà compté dedans. Reste à rembourser : ${eur(me.loan.reste)}</span>` : ''}</div>
        <div class="kpi"><span>Rentabilité cumulée</span><b>${pct(rent)}</b></div>
        <div class="kpi"><span>${esc(pack.clients[0].toUpperCase() + pack.clients.slice(1))} servi·e·s</span><b>${tot('served')}</b></div>
        <div class="kpi"><span>Demandes non servies</span><b class="${tot('lost') ? 'neg' : ''}">${tot('lost')}</b></div>
        <div class="kpi"><span>Planning rempli</span><b>${load} %</b></div>
        <div class="kpi"><span>Note en ligne</span><b>${L.note.toLocaleString('fr-FR')} / 5</b></div>
      </div>
      <div class="two"><div class="grid">
        <div class="card"><h3>Évolution</h3>${this.chart()}</div>
        <div class="card"><h3>Compte de résultat de la semaine</h3>${this.cr(L)}</div></div>
        <div class="grid"><div class="card"><h3>Ce qui s'est passé</h3>${msgs || '<p class="mut">Semaine calme.</p>'}</div>
        <div class="card"><h3>Avis de ${esc(pack.clients === 'commandes' ? 'cabinets dentaires' : pack.clients === 'heures demandées' ? 'bénéficiaires' : pack.clients === 'journées-enfant' ? 'parents' : 'clientes')}</h3>${L.avis.map(a => `<div class="avis">${esc(a)}</div>`).join('')}</div></div></div>`;
  },
  cr(L) {
    const pack = this.pack();
    const lines = [['Salaires bruts', L.ch.salaires], ['Charges sociales patronales (30 %)', L.ch.cotis], [this.me.stockOn ? 'Produits consommés (sortis du stock)' : 'Achats (produits, matériaux)', L.ch.achats], ['Frais de port fournisseur', L.ch.port], ['Produits perdus (surstock)', L.ch.pertes], ['Frais de stockage (2 % du stock)', L.ch.stockage], ['Facture fournisseur erronée non contestée', L.ch.perteFact], ['Frais de contestation injustifiée', L.ch.litige], ['Avoir fournisseur (remboursement)', L.ch.avoir], [`Charges fixes (${pack.fixesDetail})`, L.ch.fixes], ['Publicité', L.ch.pub], ['Primes (charges comprises)', L.ch.primes], ['Formation', L.ch.formation], ['Recrutement', L.ch.recrut], ['Indemnités de départ', L.ch.indem], ['Études et enquêtes', L.ch.enquetes], ['Agios et frais d\'incident (découvert)', L.ch.banque], ['Intérêts d\'emprunt', L.ch.interets]].filter(l => l[1]);
    const prest = pack.prestations.map(p => `<tr><td>${esc(p.nom)}</td><td class="n">${L.served[p.k]} × ${eur(this.me.results.length ? (this.me.prices[p.k]) : p.ref, 2)}</td><td class="n">${eur(L.served[p.k] * this.me.prices[p.k])}</td></tr>`).join('');
    return `<div class="scroll"><table><tr><th>Produits</th><th class="n">Détail</th><th class="n">Montant</th></tr>${prest}
      <tr><td><b>Chiffre d'affaires HT</b></td><td></td><td class="n"><b>${eur(L.ca)}</b></td></tr>
      <tr><th>Charges</th><th></th><th></th></tr>${lines.map(l => `<tr><td>${esc(l[0])}</td><td></td><td class="n">${eur(l[1])}</td></tr>`).join('')}
      <tr><td><b>Total des charges</b></td><td></td><td class="n"><b>${eur(L.charges)}</b></td></tr>
      <tr><td><b>Résultat</b></td><td></td><td class="n"><b class="${L.res >= 0 ? 'pos' : 'neg'}">${eur(L.res)}</b></td></tr></table></div>`;
  },
  chart() { return chartSvg(this.me.results); },
  chartOld() {
    const R = this.me.results; const W = 600, H = 190, pad = 34;
    const vals = R.flatMap(r => [r.ca, r.res, r.cash]); const mx = Math.max(100, ...vals), mn = Math.min(0, ...vals);
    const y = v => H - pad - (v - mn) / (mx - mn) * (H - pad - 12); const n = Math.max(R.length, 4); const bw = (W - pad) / n;
    const bars = R.map((r, i) => `<rect x="${pad + i * bw + bw * .15}" y="${y(Math.max(0, r.ca))}" width="${bw * .32}" height="${Math.abs(y(r.ca) - y(0))}" fill="#0d7680" rx="3"/><rect x="${pad + i * bw + bw * .5}" y="${y(Math.max(0, r.res))}" width="${bw * .32}" height="${Math.abs(y(r.res) - y(0))}" fill="${r.res >= 0 ? '#2b8a3e' : '#c92a2a'}" rx="3"/><text x="${pad + i * bw + bw / 2}" y="${H - 14}" text-anchor="middle" font-size="12" fill="#5c6670">S${r.week}</text>`).join('');
    const line = R.map((r, i) => `${pad + i * bw + bw / 2},${y(r.cash)}`).join(' ');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="${pad}" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="#adb5bd"/>${bars}<polyline points="${line}" fill="none" stroke="#990f3d" stroke-width="3"/>${R.map((r, i) => `<circle cx="${pad + i * bw + bw / 2}" cy="${y(r.cash)}" r="4" fill="#990f3d"/>`).join('')}<text x="2" y="14" font-size="11" fill="#5c6670">${Math.round(mx)} €</text></svg>
      <div class="row tiny"><span><b style="color:#0d7680">■</b> Chiffre d'affaires</span><span><b style="color:#2b8a3e">■</b> Résultat</span><span><b style="color:#990f3d">●</b> Trésorerie</span></div>`;
  },
  tab_dossier() {
    const me = this.me, pack = this.pack(), D = me.dossier || DOSSIER[me.pack];
    const sal = Math.round(pack.salaire * (me.mods?.smic || 1) * 100) / 100, ch = Math.round(sal * 1.3 * 100) / 100;
    const fixTot = D.fixes.reduce((a, x) => a + x[1], 0);
    const F = this.fiche = this.fiche || {};
    const cell = (k, f) => `<input class="fi" inputmode="decimal" data-fi="${k}.${f}" value="${esc(F[k + '.' + f] ?? '')}" placeholder="…">`;
    const paie = this.paieCard();
    return `<h2>Dossier : ${esc(pack.nom)}</h2>${paie}<div class="card"><p style="margin-top:0">${esc(D.intro)}</p>
      <p class="small">Ton équipe : ${me.staff.map(x => esc(x.nom)).join(', ')} (${me.staff.length} ${esc(pack.metierSal)}${me.staff.length > 1 ? 's' : ''}, 35 h par semaine chacun·e). Trésorerie de départ : <b>${eur(pack.tresor)}</b>.</p></div>
      <div class="two" style="margin-top:14px"><div class="card"><h3>1. Charges fixes (par semaine)</h3><table>${D.fixes.map(x => `<tr><td>${esc(x[0])}</td><td class="n">${eur(x[1])}</td></tr>`).join('')}<tr><td><b>Total</b></td><td class="n"><b>?</b></td></tr></table>
        <p class="small mut">Activité habituelle : environ <b>${D.clientsSem}</b> ${esc(pack.clients)} par semaine.${me.aide >= 1 ? ' Pour répartir les charges fixes, divise leur total par ce nombre.' : ''}</p></div>
      <div class="card"><h3>2. Main-d'œuvre</h3><table><tr><td>Salaire brut horaire</td><td class="n">${eur(sal, 2)}</td></tr><tr><td>Charges patronales</td><td class="n">30 % du brut</td></tr><tr><td>Coût d'une heure de travail pour l'entreprise</td><td class="n">?</td></tr><tr><td>Coût d'une minute de travail</td><td class="n">?</td></tr></table>
        ${me.aide >= 1 ? `<p class="small mut">Astuce : coût d'une heure ÷ 60 = coût d'une minute. Puis : coût d'une minute × durée de la prestation.</p>` : ''}</div></div>
      <div class="card" style="margin-top:14px"><h3>3. Produits utilisés (gamme standard)</h3>${pack.prestations.map(p => `<p style="margin-bottom:4px"><b>${esc(p.nom)}</b> · durée : ${p.min} min${p.note ? ' (' + esc(p.note) + ')' : ''}</p><table>${D.produits[p.k].map(x => `<tr><td>${esc(x[0])}</td><td class="small mut">${esc(x[1])}</td><td class="small">${esc(x[2])}</td><td class="n">${eur(x[3], 2)}</td></tr>`).join('')}</table>`).join('')}</div>
      ${me.stockOn ? `<div class="card" style="margin-top:14px"><h3>Stock de produits</h3><p class="small">Chaque prestation consomme un <b>kit de produits</b> (le contenu du tableau ci-dessus). Tu démarres avec environ deux semaines de stock. Les commandes passées une semaine sont livrées la semaine suivante, avec un bon de livraison et une facture à vérifier (onglet « Achats & stocks »).</p></div>` : ''}
      <div class="card" style="margin-top:14px;border:2px solid var(--pri)"><h3>4. Fiche de calcul du prix de vente</h3><p class="small">${esc(D.coef)}</p>
        <div class="scroll"><table class="fiche"><tr><th>Prestation</th><th class="n">Produits</th><th class="n">+ Main-d'œuvre</th><th class="n">+ Charges fixes</th><th class="n">= Coût de revient</th><th class="n">× Coefficient</th><th class="n">= Prix HT</th><th></th></tr>
        ${pack.prestations.map(p => `<tr><td><b>${esc(p.nom)}</b></td><td class="n">${cell(p.k, 'mat')}</td><td class="n">${cell(p.k, 'mo')}</td><td class="n">${cell(p.k, 'fx')}</td><td class="n">${cell(p.k, 'cr')}</td><td class="n">${cell(p.k, 'co')}</td><td class="n">${cell(p.k, 'pv')}</td><td><button class="sec small" data-use="${p.k}">Utiliser ce prix</button></td></tr><tr><td colspan="8" class="tiny" id="chk-${p.k}"></td></tr>`).join('')}</table></div>
        <div class="row">${me.aide >= 1 ? '<button id="chk">Vérifier mes calculs</button>' : ''}<span class="small mut">Arrondis à deux chiffres après la virgule.</span></div></div>`;
  },
  paieCard() {
    const me = this.me, P = me.paie;
    if (!P) return me.paieRes ? `<div class="card" style="margin-bottom:14px"><b>Fiche de paie :</b> ${me.paieRes === 'ok' ? '<span class="pos">erreur trouvée, bravo !</span>' : `<span class="neg">ce n'était pas la bonne ligne (l'erreur était sur la ligne ${me.paieErr + 1}).</span>`}</div>` : '';
    if (me.paieRes) return `<div class="card" style="margin-bottom:14px"><b>Fiche de paie de ${esc(P.nom)} :</b> ${me.paieRes === 'ok' ? '<span class="pos">erreur trouvée, bravo ! Le salarié appréciera ta rigueur.</span>' : `<span class="neg">raté : l'erreur était sur la ligne ${me.paieErr + 1}. Le salarié risque de s'en apercevoir…</span>`}</div>`;
    return `<div class="card paie" style="margin-bottom:14px"><h3>Mission : vérifie la fiche de paie de ${esc(P.nom)} avant de la remettre</h3>
      <p class="small">Contrat : 35 h par semaine (151,67 h par mois). Ce mois-ci : 8 heures supplémentaires. Cotisations salariales : 22 % du brut. <b>Une ligne contient une erreur.</b> Trouve-la (une seule réponse).</p>
      <table><tr><th>N°</th><th>Rubrique</th><th>Calcul</th><th class="n">Montant</th><th></th></tr>${P.lines.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.lib)}</td><td class="small mut">${esc(l.det)}</td><td class="n">${eur(l.v, 2)}</td><td><input type="radio" name="paie" value="${i}" style="min-height:auto;width:18px;height:18px"></td></tr>`).join('')}</table>
      <button id="paiego" style="margin-top:8px">Valider ma réponse</button></div>`;
  },
  checkFiche() {
    const me = this.me, pack = this.pack(), D = me.dossier || DOSSIER[me.pack], F = this.fiche;
    const sal = pack.salaire * (me.mods?.smic || 1), cm = sal * 1.3 / 60, fx = D.fixes.reduce((a, x) => a + x[1], 0) / D.clientsSem;
    const num = v => parseFloat(String(v ?? '').replace(',', '.').replace('€', ''));
    const near = (v, t) => isFinite(v) && Math.abs(v - t) <= Math.max(0.06, Math.abs(t) * 0.03);
    for (const p of pack.prestations) {
      const mat = D.produits[p.k].reduce((a, x) => a + x[3], 0), mo = cm * p.min, cr = mat + mo + fx;
      const ok = { mat: near(num(F[p.k + '.mat']), mat), mo: near(num(F[p.k + '.mo']), mo), fx: near(num(F[p.k + '.fx']), fx) };
      const crIn = num(F[p.k + '.cr']); ok.cr = near(crIn, cr);
      const coIn = num(F[p.k + '.co']), pvIn = num(F[p.k + '.pv']);
      ok.pv = isFinite(crIn) && isFinite(coIn) && near(pvIn, crIn * coIn);
      const lab = { mat: 'produits', mo: "main-d'œuvre", fx: 'charges fixes', cr: 'coût de revient', pv: 'prix (coût × coefficient)' };
      const bad = Object.keys(ok).filter(k => !ok[k]);
      document.querySelectorAll(`[data-fi^="${p.k}."]`).forEach(el => { const f = el.dataset.fi.split('.')[1]; el.classList.toggle('ok', !!ok[f]); el.classList.toggle('ko', f in ok && !ok[f]); });
      const full = (me.aide ?? 2) >= 2;
      if (!full) document.querySelectorAll(`[data-fi^="${p.k}."]`).forEach(el => el.classList.remove('ok', 'ko'));
      const el = $('#chk-' + p.k); if (el) el.innerHTML = bad.length ? (full ? `<span class="neg">À revoir : ${bad.map(k => lab[k]).join(', ')}.</span>` : `<span class="neg">${5 - bad.length}/5 calculs justes. Cherche l'erreur !</span>`) : '<span class="pos">Bravo, tes calculs sont justes !</span>';
    }
  },
  tab_prix() {
    const me = this.me, pack = this.pack(), L = this.last(), d = this.dec, cr = me.cr;
    const full = cr && pack.prestations.every(p => cr[p.k]);
    const tip = me.guide ? '<div class="tip">💡 Conseil : compare ton prix à ton coût de revient. Un prix sous le coût fait perdre de l\'argent à chaque client.</div>' : '';
    return `<h2>Tes prix (HT)</h2>${tip}<p class="mut">Les clients comparent tes prix à ceux des autres entreprises de la classe et du quartier.</p>
      ${pack.prestations.map(p => `<div class="price"><div><b>${esc(p.nom)}</b><div class="tiny mut">Durée : ${p.min} min${p.note ? ' · ' + esc(p.note) : ''}<br>Produits / matériaux : ${eur(p.mat * ENG.GAMME[me.gamme].cout, 2)}${!pack.simple ? ' (gamme ' + ENG.GAMME[me.gamme].nom.toLowerCase() + ')' : ''}</div></div>
        <div><input type="number" step="0.5" min="1" data-k="prices.${p.k}" value="${d.prices[p.k]}"> €</div>
        <div class="small">${L ? `Semaine ${L.week} : <b>${L.served[p.k]}</b> servi·e·s, <b class="${L.lost[p.k] ? 'neg' : ''}">${L.lost[p.k]}</b> refusé·e·s faute de place` : ''}
</div></div>`).join('')}
      ${me.aide >= 1 ? `<div class="card" style="margin-top:18px"><h3>Aide au calcul</h3>${me.aide >= 2 ? `<p class="small">Coût d'une minute de travail (salaire moyen + 30 % de charges) : <b>${eur(cr.coutMin, 2)}</b>.</p>` : ''}
      <p class="small mut">À toi de calculer le coût de revient avec le dossier : produits + (durée × coût d'une minute) + une part des charges fixes. Puis applique le coefficient de la branche.</p></div>` : ''}`;
  },
  tab_equipe() {
    const me = this.me, pack = this.pack(), d = this.dec;
    const staff = me.staff.map(s => `<div class="sal"><div class="row"><div class="av" style="background:${colorOf(s.nom)}">${esc(s.nom[0])}</div><div><b>${esc(s.nom)}</b>${s.newbie ? ' <span class="pill">Nouveau·elle</span>' : ''}<div class="tiny mut">${esc(pack.metierSal)} · ${eur(s.wage, 2)} brut / h</div><div class="tiny mut">Dernière augmentation : ${s.wsr === 0 ? 'cette semaine' : s.wsr > s.since ? `il y a plus de ${s.wsr} semaines` : `il y a ${s.wsr} semaine${s.wsr > 1 ? 's' : ''}`}</div></div></div>
      <label>Augmentation<select data-k="raises.${s.id}"><option value="0">Aucune</option>${[3, 5, 10].map(v => `<option value="${v}" ${d.raises[s.id] == v ? 'selected' : ''}>+${v} % (${eur(s.wage * v / 100 * 35 * 1.3)}/sem.)</option>`).join('')}</select></label>
      <label>Prime<select data-k="primes.${s.id}"><option value="0">Aucune</option>${[50, 100, 200].map(v => `<option value="${v}" ${d.primes[s.id] == v ? 'selected' : ''}>${v} €</option>`).join('')}</select></label>
      ${pack.simple ? '' : `<label class="ck"><input type="checkbox" data-k="training.${s.id}" ${d.training === s.id ? 'checked' : ''}> Former (${this.cst(ENG.FORMATION)}, 1 jour d'absence)</label>`}
      <label class="ck"><input type="checkbox" data-k="fire.${s.id}" ${d.fire.includes(s.id) ? 'checked' : ''}> Se séparer de ce salarié (indemnité ${eur(s.wage * 70)})</label></div>`).join('');
    const cands = me.candidates.length ? `<div class="card" style="margin-top:16px"><h3>Candidatures reçues</h3><p class="small mut">Choisis un·e candidat·e : il ou elle commence cette semaine, mais aura besoin d'une semaine d'intégration.</p><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">
      ${me.candidates.map(c => `<label class="cand"><input type="radio" name="hire" data-k="hire" value="${c.id}" ${d.hire === c.id ? 'checked' : ''}><b>${esc(c.nom)}</b><span class="small">${esc(c.diplome)} · ${c.exp ? c.exp + ' an' + (c.exp > 1 ? 's' : '') + ' d\'expérience' : 'Débutant·e'}</span><span class="small">Salaire demandé : <b>${eur(c.wage, 2)}</b> / h</span><span class="tiny mut">Entretien : ${esc(c.comment)}</span></label>`).join('')}
      <label class="cand"><input type="radio" name="hire" data-k="hire" value="none" ${!d.hire ? 'checked' : ''}><b>Ne recruter personne</b></label></div></div>` : '';
    return `<h2>Ton équipe (${me.staff.length})</h2>${me.guide ? '<div class="tip">💡 Conseil : regarde depuis quand tes salariés n\'ont pas été augmentés, et lis les signaux dans « Ce qui s\'est passé ».</div>' : ''}<div class="staff">${staff || '<p>Tu n\'as plus aucun salarié !</p>'}</div>${cands}
      <div class="card" style="margin-top:16px"><h3>Actions RH</h3>
      <div class="opt"><label class="row"><input type="checkbox" data-k="annonce" ${d.annonce ? 'checked' : ''} style="min-height:auto;width:20px;height:20px"> Publier une offre d'emploi (${this.cst(ENG.ANNONCE)}) : les candidatures arrivent la semaine prochaine</label></div>
      <div class="opt"><label class="row"><input type="checkbox" data-k="interviews" ${d.interviews ? 'checked' : ''} style="min-height:auto;width:20px;height:20px"> Faire des entretiens individuels (gratuit, mais 1 h de travail en moins par salarié)</label></div>
      ${pack.simple ? '' : `<div class="opt"><span>Heures supplémentaires pour toute l'équipe (payées +25 %)</span><div class="choices">${[0, 4, 8].map(v => `<label class="choice"><input type="radio" name="ot" data-k="ot" value="${v}" ${d.ot == v ? 'checked' : ''}>${v ? '+' + v + ' h / semaine' : 'Aucune'}</label>`).join('')}</div></div>`}</div>`;
  },
  tab_com() {
    const d = this.dec, me = this.me;
    const ch = (k, opts) => `<div class="choices">${opts.map(([v, l]) => `<label class="choice"><input type="radio" name="${k}" data-k="${k}" value="${v}" ${d[k] == v ? 'checked' : ''}>${l}</label>`).join('')}</div>`;
    return `<h2>Commercial</h2>
      <div class="card opt"><h3>Publicité cette semaine</h3><p class="small mut">Affiches, réseaux sociaux, flyers…</p>${ch('pub', [[0, 'Aucune'], [100, this.cst(100)], [250, this.cst(250)], [500, this.cst(500)]])}</div>
      <div class="card opt"><h3>Gamme de produits</h3><p class="small mut">Économique : produits 30 % moins chers, prestation plus rapide (20 % de temps en moins). Premium : produits 45 % plus chers, prestation plus soignée (10 % de temps en plus). Chaque gamme n'attire pas la même clientèle : le quartier compte des petits budgets, une clientèle classique et une clientèle exigeante. ${me.aide >= 1 ? 'Ton prix doit être cohérent avec ta gamme.' : ''} L'étude de marché (onglet Études) te dit qui vit dans le quartier.</p>${ch('gamme', [['eco', 'Économique'], ['std', 'Standard'], ['prem', 'Premium']])}</div>
      <div class="card opt"><h3>Horaires d'ouverture</h3>${ch('horaires', [['normal', 'Horaires normaux'], ['elargi', 'Horaires élargis (soirée et samedi)']])}</div>`;
  },
  orderTotal() {
    const me = this.me, d = this.dec, pack = this.pack(); let t = 0, n = 0;
    for (const p of pack.prestations) { const q = d.order?.[p.k] || 0; if (q) { n++; t += q * me.kit[p.k] * (q >= 50 ? 0.95 : 1); } }
    return n ? `Total estimé de la commande : <b>${eur(t + me.port, 2)}</b> HT (dont ${eur(me.port)} de port), payé à la livraison.` : 'Aucune commande pour l\'instant.';
  },
  tab_stocks() {
    const me = this.me, d = this.dec, pack = this.pack(), L = this.last();
    const facture = this.factureClient();
    if (!me.stockOn) return `<h2>Factures</h2>${facture}`;
    const D = me.docs;
    const docs = D ? `<div class="card" style="margin-top:16px"><h3>Livraison reçue en semaine ${D.week} : vérifie les documents</h3>
      <div class="docs"><div class="doc"><h4>Bon de commande</h4><table><tr><th>Article</th><th class="n">Qté</th><th class="n">P.U. HT</th></tr>${D.lines.map(l => `<tr><td>Kits ${esc(l.nom.toLowerCase())}</td><td class="n">${l.cmd}</td><td class="n">${eur(l.pu, 2)}</td></tr>`).join('')}</table></div>
      <div class="doc"><h4>Bon de livraison</h4><table><tr><th>Article</th><th class="n">Qté livrée</th></tr>${D.lines.map(l => `<tr><td>Kits ${esc(l.nom.toLowerCase())}</td><td class="n">${l.liv}</td></tr>`).join('')}</table><p class="tiny mut">Signé à réception.</p></div>
      <div class="doc"><h4>Facture fournisseur n° ${esc(D.num)}</h4><table><tr><th>Article</th><th class="n">Qté</th><th class="n">P.U. HT</th><th class="n">Total HT</th></tr>${D.fact.map(l => `<tr><td>Kits ${esc(l.nom.toLowerCase())}</td><td class="n">${l.q}</td><td class="n">${eur(l.pu, 2)}</td><td class="n">${eur(l.q * l.pu, 2)}</td></tr>`).join('')}<tr><td>Frais de port</td><td></td><td></td><td class="n">${eur(me.port, 2)}</td></tr><tr><td><b>Total HT payé</b></td><td></td><td></td><td class="n"><b>${eur(D.totalFact, 2)}</b></td></tr></table></div></div>
      ${D.closed ? '' : `<label class="row" style="margin-top:12px"><input type="checkbox" data-k="contest" ${d.contest ? 'checked' : ''} style="min-height:auto;width:20px;height:20px"> <b>Contester cette facture</b> (si elle ne correspond pas à ce qui a été livré ou commandé). Une contestation injustifiée coûte 30 €. Sans contestation cette semaine, la facture est définitivement acceptée.</label>`}</div>` : '';
    return `<h2>Achats et stocks</h2>${me.guide ? '<div class="tip">💡 Conseil : commande à peu près ce que tu as consommé la semaine dernière. Compare toujours la facture au bon de livraison.</div>' : ''}<p class="mut">Chaque prestation consomme un kit de produits. Une commande passée cette semaine est livrée au début de la semaine suivante. Sans stock, pas de prestation ; trop de stock, des produits se perdent et ta trésorerie est bloquée.</p>
      ${me.seuilsOn ? this.seuilsCard() : ''}
      <div class="card"><div class="scroll"><table><tr><th>Kit de produits</th><th class="n">Stock</th>${me.seuilsOn ? '<th>État</th>' : ''}<th class="n">À commander</th><th class="n">Conso. sem. passée</th><th class="n">Prix kit HT</th></tr>
      ${pack.prestations.map(p => `<tr><td><b>${esc(p.nom)}</b></td><td class="n ${me.guide && me.stock[p.k] < (L ? L.served[p.k] : p.base) ? 'neg' : ''}">${me.stock[p.k]}</td>${me.seuilsOn ? `<td class="small">${this.etatStock(p.k)}</td>` : ''}<td class="n"><input type="number" inputmode="numeric" min="0" step="1" data-k="order.${p.k}" value="${d.order?.[p.k] || ''}" style="width:80px" placeholder="0"></td><td class="n">${L ? L.stock?.[p.k]?.conso ?? L.served[p.k] : '–'}</td><td class="n">${eur(me.kit[p.k], 2)}</td></tr>`).join('')}</table></div>
      <p class="small" id="ordtot">${this.orderTotal()}</p><p class="tiny mut">Remise de 5 % sur une ligne de 50 kits ou plus. Frais de port : ${eur(me.port)} par commande. Attention : le stock actuel doit couvrir cette semaine, ta commande n'arrivera que la semaine prochaine.</p></div>
      ${docs}<h3 style="margin-top:18px">Facture client</h3>${facture}`;
  },
  seuilsVrais() { const pk = this.me.pk || {}, out = {}; for (const p of this.pack().prestations) { const C = (pk.bases && pk.bases[p.k]) || Math.round(p.base); out[p.k] = { C, min: Math.round(C * 0.5), al: Math.round(C * 1.5), max: Math.round(C * 2.5) }; } return out; },
  mesSeuils() { return this.seuilsDraft || this.me.seuils || {}; },
  etatStock(k) {
    const S = this.mesSeuils()[k], st = this.me.stock[k];
    if (!S || S.al == null || S.min == null || S.max == null) return '<span class="mut">calcule tes seuils</span>';
    if (st <= S.min) return '🔴 <b>Sous le minimum</b>';
    if (st <= S.al) return '🟠 <b>Seuil d\'alerte : commande</b>';
    if (st > S.max) return '🔵 <b>Surstock</b>';
    return '🟢 OK';
  },
  seuilsCard() {
    const me = this.me, V = this.seuilsVrais(), M = this.mesSeuils(), chk = this.seuilsChk;
    const inp = (k, f) => `<input type="number" inputmode="numeric" min="0" step="1" data-seuil="${k}.${f}" value="${M[k] && M[k][f] != null ? M[k][f] : ''}" style="width:54px;padding:6px 4px">`;
    const good = (k, f) => M[k] && M[k][f] != null && Math.abs(M[k][f] - V[k][f]) <= 1;
    let fb = '';
    if (chk && me.aide >= 1) { let ok = 0, tot = 0; for (const p of this.pack().prestations) for (const f of ['min', 'al', 'max']) { tot++; if (good(p.k, f)) ok++; } fb = `<p class="small ${ok === tot ? 'pos' : 'neg'}">${ok}/${tot} seuils justes.${me.aide >= 2 && ok < tot ? ' Les cases fausses sont en rouge.' : ''}</p>`; }
    const bad = (k, f) => chk && me.aide >= 2 && !good(k, f);
    return `<div class="card" style="margin-bottom:14px"><h3>Seuils de stock</h3>
      <p class="small">Données : le fournisseur livre <b>1 semaine</b> après la commande. Tu veux garder un stock de sécurité d'<b>une demi-semaine</b> de consommation. Tu commandes <b>chaque semaine</b>.</p>
      <p class="small mut">Stock minimum = stock de sécurité · Stock d'alerte = stock minimum + consommation pendant le délai de livraison · Stock maximum = stock d'alerte + consommation d'une semaine.</p>
      <div class="scroll"><table><tr><th>Kit</th><th class="n">Conso. /sem.</th><th class="n">Min.</th><th class="n">Alerte</th><th class="n">Max.</th></tr>
      ${this.pack().prestations.map(p => `<tr><td>${esc(p.nom)}</td><td class="n">${V[p.k].C}</td>${['min', 'al', 'max'].map(f => `<td class="n" ${bad(p.k, f) ? 'style="background:#fde2e2"' : ''}>${inp(p.k, f)}</td>`).join('')}</tr>`).join('')}</table></div>
      <button class="ghost" id="seuchk" style="margin-top:8px">${me.aide >= 1 ? 'Enregistrer et vérifier' : 'Enregistrer mes seuils'}</button>${fb}
      <p class="tiny mut">Tes seuils servent à afficher l'état de chaque stock ci-dessous. Des seuils faux donnent de mauvais signaux.</p></div>`;
  },
  factureClient() {
    const me = this.me, pack = this.pack(), L = this.last();
    if (!L) return '<p class="mut">Les factures apparaîtront après la première semaine.</p>';
    const tva = me.tva ?? 20;
    const p = pack.prestations.slice().sort((a, b) => L.served[b.k] - L.served[a.k])[0];
    const q = me.pack === 'prothese' ? Math.max(1, Math.round(L.served[p.k] / 5)) : me.pack === 'assp' ? 12 : me.pack === 'aepa' ? 20 : 1;
    const pu = me.prices[p.k], ht = q * pu, mt = ht * tva / 100;
    const client = { coiffure: 'Mme Dupont', esthetique: 'Mme Lambert', prothese: 'Cabinet dentaire du Parc', assp: 'M. Bernard (mois en cours)', aepa: 'Famille Martin (mois en cours)' }[me.pack];
    return `<div class="doc" style="max-width:560px"><div class="row" style="justify-content:space-between"><b>${esc(me.nom)}</b><span class="small">Facture n° ${L.week}-${String(17 + L.week * 3).padStart(3, '0')}</span></div>
      <p class="small">Client : ${esc(client)}</p><table><tr><th>Désignation</th><th class="n">Qté</th><th class="n">P.U. HT</th><th class="n">Total HT</th></tr><tr><td>${esc(p.nom)}</td><td class="n">${q}</td><td class="n">${eur(pu, 2)}</td><td class="n">${eur(ht, 2)}</td></tr>
      <tr><td colspan="3">Total HT</td><td class="n">${eur(ht, 2)}</td></tr><tr><td colspan="3">${'TVA ' + String(tva).replace('.', ',') + ' %'}</td><td class="n">${eur(mt, 2)}</td></tr><tr><td colspan="3"><b>Total TTC</b></td><td class="n"><b>${eur(ht + mt, 2)}</b></td></tr></table>
      <p class="tiny mut">La TVA est collectée pour l'État : elle ne fait pas partie de ton chiffre d'affaires (tes résultats sont toujours HT). Taux de TVA indiqué par ton enseignant.</p></div>`;
  },
  tab_banque() {
    const me = this.me, d = this.dec, pub = this.pub;
    const L = me.loan;
    const offer = !L && pub.week < pub.weeks ? `<div class="card opt"><h3>Demander un prêt</h3><p class="small">Remboursement en ${pub.weeks - pub.week} semaine(s), à partir de la semaine suivante. Intérêts : ${Math.round((pub.taux || 0.02) * 100)} % par semaine sur le capital qui reste à rembourser. Un seul prêt par partie.</p>
      <div class="choices">${[[0, 'Pas de prêt'], [1000, '1 000 €'], [2000, '2 000 €'], [3000, '3 000 €']].map(([v, l]) => `<label class="choice"><input type="radio" name="loan" data-k="loan" value="${v}" ${d.loan == v ? 'checked' : ''}>${l}</label>`).join('')}</div>
      ${d.loan ? `<p class="small">Remboursement : environ <b>${eur(d.loan / Math.max(1, pub.weeks - pub.week))}</b> de capital par semaine, plus les intérêts (environ ${eur(d.loan * (pub.taux || 0.02))} la première semaine).</p>` : ''}</div>` : '';
    return `<h2>Banque</h2><div class="kpis"><div class="kpi"><span>Trésorerie</span><b class="${me.cash < 0 ? 'neg' : ''}">${eur(me.cash)}</b></div>${L ? `<div class="kpi"><span>Prêt restant dû</span><b>${eur(L.reste)}</b></div>` : ''}</div>
      <div class="card"><p class="small" style="margin-top:0">Le prêt est versé sur ta trésorerie la semaine où tu le demandes : ce n'est pas une réserve à part. Chaque semaine, tu rembourses une partie du capital plus les intérêts. Si tes pertes dépassent le prêt, ta trésorerie redevient négative. Si ta trésorerie passe sous zéro, tu es <b>à découvert</b> : la banque prélève des <b>agios</b> (4 % du découvert par semaine) et 15 € de frais d'incident. Un prêt coûte moins cher qu'un découvert, mais il faut le rembourser.</p>
      ${L ? `<p class="small">Ton prêt : ${eur(L.capital)} obtenu en semaine ${L.from}. Reste à rembourser : <b>${eur(L.reste)}</b> (environ ${eur(L.mens)} par semaine + intérêts).</p>` : ''}</div>${offer}`;
  },
  tab_etudes() {
    const me = this.me, d = this.dec, pack = this.pack();
    const infos = me.results.slice().reverse().map(r => {
      const i = r.info || {}; const out = [];
      if (i.survey) out.push(`<div class="msg"><b>Enquête de satisfaction (S${r.week})</b> : note ${i.survey.note.toLocaleString('fr-FR')}/10. Principaux retours : ${i.survey.raisons.map(esc).join(', ')}.${i.survey.mix ? `<br>Tes clients cette semaine : ${i.survey.mix.map(x => `${esc(x.nom)} ${x.part} %`).join(' · ')}.` : ''}</div>`);
      if (i.segments) out.push(`<div class="msg"><b>Étude de marché : la clientèle du quartier (S${r.week})</b>${i.segments.map(x => `<div style="margin-top:6px"><b>${esc(x.nom)} : ${x.part} %</b> des clients. Attend ${esc(x.attente)}. Prix habituel : ${pack.prestations.map(p => `${esc(p.nom)} ≈ ${eur(x.prix[p.k], 2)}`).join(', ')}.</div>`).join('')}${i.segOpen ? `<div style="margin-top:6px" class="small">Fidélité à un type d'offre : <b>${i.segOpen.one} %</b> des clients ne vont que vers l'offre de leur segment, <b>${i.segOpen.two} %</b> acceptent aussi le segment voisin, <b>${i.segOpen.all} %</b> vont partout.</div>` : ''}</div>`);
      if (i.interviews) out.push(`<div class="msg"><b>Entretiens individuels (S${r.week})</b><br>${i.interviews.map(x => `${esc(x.nom)} : <b>${esc(x.humeur)}</b>. Souhaite surtout ${esc(x.souhait)}.`).join('<br>')}</div>`);
      if (i.psy) out.push(`<div class="msg"><b>Étude du prix psychologique (S${r.week})</b>${pack.prestations.map(p => { const x = i.psy[p.k]; return `<div style="margin-top:6px">${esc(p.nom)} : sous <b>${eur(x.bas, 2)}</b>, les clients doutent de la qualité · prix le plus accepté ≈ <b>${eur(x.prix, 2)}</b> · au-dessus de <b>${eur(x.haut, 2)}</b>, la plupart trouvent ça trop cher.</div>`; }).join('')}</div>`);
      if (i.study) out.push(`<div class="msg"><b>Étude des prix du marché (S${r.week})</b><br>${pack.prestations.map(p => `${esc(p.nom)} : prix moyen ${eur(i.study[p.k], 2)}`).join('<br>')}</div>`);
      return out.join('');
    }).join('');
    return `<h2>Études et informations</h2><p class="mut">S'informer coûte, mais décider à l'aveugle coûte souvent plus cher. Les résultats arrivent avec ceux de la semaine.</p>
      <div class="card opt"><label class="row"><input type="checkbox" data-k="survey" ${d.survey ? 'checked' : ''} style="min-height:auto;width:20px;height:20px"> Enquête de satisfaction clients (${this.cst(ENG.ENQUETE)})</label>
      ${pack.simple ? '' : `<label class="row"><input type="checkbox" data-k="study" ${d.study ? 'checked' : ''} style="min-height:auto;width:20px;height:20px"> Étude des prix des concurrents (${this.cst(ENG.ETUDE)})</label>
      <label class="row"><input type="checkbox" data-k="segstudy" ${d.segstudy ? 'checked' : ''} style="min-height:auto;width:20px;height:20px"> Étude de marché : les types de clientèle du quartier et leurs attentes (${this.cst(ENG.SEGETUDE)})</label>`}
      <label class="row"><input type="checkbox" data-k="psy" ${d.psy ? 'checked' : ''} style="min-height:auto;width:20px;height:20px"> Étude du prix psychologique dans le quartier (${this.cst(ENG.PSY)}) : à quel prix les clients achètent le plus volontiers</label>
</div>
      <h3 style="margin-top:18px">Informations obtenues</h3>${infos || '<p class="mut">Aucune pour l\'instant.</p>'}`;
  },
  tab_indice() {
    const me = this.me, pub = this.pub;
    const hints = me.hints.slice().reverse().map(h => `<div class="hint" style="margin-bottom:10px">💡 ${esc(h.text)}<div class="tiny mut" style="font-weight:500">Semaine ${h.week} · indice de niveau ${h.level}/3 · QCM ${String(h.score).replace('.', ',')}/10</div></div>`).join('');
    const past = me.qcmDone.length ? `<p class="small mut">QCM passés : semaine${me.qcmDone.length > 1 ? 's' : ''} ${me.qcmDone.join(', ')}.</p>` : '';
    let box;
    if (this.qcmAvailable()) box = `<div class="card"><h3>QCM disponible !</h3><p>10 questions de cours. Bonne réponse : +1. Mauvaise réponse : −0,5. Sans réponse : 0.<br>À partir de <b>6/10</b>, tu gagnes un indice sur le problème principal de ton entreprise. Plus ta note est haute, plus l'indice est précis.</p><button id="qcmgo">Commencer le QCM</button></div>`;
    else if (!pub.options.qcm) box = '<p class="mut">Pas de QCM prévu pour l\'instant : l\'enseignant peut en ouvrir un à tout moment.</p>';
    else box = `<div class="card"><p>${(pub.qcmWeeks || [4, 7]).length > 1 ? 'Les QCM s\'ouvrent en' : 'Le QCM s\'ouvre en'} ${(pub.qcmWeeks || [4, 7]).map(w => '<b>semaine ' + w + '</b>').join(' et en ')}, ou quand l'enseignant l'ouvre.</p></div>`;
    return `<h2>Indices</h2>${box}${past}<h3 style="margin-top:18px">Tes indices</h3>${hints || '<p class="mut">Aucun indice pour l\'instant.</p>'}`;
  },
  tab_journal() {
    const me = this.me;
    return `<h2>Journal de bord</h2><p class="mut">Tes diagnostics semaine après semaine. Relis-les : avais-tu vu juste ?</p>
      ${me.diag.slice().reverse().map(x => `<div class="msg"><b>Semaine ${x.week}</b> : ${esc(x.text || '(pas de diagnostic)')}</div>`).join('') || '<p class="mut">Vide pour l\'instant.</p>'}
      ${(me.msgs || []).length ? `<h3 style="margin-top:18px">Messages de ton enseignant</h3>${me.msgs.slice().reverse().map(m => `<div class="msg news"><b>Semaine ${m.week}</b> : ${esc(m.text)}</div>`).join('')}` : ''}`;
  },
  renderQcm() {
    const q = this.qcm; const div = document.createElement('div'); div.className = 'modal'; div.id = 'qcmm';
    div.innerHTML = `<div class="box"><h2>QCM : 10 questions</h2><p class="small mut">+1 si juste, −0,5 si faux, 0 si « Je ne sais pas ». Il faut au moins 6/10 pour obtenir un indice.</p>
      ${q.qs.map((x, i) => `<div class="q" id="q${i}"><b>${i + 1}. ${esc(x.q)}</b><div class="opts">${x.opts.map((o, j) => `<label><input type="radio" name="qa${i}" value="${j}"> ${esc(o)}</label>`).join('')}<label><input type="radio" name="qa${i}" value="-1" checked> <i>Je ne sais pas</i></label></div></div>`).join('')}
      <div class="row" style="margin-top:16px"><button id="qsub">Valider mes réponses</button><span class="small mut">Une seule tentative.</span></div></div>`;
    document.body.appendChild(div);
    div.querySelector('#qsub').onclick = () => {
      const ans = q.qs.map((_, i) => +div.querySelector(`input[name=qa${i}]:checked`).value);
      div.querySelector('#qsub').disabled = true; this.net.send({ t: 'qcmSubmit', answers: ans });
    };
  },
  qcmResult(m) {
    const div = $('#qcmm'); if (!div) return;
    m.correction.forEach((ok, i) => { const el = div.querySelector('#q' + i); const a = +div.querySelector(`input[name=qa${i}]:checked`).value; el.classList.add(a === ok ? 'good' : a === -1 ? 'x' : 'bad'); el.querySelectorAll('label')[ok].style.fontWeight = '800'; el.querySelectorAll('input').forEach(x => x.disabled = true); });
    const box = div.querySelector('.box');
    const res = document.createElement('div'); res.style.cssText = 'position:sticky;bottom:-24px;background:#fff;padding:16px 0;border-top:2px solid #e2e6ea';
    res.innerHTML = `<h2>Ta note : ${String(m.score).replace('.', ',')}/10</h2>${m.hint ? `<div class="hint">💡 ${esc(m.hint.text)}</div><p class="small mut">Indice de niveau ${m.hint.level}/3.</p>` : '<p>Pas d\'indice cette fois : il fallait au moins 6/10. Les bonnes réponses sont en gras.</p>'}<button id="qclose">Fermer</button>`;
    box.appendChild(res); res.scrollIntoView({ behavior: 'smooth' });
    res.querySelector('#qclose').onclick = () => { div.remove(); this.tab = 'indice'; this.render(); };
  },
  showResultsSplash() {
    const L = this.last(); if (!L) return;
    const old = $('#splash'); if (old) old.remove();
    const div = document.createElement('div'); div.className = 'modal'; div.id = 'splash';
    const mv = this.me.prevRank && this.me.rank ? this.me.prevRank - this.me.rank : 0;
    const ex = this.me.mood || 'neutre';
    div.innerHTML = `<div class="box" style="text-align:center">${this.me.avatar ? `<div class="splav">${PERSOS.draw(this.me.avatar, ex, 130, 'hop')}<div class="bub on big">${esc(PERSOS.bulle(ex, L.week + this.me.rank))}</div></div>` : ''}<p class="mut">Résultats de la semaine ${L.week}</p><h1 class="${L.res >= 0 ? 'pos' : 'neg'}">${eur(L.res)}</h1><p>de résultat, pour ${eur(L.ca)} de chiffre d'affaires.</p>
      <p style="font-size:22px;font-weight:800">${this.me.rank}e sur ${this.me.n} ${mv > 0 ? '<span class="pos">▲ ' + mv + '</span>' : mv < 0 ? '<span class="neg">▼ ' + (-mv) + '</span>' : ''}</p><button id="spok">Voir le détail</button></div>`;
    document.body.appendChild(div); div.querySelector('#spok').onclick = () => div.remove();
  },
  renderEnd() {
    const me = this.me, pack = this.pack();
    const rent = me.cum.ca > 0 ? me.cum.res / me.cum.ca * 100 : 0;
    $('#bar').innerHTML = '';
    $('#main').innerHTML = `<div class="wait" style="text-align:left;place-items:stretch;max-width:860px;margin:0 auto">
      <h1>Partie terminée</h1><p style="font-size:20px">Classement final : <b>${me.rank}e sur ${me.n}</b></p><p><button id="prt">🖨 Imprimer mon bilan</button></p>
      <div class="kpis"><div class="kpi"><span>CA cumulé</span><b>${eur(me.cum.ca)}</b></div><div class="kpi"><span>Résultat cumulé</span><b class="${me.cum.res >= 0 ? 'pos' : 'neg'}">${eur(me.cum.res)}</b></div><div class="kpi"><span>Rentabilité</span><b>${pct(rent)}</b></div><div class="kpi"><span>Trésorerie finale</span><b>${eur(me.cash)}</b></div></div>
      <div class="card"><h3>Évolution</h3>${this.chart()}</div>
      ${analyseHtml(me)}
      ${recoHtml(me)}
      <div class="card"><h3>Bilan : réponds sur ta copie</h3><ol>
        <li>À quel moment ton entreprise a-t-elle connu sa première vraie difficulté ? Quel signe aurais-tu pu voir plus tôt ?</li>
        <li>Tes salariés étaient-ils motivés ? Qu'as-tu fait (ou oublié de faire) pour eux ?</li>
        <li>Ton prix couvrait-il ton coût de revient ? Explique avec un calcul.</li>
        <li>As-tu recruté au bon moment ? Combien de clients as-tu perdus faute de place ?</li>
        <li>Si tu rejouais, quelles sont les trois décisions que tu changerais ?</li></ol></div>
      <div class="card"><h3>Ton journal de bord</h3>${me.diag.map(x => `<div class="msg"><b>S${x.week}</b> : ${esc(x.text || '(vide)')}</div>`).join('')}</div></div>`;
    $('#prt').onclick = () => printHtml(bilanHtml(me));
  }
};

/* =============== ENSEIGNANT (HÔTE) =============== */
const Prof = {
  g: null, net: null, bc: null, conns: {}, sel: null,
  games() {
    const G = store.get('eco-games') || {}; const h = store.get('eco-host');
    if (h && h.code && !G[h.code]) { G[h.code] = h; store.set('eco-games', G); }
    return G;
  },
  async hashPin(pin) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ecosim:' + pin)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); },
  gate() {
    const has = store.get('eco-pin');
    ROOT.innerHTML = `<div class="prof"><div class="head"><h1>Espace enseignant</h1><span class="sp"></span><a href="#" class="small">← Accueil élève</a></div>
      <div class="card" style="max-width:420px;margin:30px auto;text-align:center"><h2>${has ? 'Code enseignant' : 'Choisis ton code enseignant'}</h2>
      <p class="small mut">${has ? 'Tape ton code à 4 chiffres.' : 'Ce code à 4 chiffres protège ton espace enseignant sur ce PC. Note-le bien.'}</p>
      <form id="pinf" class="form"><input id="pin" type="password" class="code-in" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off" required style="text-align:center;font-size:32px;letter-spacing:10px">
      ${has ? '' : '<input id="pin2" type="password" class="code-in" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off" required placeholder="Confirme" style="text-align:center;font-size:32px;letter-spacing:10px">'}
      <div id="pinmsg" class="neg small"></div><button>${has ? 'Entrer' : 'Enregistrer mon code'}</button></form>
      ${has ? '<p class="tiny" style="margin-top:16px"><a href="#" id="pinreset">Code oublié ?</a></p>' : ''}</div></div>`;
    $('#pin').focus();
    $('#pinf').onsubmit = async e => {
      e.preventDefault(); const v = $('#pin').value.trim();
      if (!/^\d{4}$/.test(v)) { $('#pinmsg').textContent = 'Le code doit contenir 4 chiffres.'; return; }
      if (!has) { if ($('#pin2').value.trim() !== v) { $('#pinmsg').textContent = 'Les deux codes ne sont pas identiques.'; return; } store.set('eco-pin', await this.hashPin(v)); }
      else if (await this.hashPin(v) !== has) { $('#pinmsg').textContent = 'Code incorrect.'; $('#pin').value = ''; return; }
      sessionStorage.setItem('eco-unlock', '1'); this.start();
    };
    $('#pinreset') && ($('#pinreset').onclick = e => { e.preventDefault(); const el = $('#pinreset'); if (el.dataset.sure) { store.del('eco-pin'); store.del('eco-games'); store.del('eco-host'); sessionStorage.removeItem('eco-unlock'); this.gate(); } else { el.dataset.sure = 1; el.textContent = 'Confirmer : cela efface le code ET toutes les parties enregistrées sur ce PC'; el.style.color = 'var(--bad)'; } });
  },
  start() {
    if (!this.bc) { this.bc = new BroadcastChannel('eco-screen'); this.bc.onmessage = e => { if (e.data?.t === 'screenHello' && this.g) this.toScreen(); }; }
    if (this.g) return this.renderGame();
    if (!store.get('eco-pin') || sessionStorage.getItem('eco-unlock') !== '1') return this.gate();
    const G = this.games();
    const list = Object.values(G).sort((a, b) => (b.saved || 0) - (a.saved || 0));
    const saved = null;
    ROOT.innerHTML = `<div class="prof"><div class="head"><h1>Espace enseignant</h1><span class="sp"></span><a href="#" class="small">← Accueil élève</a></div>
      ${list.length ? `<div class="card" style="margin-bottom:16px;border:2px solid var(--pri)"><h2>Mes parties</h2><div class="scroll gltable"><table><tr><th>Code</th><th>Métiers</th><th>Élèves</th><th>Avancement</th><th>Dernière activité</th><th></th></tr>
        ${list.map(x => `<tr><td><b style="font-size:20px;letter-spacing:2px">${esc(x.code)}</b>${x.label ? '<br><span class="small">' + esc(x.label) + '</span>' : ''}</td><td class="small">${x.packs.map(k => esc(PACKS[k]?.court || k)).join(', ')}</td><td class="n">${Object.keys(x.firms).length}</td>
          <td class="small">${x.phase === 'end' ? 'Terminée' : x.phase === 'lobby' ? 'Pas commencée' : x.phase === 'brief' ? 'Briefing' : 'Semaine ' + Math.min(x.week, x.weeks) + '/' + x.weeks}${x.paused ? ' · ⏸ en pause' : ''}</td>
          <td class="small mut">${x.saved ? new Date(x.saved).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '–'}</td>
          <td class="row" style="flex-wrap:nowrap"><button data-open="${esc(x.code)}">${x.phase === 'end' ? 'Voir' : 'Reprendre'}</button><button class="ghost" data-dl="${esc(x.code)}" title="Sauvegarder dans un fichier">💾</button><button class="ghost" data-del="${esc(x.code)}">Supprimer</button></td></tr>`).join('')}</table></div>
        <div class="glcards">${list.map(x => `<div class="glcard"><div><b style="font-size:20px;letter-spacing:2px">${esc(x.code)}</b>${x.label ? ' · <span class="small">' + esc(x.label) + '</span>' : ''}</div>
          <div class="small">${x.packs.map(k => esc(PACKS[k]?.court || k)).join(', ')} · ${Object.keys(x.firms).length} élève(s) · ${x.phase === 'end' ? 'Terminée' : x.phase === 'lobby' ? 'Pas commencée' : x.phase === 'brief' ? 'Briefing' : 'Semaine ' + Math.min(x.week, x.weeks) + '/' + x.weeks}${x.paused ? ' · ⏸ en pause' : ''}</div>
          <div class="tiny mut">${x.saved ? 'Enregistrée le ' + new Date(x.saved).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : ''}</div>
          <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><button data-open="${esc(x.code)}">${x.phase === 'end' ? 'Voir' : 'Reprendre'}</button><button class="ghost" data-dl="${esc(x.code)}">💾 Sauvegarder</button><button class="ghost" data-del="${esc(x.code)}">Supprimer</button></div></div>`).join('')}</div>
        <p class="tiny mut">Les parties sont enregistrées dans ce navigateur, sur ce PC. Une seule partie tourne à la fois : les élèves des autres parties se reconnecteront quand tu la reprendras.</p></div>` : `<div class="card" style="margin-bottom:16px"><h2>Mes parties</h2><p class="small">Aucune partie enregistrée <b>sur cet appareil</b>. Les parties restent dans le navigateur qui les a créées : une partie créée sur ton PC n'apparaît pas sur ton téléphone. Pour la retrouver ici, clique sur 💾 à côté de la partie sur le PC, puis importe le fichier plus bas (« Reprendre une partie sauvegardée »).</p></div>`}
      ${saved ? `<div class="card" style="margin-bottom:16px;border:2px solid var(--pri)"><h3>Partie en cours : ${esc(saved.code)}</h3><p class="small">${Object.keys(saved.firms).length} entreprises · semaine ${Math.min(saved.week, saved.weeks)}/${saved.weeks} · ${saved.phase === 'end' ? 'terminée' : 'en cours'}</p><div class="row"><button id="resume">Reprendre cette partie</button><button class="ghost" id="drop">Supprimer</button></div></div>` : ''}
      <div class="card"><h2>Nouvelle partie</h2><form class="form" id="nf" style="max-width:640px">
        <label>Nom de la partie (facultatif)<input id="nlab" maxlength="40" placeholder="Ex. : 1re MCVA, groupe B"></label>
        <div><label>Métiers proposés aux élèves</label><div class="packs" style="margin-top:6px">${Object.values(PACKS).map(p => `<label class="packopt"><input type="checkbox" name="pk" value="${p.id}" ${!p.simple ? 'checked' : ''}> ${esc(p.nom)} ${p.simple ? '<span class="pill">version simplifiée</span>' : ''}</label>`).join('')}</div></div>
        <div class="row"><label>Durée de la séance<select id="nt"><option value="50" selected>50 min</option><option value="60">1 h</option><option value="90">1 h 30</option><option value="120">2 h</option><option value="0">Autre…</option></select></label>
          <label id="ntoL" class="hide">Durée en minutes<input id="nto" type="number" min="20" max="600" step="5" value="75"></label>
          <label>Temps par semaine de jeu<select id="nd"><option value="240">4 min</option><option value="360">6 min</option><option value="480" selected>8 min</option><option value="600">10 min</option><option value="720">12 min</option></select></label></div>
        <label>Briefing de départ (lecture du dossier)<select id="nb"><option value="0">Pas de briefing</option><option value="180">3 min</option><option value="300" selected>5 min</option><option value="420">7 min</option><option value="600">10 min</option></select></label>
        <div class="msg news" id="nwcalc" style="margin:0"></div>
        <label class="row" style="font-weight:500"><input type="checkbox" id="ns" checked style="min-height:auto;width:20px;height:20px"> Stocks, bons de commande, de livraison et factures</label>
        <label class="row" style="font-weight:500;margin-left:28px"><input type="checkbox" id="nseu" checked style="min-height:auto;width:20px;height:20px"> Seuils de stock à calculer (minimum, alerte, maximum)</label>
        <label class="row" style="font-weight:500"><input type="checkbox" id="nq" checked style="min-height:auto;width:20px;height:20px"> QCM à indices (1 ou 2 fois selon la durée, +2 min ces semaines-là)</label>
        <label>Version du sujet (chiffres du dossier)<select id="nvar"><option value="rnd" selected>Au hasard (A à E)</option><option value="A">Version A</option><option value="B">Version B</option><option value="C">Version C</option><option value="D">Version D</option><option value="E">Version E</option></select></label>
        <label>Niveau de difficulté<select id="ndf"><option value="1">1 · Découverte : une gestion correcte suffit pour gagner de l'argent</option><option value="2" selected>2 · Facile : une gestion correcte reste rentable</option><option value="3">3 · Normal : il faut bien gérer pour être rentable</option><option value="4">4 · Difficile : clients exigeants, peu de marge d'erreur</option><option value="5">5 · Expert : seule une très bonne gestion est rentable</option></select></label>
        <div class="row"><label>Niveau d'aide aux élèves<select id="na"><option value="0">Aucune aide (élèves autonomes)</option><option value="1" selected>Aide légère (conseils, vérification sans correction)</option><option value="2">Aide complète (coût de revient détaillé, correction de la fiche)</option></select></label>
          <label>Taux du prêt bancaire<select id="nr"><option value="0.01">1 % par semaine</option><option value="0.02" selected>2 % par semaine</option><option value="0.03">3 % par semaine</option><option value="0.05">5 % par semaine</option></select></label>
          <label>Force maximale des indices du QCM<select id="ni"><option value="1">Faible : piste vague</option><option value="2">Moyenne : le domaine du problème</option><option value="3" selected>Forte : le mécanisme (jamais la solution)</option></select></label></div>
        <label class="row" style="font-weight:500"><input type="checkbox" id="np" checked style="min-height:auto;width:20px;height:20px"> Fiche de paie avec une erreur à trouver pendant le briefing</label>
        <details id="cust"><summary><b>Personnaliser les chiffres</b> (sinon : version standard)</summary><div id="custbox" class="grid" style="margin-top:10px"></div></details>
        <button>Créer la partie</button>
        <details id="simd" style="margin-top:10px;width:min(1100px, calc(100vw - 90px))"><summary><b>🧪 Simulation sans élèves</b> (essayer une configuration ou faire une démonstration)</summary>
          <div class="card" style="margin-top:10px"><p class="small mut" style="margin-top:0">Le jeu crée des entreprises virtuelles jouées par l’ordinateur. Les réglages de durée, de difficulté et de stocks sont ceux choisis ci-dessus ; les métiers sont ceux du tableau.</p>
          <p class="small" style="margin:0 0 6px"><b>Nombre d'entreprises virtuelles par métier et par niveau de gestion</b> (0 = aucune)</p>
          <div class="scroll"><table class="simgrid"><tr><th>Métier</th>${Object.entries(ENG.BOTS).map(([k, b]) => `<th class="n small">${esc(b.nom)}</th>`).join('')}<th class="n">Total</th></tr>
          ${Object.values(PACKS).map(p => `<tr><td><b>${esc(p.nom)}</b></td>${Object.keys(ENG.BOTS).map(k => `<td class="n"><input type="number" min="0" max="8" step="1" data-sb="${p.id}|${k}" value="${!p.simple && ['excellent', 'bon', 'correct', 'faible'].includes(k) ? 1 : 0}" style="width:58px;min-height:34px;padding:4px 6px;text-align:center"></td>`).join('')}<td class="n"><b data-sbt="${p.id}">0</b></td></tr>`).join('')}</table></div>
          <p class="tiny mut">« Haut de gamme » et « Petits prix » ne changent rien dans les métiers simplifiés (pas de gamme de produits).</p>
          <div class="row" style="margin-top:12px"><button type="button" id="simnow">⚡ Résultat immédiat</button><button type="button" class="sec" id="simdemo">▶ Démonstration semaine par semaine</button><button type="button" class="ghost" id="simcmp">📊 Comparer les 5 niveaux de difficulté</button></div>
          <div id="simout"></div></div></details></form>
        <p class="small" style="margin-top:14px">Reprendre une partie sauvegardée sur un autre PC : <input type="file" id="imp" accept=".json,application/json"></p></div>
      <div class="card" style="margin-top:16px"><h3>Comment ça marche</h3><ol class="small"><li>Créez la partie : un code de 4 lettres s'affiche.</li><li>Ouvrez l'écran de projection (bouton dans le tableau de bord) et projetez-le.</li><li>Les élèves ouvrent le lien du jeu sur leur PC et tapent le code.</li><li>Lancez la partie. Chaque semaine, lancez la simulation quand le chrono est fini ou que tout le monde a validé.</li></ol>
      <p class="small mut">Gardez cet onglet ouvert pendant toute la séance : c'est lui qui fait tourner la partie. Si vous le fermez par erreur, rouvrez la page et cliquez sur « Reprendre » dans « Mes parties ».</p></div></div>`;
    const custBox = () => {
      const packs = [...document.querySelectorAll('input[name=pk]:checked')].map(x => x.value);
      const old = {}; document.querySelectorAll('#custbox input').forEach(i => old[i.id] = i.value);
      $('#custbox').innerHTML = packs.map(id => { const p = PACKS[id]; const v = (k, d) => esc(old[k] ?? d);
        return `<div class="card"><h3>${esc(p.nom)}</h3><div class="row"><label>Trésorerie de départ (€)<input id="c-${id}-tresor" type="number" min="0" step="any" value="${v('c-' + id + '-tresor', p.tresor)}"></label>
        <label>Salaire mensuel brut d'un salarié (€)<input id="c-${id}-mensuel" type="number" min="1000" step="any" value="${v('c-' + id + '-mensuel', Math.round(p.salaire * 151.67))}"></label></div>
        <label>Taux de TVA indiqué aux élèves (%)<input id="c-${id}-tva" type="number" min="0" step="any" value="${v('c-' + id + '-tva', 20)}"></label>
        <div class="row">${p.prestations.map(x => `<label>Prix idéal : ${esc(x.nom)} (€ HT)<input id="c-${id}-ref-${x.k}" type="number" min="1" step="any" value="${v('c-' + id + '-ref-' + x.k, x.ref)}"></label>`).join('')}</div>
        <p class="tiny mut">Le prix idéal est celui du marché. Si les élèves ne changent rien, leurs prix de départ sont 12 à 20 % sous leur coût de revient (tirage au hasard par prestation).</p></div>`; }).join('');
    };
    document.querySelectorAll('input[name=pk]').forEach(i => i.addEventListener('change', custBox)); custBox();
    const upd = () => { $('#ntoL').classList.toggle('hide', $('#nt').value !== '0'); const w = this.calcWeeks(); $('#nwcalc').innerHTML = `→ <b>${w} semaines de jeu</b> de ${+$('#nd').value / 60} min chacune, pour une séance de ${this.totalMin()} min (prévu : 5 min d'installation et de bilan, ${+$('#nb').value / 60} min de briefing, 30 s de résultats par semaine${$('#nq').checked ? (w >= 6 ? ', 2 QCM de 2 min' : ', 1 QCM de 2 min') : ''}). Vous pourrez mettre en pause et reprendre un autre jour.`; };
    ['#nt', '#nto', '#nd', '#nb', '#nq'].forEach(x => { $(x).addEventListener('change', upd); $(x).addEventListener('input', upd); }); upd();
    $('#imp').onchange = e => { const fl = e.target.files[0]; if (!fl) return; fl.text().then(t => { try { const g = JSON.parse(t); if (!g.firms || !g.code) throw 0; this.g = g; this.save(); this.open(); } catch (er) { alert('Fichier de sauvegarde invalide.'); } }); };
    $('#nf').addEventListener('submit', e => {
      e.preventDefault();
      const packs = [...document.querySelectorAll('input[name=pk]:checked')].map(x => x.value);
      if (!packs.length) return;
      const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let code = ''; const used = this.games(); do { code = ''; for (let i = 0; i < 4; i++) code += L[Math.floor(Math.random() * L.length)]; } while (used[code]);
      this.g = ENG.newGame({ code, packs, weeks: this.calcWeeks(), duree: +$('#nd').value, brief: +$('#nb').value, stock: $('#ns').checked, seuils: $('#nseu').checked, aide: +$('#na').value, diff: +$('#ndf').value, variant: $('#nvar').value, indiceMax: +$('#ni').value, taux: +$('#nr').value, session: this.totalMin(), paie: $('#np').checked, custom: $('#cust').open ? Object.fromEntries(packs.map(id => [id, { tresor: +$('#c-' + id + '-tresor').value, tva: +$('#c-' + id + '-tva').value, mensuel: +$('#c-' + id + '-mensuel').value, refs: Object.fromEntries(PACKS[id].prestations.map(x => [x.k, +$('#c-' + id + '-ref-' + x.k).value])) }])) : null, qcm: $('#nq').checked });
      this.g.label = $('#nlab').value.trim().slice(0, 40);
      this.save(); this.open();
    });
    const simCfg = () => {
      const plan = [...document.querySelectorAll('[data-sb]')].map(el => { const [pack, prof] = el.dataset.sb.split('|'); return { pack, prof, n: Math.max(0, Math.min(8, Math.floor(+el.value || 0))) }; }).filter(x => x.n > 0);
      const packs = [...new Set(plan.map(x => x.pack))];
      if (!plan.length) { $('#simout').innerHTML = '<p class="neg small">Mets au moins une entreprise dans le tableau.</p>'; return null; }
      return { packs, plan, opts: { packs, weeks: this.calcWeeks(), duree: +$('#nd').value, brief: 0, stock: $('#ns').checked, seuils: $('#nseu').checked, aide: +$('#na').value, diff: +$('#ndf').value, variant: $('#nvar').value, indiceMax: +$('#ni').value, taux: +$('#nr').value, paie: false, qcm: false, custom: $('#cust').open ? Object.fromEntries(packs.map(id => [id, { tresor: +$('#c-' + id + '-tresor').value, tva: +$('#c-' + id + '-tva').value, mensuel: +$('#c-' + id + '-mensuel').value, refs: Object.fromEntries(PACKS[id].prestations.map(x => [x.k, +$('#c-' + id + '-ref-' + x.k).value])) }])) : null } };
    };
    const mkSim = (c, extra) => {
      const used = this.games(); let code; do { code = 'S' + Math.random().toString(36).slice(2, 5).toUpperCase(); } while (used[code]);
      const g = ENG.newGame({ code, ...c.opts, ...(extra || {}) }); g.sim = true; g.label = '🧪 Simulation'; g.options.auto = false;
      ENG.addBots(g, c.plan);
      for (const f of Object.values(g.firms)) { const l = PERSOS.LIST[f.pack]; f.avatar = l[Math.floor(Math.random() * l.length)].id; }
      g.phase = 'decide'; g.week = 1; g.deadline = null; return g;
    };
    const sbTot = () => Object.values(PACKS).forEach(p => { const t = [...document.querySelectorAll(`[data-sb^="${p.id}|"]`)].reduce((a, e) => a + (+e.value || 0), 0); const el = document.querySelector(`[data-sbt="${p.id}"]`); if (el) el.textContent = t; });
    document.querySelectorAll('[data-sb]').forEach(el => el.oninput = sbTot); sbTot();
    $('#simnow').onclick = () => { const c = simCfg(); if (!c) return; const g = mkSim(c); while (g.phase !== 'end') { ENG.botsPlay(g); ENG.simulateWeek(g); g.week++; if (g.week > g.weeks) g.phase = 'end'; } this.g = g; this.save(); this.open(); };
    $('#simdemo').onclick = () => { const c = simCfg(); if (!c) return; this.g = mkSim(c); this.save(); this.open(); };
    $('#simcmp').onclick = () => {
      const c = simCfg(); if (!c) return; const seed = Math.floor(Math.random() * 1e9); const res = {};
      for (const diff of [1, 2, 3, 4, 5]) { const g = mkSim(c, { diff, seed }); while (g.phase !== 'end') { ENG.botsPlay(g); ENG.simulateWeek(g); g.week++; if (g.week > g.weeks) g.phase = 'end'; }
        for (const f of Object.values(g.firms)) { const k = f.bot; (res[k] = res[k] || {})[diff] = (res[k][diff] || []).concat(ENG.rentab(f)); } }
      const cell = a => { const v = a.reduce((x, y) => x + y, 0) / a.length; return `<td class="n ${v < 0 ? 'neg' : 'pos'}"><b>${pct(v)}</b></td>`; };
      $('#simout').innerHTML = `<div class="scroll" style="margin-top:12px"><table><tr><th>Style de gestion</th>${[1, 2, 3, 4, 5].map(d => `<th class="n">Niveau ${d}<br><span class="tiny">${ENG.DIFF_NOMS[d]}</span></th>`).join('')}</tr>
        ${Object.entries(res).map(([k, r]) => `<tr><td>${esc(ENG.BOTS[k].nom)}</td>${[1, 2, 3, 4, 5].map(d => cell(r[d])).join('')}</tr>`).join('')}</table></div>
        <p class="tiny mut">Rentabilité moyenne en fin de partie (${c.opts.weeks} semaines, mêmes conditions de marché pour les 5 niveaux). Relance pour un autre tirage.</p>`;
    };
    document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { this.g = G[b.dataset.open]; this.save(); this.open(); });
    document.querySelectorAll('[data-dl]').forEach(b => b.onclick = () => { const g0 = this.g; this.g = G[b.dataset.dl]; this.saveFile(); this.g = g0; });
    document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (b.dataset.sure) { const G2 = this.games(); delete G2[b.dataset.del]; store.set('eco-games', G2); if (store.get('eco-host')?.code === b.dataset.del) store.del('eco-host'); this.start(); } else { b.dataset.sure = 1; b.textContent = 'Confirmer ?'; b.style.color = 'var(--bad)'; } });
    $('#resume') && ($('#resume').onclick = () => { this.g = saved; this.open(); });
    $('#drop') && ($('#drop').onclick = () => { if ($('#drop').dataset.sure) { store.del('eco-host'); this.start(); } else { $('#drop').dataset.sure = 1; $('#drop').textContent = 'Confirmer la suppression'; } });
  },
  save() { this.g.saved = Date.now(); store.set('eco-host', this.g); const G = store.get('eco-games') || {}; G[this.g.code] = this.g; store.set('eco-games', G); },
  totalMin() { const v = +$('#nt').value; return v || Math.max(20, +$('#nto').value || 50); },
  calcWeeks() {
    const tot = this.totalMin() * 60 - 300 - +$('#nb').value, per = +$('#nd').value + 30;
    let w = Math.floor((tot - ($('#nq').checked ? 240 : 0)) / per); if (w < 6 && $('#nq').checked) w = Math.floor((tot - 120) / per);
    return Math.max(3, Math.min(12, w));
  },
  open() {
    if (this.g.sim) { this.net = { send() { }, close() { } }; this.netState = 'Simulation (sans élèves)'; clearInterval(this.tick); this.tick = setInterval(() => this.onTick(), 1000); this.renderGame(); return; }
    this.netState = 'Connexion…';
    this.net = NET.host(this.g.code, {
      mode: this.g.options.net || 'auto',
      onMsg: (id, m) => this.onMsg(id, m),
      onOpen: () => { this.netState = NET.LOCAL ? 'Mode test local' : 'En ligne'; this.renderGame(); },
      onError: e => { this.netState = e; this.renderGame(); }
    });
    clearInterval(this.tick); this.tick = setInterval(() => this.onTick(), 1000);
    this.renderGame();
  },
  onTick() {
    const g = this.g; const el = $('#pchrono');
    if (g.phase === 'decide' && g.deadline) {
      const s = (g.deadline - Date.now()) / 1000; if (el) el.textContent = fmtTime(s);
      if (s <= 0 && $('#auto')?.checked && !this.autoDone && !g.paused) { this.autoDone = true; this.runWeek(); }
    }
    if (g.phase === 'brief' && g.deadline && el) el.textContent = fmtTime((g.deadline - Date.now()) / 1000);
    if (g.paused && el) el.textContent = '⏸ Pause';
  },
  setNet(m) {
    const g = this.g; if (!g || g.sim || (g.options.net || 'auto') === m) return;
    for (const cid of Object.keys(this.conns || {})) this.net.send(cid, { t: 'netmode', mode: m });
    g.options.net = m; this.save();
    setTimeout(() => { try { this.net.close(); } catch (e) { } this.open(); }, 1200);
  },
  kick(token) {
    const g = this.g, f = g.firms[token]; if (!f) return;
    for (const [cid, t] of Object.entries(this.conns)) if (t === token) { this.net.send(cid, { t: 'kicked' }); delete this.conns[cid]; }
    g.kicked = (g.kicked || []).concat(token);
    delete g.firms[token]; g.order = g.order.filter(t => t !== token);
    if (this.sel === token) this.sel = null;
    this.save(); this.renderGame(); this.toScreen();
  },
  onMsg(id, m) {
    const g = this.g; if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      if (m.token && (g.kicked || []).includes(m.token)) return this.net.send(id, { t: 'kicked' });
      let f = m.token && g.firms[m.token];
      if (!f && m.name && m.firm) f = Object.values(g.firms).find(x => x.student.toLowerCase() === String(m.name).trim().toLowerCase() && x.nom.toLowerCase() === String(m.firm).trim().toLowerCase());
      if (!f) {
        if (!m.name || !m.firm) return this.net.send(id, { t: 'err', m: 'Prénom et nom d\'entreprise obligatoires.' });
        if (g.phase === 'end') return this.net.send(id, { t: 'err', m: 'La partie est terminée.' });
        if (!m.pack || !g.packs.includes(m.pack) || !m.avatar || !PERSOS.LIST[m.pack].some(p => p.id === m.avatar)) return this.net.send(id, { t: 'choosePack', packs: g.packs });
        if (Object.values(g.firms).some(x => x.nom.toLowerCase() === String(m.firm).trim().toLowerCase())) return this.net.send(id, { t: 'err', m: 'Ce nom d\'entreprise est déjà pris. Choisis-en un autre.' });
        const token = 't' + Math.random().toString(36).slice(2, 12);
        f = ENG.addFirm(g, token, String(m.name).trim(), String(m.firm).trim(), m.pack); f.avatar = m.avatar;
        if (g.phase === 'decide' && g.week > 1) { /* arrivée en cours : rattrape la trésorerie de départ, pas d'historique */ }
      }
      for (const [cid, t] of Object.entries(this.conns)) if (t === f.token && cid !== id) delete this.conns[cid];
      this.conns[id] = f.token;
      this.net.send(id, { t: 'welcome', token: f.token });
      this.sendState(f.token); this.save(); this.renderGame(); this.toScreen();
      return;
    }
    const token = this.conns[id]; const f = token && g.firms[token];
    if (m.t === 'ping') { this.net.send(id, f ? { t: 'pong' } : { t: 'who' }); return; }
    if (!f) { this.net.send(id, { t: 'who' }); return; }
    if (m.t === 'avatar' && ['lobby', 'brief', 'decide'].includes(g.phase) && PERSOS.LIST[f.pack].some(p => p.id === m.id)) { f.avatar = m.id; this.save(); this.sendState(token); this.toScreen(); this.renderGame(); return; }
    if (m.t === 'dec' && g.phase === 'brief') { f.dec = m.dec; this.save(); return; }
    if (m.t === 'paie' && g.phase === 'brief' && g.options.paie && !f.paieRes && Number.isInteger(m.idx)) { f.paieRes = m.idx === f.paie.err ? 'ok' : 'ko'; this.save(); this.sendState(token); this.renderGame(); return; }
    if (m.t === 'dec' && g.phase === 'decide') {
      f.dec = m.dec;
      if (m.validate) f.validated = true;
      if (m.unvalidate) f.validated = false;
      if (m.validate || m.unvalidate) this.checkAllValidated();
      this.save();
      if (m.validate || m.unvalidate) { this.sendState(token); this.renderGame(); this.toScreen(); this.broadcastPub(); }
      else if (this.sel === token) this.renderGame();
    }
    if (m.t === 'qcmStart' && ENG.qcmOpen(g) && !f.qcm.some(q => q.week === g.week)) {
      f._qcm = f._qcm && f._qcm.week === g.week ? f._qcm : { week: g.week, qs: ENG.makeQcm(g, f, g.week) };
      this.save();
      this.net.send(id, { t: 'qcm', qs: f._qcm.qs.map(q => ({ q: q.q, opts: q.opts })) });
    }
    if (m.t === 'qcmSubmit' && f._qcm && f._qcm.week === g.week && !f.qcm.some(q => q.week === g.week)) {
      const ans = (m.answers || []).map(a => Number.isInteger(a) ? a : -1);
      const score = ENG.gradeQcm(f._qcm.qs, ans);
      const hint = ENG.hintFor(g, f, score);
      f.qcm.push({ week: g.week, score, level: hint?.level || 0 });
      if (hint) f.hints.push({ week: g.week, text: hint.text, level: hint.level, score, cause: hint.cause });
      this.net.send(id, { t: 'qcmResult', score, hint, correction: f._qcm.qs.map(q => q.ok) });
      delete f._qcm; this.save(); this.sendState(token); this.renderGame();
    }
  },
  sendState(token) {
    const pub = ENG.publicView(this.g);
    for (const [cid, t] of Object.entries(this.conns)) if (t === token) this.net.send(cid, { t: 'state', pub, me: ENG.studentView(this.g, this.g.firms[t]) });
  },
  broadcastPub() { for (const t of new Set(Object.values(this.conns))) this.sendState(t); },
  toScreen(reveal) { try { this.bc.postMessage({ t: 'pub', pub: ENG.publicView(this.g), url: baseUrl(), reveal: !!reveal }); } catch (e) { } },
  startGame() {
    const g = this.g; g.week = 1; this.autoDone = false;
    for (const f of Object.values(g.firms)) if (!f.avatar) { const l = PERSOS.LIST[f.pack]; f.avatar = l[Math.floor(Math.random() * l.length)].id; }
    if (g.options.brief > 0) { g.phase = 'brief'; g.deadline = Date.now() + g.options.brief * 1000; }
    else { g.phase = 'decide'; g.deadline = Date.now() + g.options.duree * 1000; }
    this.save(); this.broadcastPub(); this.toScreen(); this.renderGame();
  },
  applyPlan() {
    const g = this.g, P = g.plan && g.plan[g.week]; if (!P || g.week > g.weeks) return;
    if (P.ev === 'rnd') { const here = g.events.filter(e => e.week === g.week).map(e => e.id); const pool = Object.keys(EVENEMENTS).filter(k => !here.includes(k)); if (pool.length) g.events.push({ week: g.week, id: pool[Math.floor(Math.random() * pool.length)], manual: true, rnd: true }); }
    if (P.msg) { g.msgs = g.msgs || []; g.msgs.push({ id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), to: 'all', text: P.msg, kind: P.kind || 'info', week: g.week, at: Date.now() }); }
    delete g.plan[g.week];
  },
  planPanel() {
    const g = this.g; const from = g.phase === 'brief' || g.phase === 'lobby' ? 1 : g.week + 1;
    const rows = [];
    for (let w = from; w <= g.weeks; w++) {
      const P = (g.plan || {})[w] || {}; const evs = g.events.filter(e => e.week === w);
      const man = evs.find(e => e.manual);
      const cur = P.ev === 'rnd' ? 'rnd' : P.ev === 'none' ? '' : man ? man.id : 'auto';
      const autoEv = (g.autoEvents || g.events.filter(e => !e.manual)).filter(e => e.week === w).map(e => EVENEMENTS[e.id].nom);
      const qa = (g.qcmOn && g.qcmOn[w]) ? 'oui' : (g.qcmOff && g.qcmOff[w]) ? 'non' : 'auto';
      const qPlanned = !!g.options.qcm && ENG.qcmWeeks(g).includes(w);
      rows.push(`<tr><td><b>Semaine ${w}</b></td>
        <td><select data-pev="${w}"><option value="auto" ${cur === 'auto' ? 'selected' : ''}>⚙ Automatique (le jeu décide)</option><option value="" ${cur === '' ? 'selected' : ''}>Aucun évènement</option><option value="rnd" ${cur === 'rnd' ? 'selected' : ''}>🎲 Au hasard (tiré au début de la semaine)</option>${Object.entries(EVENEMENTS).map(([k, e]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${esc(e.nom)}</option>`).join('')}</select>${cur === 'auto' ? `<div class="tiny mut">${autoEv.length ? 'Prévu par le jeu : ' + autoEv.map(esc).join(', ') : 'Le jeu ne prévoit rien cette semaine'}</div>` : ''}</td>
        <td><select data-pq="${w}"><option value="auto" ${qa === 'auto' ? 'selected' : ''}>⚙ Automatique (${qPlanned ? 'oui' : 'non'})</option><option value="oui" ${qa === 'oui' ? 'selected' : ''}>Oui</option><option value="non" ${qa === 'non' ? 'selected' : ''}>Non</option></select></td>
        <td><input data-pm="${w}" maxlength="300" value="${esc(P.msg || '')}" placeholder="Message affiché au début de la semaine (facultatif)" style="width:100%"></td></tr>`);
    }
    return `<div class="card" style="margin-bottom:16px;border:2px solid var(--pri)"><h3 style="margin-top:0">📅 Préparer les semaines suivantes</h3>
      ${rows.length ? `<div class="scroll"><table><tr><th>Semaine</th><th>Évènement</th><th>QCM (+2 min si oui)</th><th>Message à toute la classe</th></tr>${rows.join('')}</table></div>` : '<p class="mut">Plus de semaine à préparer.</p>'}
      <p class="tiny mut" style="margin-bottom:0">Par défaut tout est en « Automatique » : le jeu décide comme prévu. Les changements sont enregistrés tout de suite. Les élèves ne voient l'évènement qu'au début de la semaine concernée. Pour la semaine en cours, utilise les boutons du haut.</p></div>`;
  },
  startWeek1() { const g = this.g; if (g.phase !== 'brief' || g.paused) return; g.phase = 'decide'; this.applyPlan(); g.deadline = Date.now() + g.options.duree * 1000 + (ENG.qcmOpen(g) ? 120000 : 0); this.autoDone = false; this.save(); this.broadcastPub(); this.toScreen(); this.renderGame(); },
  checkAllValidated() {
    const g = this.g; if (g.phase !== 'decide' || g.paused) return;
    const firms = g.order.map(t => g.firms[t]); const all = firms.length && firms.every(f => f.validated);
    if (all && !g.fullDeadline && g.options.auto !== false) { g.fullDeadline = g.deadline; g.deadline = Math.min(g.deadline || Infinity, Date.now() + 10000); }
    else if (!all && g.fullDeadline) { g.deadline = g.fullDeadline; g.fullDeadline = null; }
  },
  pause() {
    const g = this.g; if (!['brief', 'decide'].includes(g.phase)) return;
    if (!g.paused) { g.paused = { left: Math.max(0, (g.fullDeadline || g.deadline || Date.now()) - Date.now()) }; g.deadline = null; g.fullDeadline = null; }
    else { g.deadline = Date.now() + Math.max(60000, g.paused.left); g.paused = null; this.autoDone = false; this.checkAllValidated(); }
    this.save(); this.broadcastPub(); this.toScreen(); this.renderGame();
  },
  saveFile() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(this.g)], { type: 'application/json' })); a.download = 'partie-' + this.g.code + '-semaine' + this.g.week + '.json'; a.click(); },
  randomEvent() {
    const g = this.g; g.events = g.events.filter(e => !(e.week === g.week && e.rnd)); const here = g.events.filter(e => e.week === g.week).map(e => e.id);
    const pool = Object.keys(EVENEMENTS).filter(k => !here.includes(k) && !(k === 'fournisseur' && g.events.some(e => e.id === 'fournisseur' && e.week > g.week - 3)));
    if (pool.length) this.addEvent(pool[Math.floor(Math.random() * pool.length)], true); else this.renderGame();
  },
  runWeek() {
    const g = this.g; if (g.phase !== 'decide') return;
    if (g.paused) return;
    ENG.botsPlay(g);
    ENG.simulateWeek(g); g.fullDeadline = null;
    g.week++;
    this.applyPlan();
    if (g.week > g.weeks) { g.phase = 'end'; g.deadline = null; }
    else { g.deadline = Date.now() + g.options.duree * 1000 + 20000 + (ENG.qcmOpen(g) ? 120000 : 0); }
    if (g.sim) g.deadline = null;
    this.autoDone = false;
    this.save(); this.broadcastPub(); this.toScreen(true); this.renderGame();
  },
  showBoard() {
    const ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = '<button class="ghost closeov">Fermer ✕</button><div class="ovin"></div>';
    document.body.appendChild(ov);
    const pub = ENG.publicView(this.g);
    const save = { root: Screen.root, pub: Screen.pub, revealing: Screen.revealing };
    Screen.root = ov.querySelector('.ovin'); Screen.url = baseUrl(); Screen.pub = pub;
    const has = pub.board.some(f => f.rank);
    if (!has) Screen.render(); else if (pub.phase === 'end') Screen.podium(); else Screen.reveal(pub, pub);
    ov.querySelector('.closeov').onclick = () => { ov.remove(); Object.assign(Screen, save); };
  },
  addEvent(id, rnd) { const g = this.g; if (!EVENEMENTS[id] || g.events.some(e => e.week === g.week && e.id === id)) return; g.events.push({ week: g.week, id, manual: true, rnd: !!rnd }); this.save(); this.broadcastPub(); this.toScreen(); this.renderGame(); },
  renderGame() {
    const g = this.g; if (!g || location.hash !== '#prof') return;
    const draft = { txt: $('#msgtxt')?.value, to: $('#msgto')?.value, kind: $('#msgkind')?.value, focus: document.activeElement?.id === 'msgtxt', pm: [...document.querySelectorAll('[data-pm]')].map(e => [e.dataset.pm, e.value, document.activeElement === e]) };
    const firms = g.order.map(t => g.firms[t]);
    const nVal = firms.filter(f => f.validated).length;
    const auto = g.options.auto !== false;
    const curEv = ENG.activeEvents(g, g.week).map(e => e.nom);
    const rows = firms.slice().sort((a, b) => (a.rank || 99) - (b.rank || 99)).map(f => {
      const L = f.results[f.results.length - 1]; const mot = f.staff.length ? f.staff.reduce((s, x) => s + x.mot, 0) / f.staff.length : 0;
      const dg = ENG.diagnose(g, f)[0]; const lastDiag = f.diag[f.diag.length - 1];
      const online = Object.values(this.conns).includes(f.token);
      return `<tr data-t="${f.token}" class="${this.sel === f.token ? 'sel' : ''}" style="cursor:pointer"><td>${f.rank || '–'}</td><td><span class="row" style="gap:8px;flex-wrap:nowrap">${f.avatar ? PERSOS.draw(f.avatar, ENG.mood(f), 30) : ''}<b>${esc(f.nom)}</b></span><span class="tiny mut">${esc(f.student)} ${online ? '🟢' : '⚪'}</span></td><td><span class="tag" style="background:${PACKS[f.pack].couleur}">${esc(PACKS[f.pack].court)}${PACKS[f.pack].simple ? '' : ' · ' + esc(ENG.GAMME[f.gamme].nom)}</span></td>
        <td>${g.phase === 'decide' ? (f.validated ? '✅' : '…') : ''}</td><td class="n">${L ? eur(L.ca) : '–'}</td><td class="n ${L && L.res < 0 ? 'neg' : ''}">${L ? eur(L.res) : '–'}</td><td class="n ${f.cash < 0 ? 'neg' : ''}">${eur(f.cash)}</td><td class="n">${pct(ENG.rentab(f))}</td>
        <td class="n">${f.staff.length}</td><td class="n ${mot < 45 ? 'neg' : ''}">${Math.round(mot)}</td><td class="n">${Math.round(f.rep)}</td><td class="n">${L ? Math.round(L.load * 100) + ' %' : '–'}</td>
        <td class="small"><span class="flag ${dg.id === 'ok' ? 'pos' : 'neg'}">${esc(DIAG_LIB[dg.id])}</span>${lastDiag ? `<br><span class="mut">Élève : « ${esc(lastDiag.text || '—')} »</span>` : ''}</td></tr>`;
    }).join('');
    const sf = this.sel && g.firms[this.sel];
    ROOT.innerHTML = `<div class="prof">
      <div class="head"><div><div class="tiny mut">Code de la partie${g.label ? ' · ' + esc(g.label) : ''}</div><div class="bigcode">${esc(g.code)}</div></div>
        <div>${g.sim ? '<div class="tiny mut">Simulation sans élèves</div><b class="small">Les entreprises sont jouées par l\'ordinateur. Clique sur « Lancer la semaine » pour avancer.</b>' : `<div class="tiny mut">Lien à donner aux élèves</div><b class="small" style="word-break:break-all">${esc(baseUrl())}</b>`}<div class="tiny mut">Réseau : ${esc(this.netState || '')} · scénario : ${esc(g.scenario.nom)} · difficulté ${g.options.diff || 3}/5 · sujet version ${g.variant || 'A'}${g.sim ? '' : `<div class="modepick" style="margin-top:6px;max-width:420px">${['auto', 'peer', 'relay'].map(v => `<label class="${(g.options.net || 'auto') === v ? 'on' : ''}"><input type="radio" name="hnet" value="${v}" ${(g.options.net || 'auto') === v ? 'checked' : ''}>${NETLIB[v]}</label>`).join('')}</div><div class="tiny mut">Connexion des élèves : « Auto » essaie les deux. Si des élèves n'arrivent pas à se connecter, passe en « Relais ». Ils basculent automatiquement.</div>`}</div></div>
        <span style="flex:1"></span><button class="sec" id="lbshow">Classement animé</button><button class="sec" id="scr">Ouvrir l'écran de projection</button></div>
      <div class="card row" style="margin-bottom:16px">
        ${g.phase === 'lobby' ? `<b>${firms.length} entreprise(s) connectée(s)</b><button id="go">Démarrer la partie</button>` : ''}
        ${g.phase === 'brief' ? `<b style="font-size:20px">Briefing</b><span class="chrono" id="pchrono" style="background:var(--ink);color:#fff">–</span><button id="w1">Lancer la semaine 1</button>` : ''}
        ${g.phase === 'decide' ? `<b style="font-size:20px">Semaine ${g.week}/${g.weeks}</b><span class="chrono" id="pchrono" style="background:var(--ink);color:#fff">–</span><span><b>${nVal}/${firms.length}</b> ont validé${g.fullDeadline ? ' · <b class="pos">tout le monde a validé : lancement dans 10 s</b>' : ''}</span>
          <button id="run">Lancer la semaine ${g.week}</button><button class="ghost" id="plus">+1 min</button>
          <label class="row small" style="font-weight:500"><input type="checkbox" id="auto" ${auto ? 'checked' : ''} style="min-height:auto;width:18px;height:18px"> Lancer automatiquement à la fin du chrono</label>` : ''}
        ${['brief', 'decide'].includes(g.phase) ? `<button class="${g.paused ? '' : 'sec'}" id="pause">${g.paused ? '▶ Reprendre la partie' : '⏸ Pause'}</button>` : ''}
        ${g.phase === 'end' ? `<b style="font-size:20px">Partie terminée</b>` : ''}
        <span style="flex:1"></span>
        ${g.phase === 'decide' ? `<select id="ev"><option value="">Déclencher un évènement…</option>${Object.entries(EVENEMENTS).map(([k, e]) => `<option value="${k}">${esc(e.nom)}</option>`).join('')}</select><button class="ghost" id="evr">🎲 Évènement au hasard</button><button class="ghost" id="qforce">${ENG.qcmOpen(g) ? '📝 QCM ouvert · le fermer (−2 min)' : '📝 Ouvrir le QCM cette semaine (+2 min)'}</button>` : ''}
        ${g.phase !== 'end' ? '<button class="ghost" id="planb">📅 Semaines suivantes</button><button class="ghost" id="setb">⚙ Réglages</button>' : ''}<button class="ghost" id="prtall">🖨 Bilans imprimables</button><button class="ghost" id="csv">Exporter (CSV)</button><button class="ghost" id="savef">💾 Sauvegarder</button><button class="ghost" id="quit">⬅ Mes parties</button></div>
      ${this.showPlan && g.phase !== 'end' ? this.planPanel() : ''}
      ${this.showSet && g.phase !== 'end' ? this.setPanel() : ''}
      ${g.phase !== 'end' && firms.length ? `<div class="card row" style="margin-bottom:16px;align-items:flex-end"><div style="flex:1 1 320px"><b>📣 Envoyer un message aux élèves</b> <span class="small mut">(il s'affiche en grand sur leur écran)</span><textarea id="msgtxt" maxlength="500" style="width:100%;min-height:60px;margin-top:6px" placeholder="Ex. : Pensez à vérifier vos stocks avant de valider !"></textarea></div>
        <label class="small">Pour<select id="msgto"><option value="all">Toutes les entreprises</option>${g.order.map(t => `<option value="${t}" ${this.sel === t ? 'selected' : ''}>${esc(g.firms[t].nom)} (${esc(g.firms[t].student)})</option>`).join('')}</select></label>
        <label class="small">Type<select id="msgkind"><option value="info">📣 Information</option><option value="indice">💡 Indice</option><option value="conseil">👉 Recommandation</option><option value="bravo">🎉 Félicitations</option><option value="alerte">⚠ Alerte</option></select></label>
        <button id="msgsend">Envoyer</button>${this.msgOk ? `<span class="pos small">${this.msgOk}</span>` : ''}</div>` : ''}
      ${g.paused ? `<div class="msg news" style="font-size:18px">⏸ <b>Partie en pause.</b> Les élèves voient un écran de pause. Vous pouvez fermer cet onglet : rouvrez plus tard ce lien, cliquez sur « Reprendre cette partie », puis sur « ▶ Reprendre ». Pour changer de PC, cliquez sur « 💾 Sauvegarder » et importez le fichier sur l'autre PC. Les élèves se reconnectent avec le code, leur prénom et le nom de leur entreprise.</div>` : ''}
      ${g.phase === 'decide' && g.events.some(e => e.week === g.week) ? `<div class="msg news">Évènement(s) cette semaine : ${g.events.filter(e => e.week === g.week).map(e => `<b>${esc(EVENEMENTS[e.id].nom)}</b>${e.manual ? '' : ' (prévu par le scénario)'} <button class="ghost" data-unev="${e.id}" style="padding:2px 8px;min-height:auto">✕ annuler</button>`).join(' · ')}<br><span class="tiny">Un clic sur 🎲 remplace l'évènement tiré au hasard au lieu de l'ajouter.</span></div>` : ''}
      <div class="card"><div class="scroll"><table><tr><th>#</th><th>Entreprise</th><th>Métier</th><th>Validé</th><th class="n">CA sem.</th><th class="n">Résultat sem.</th><th class="n">Trésorerie</th><th class="n">Rentab.</th><th class="n">Salariés</th><th class="n">Motiv.*</th><th class="n">Réput.*</th><th class="n">Planning</th><th>Vrai problème* / diagnostic de l'élève</th></tr>${rows || '<tr><td colspan="13" class="mut">En attente des élèves…</td></tr>'}</table></div>
      <p class="tiny mut">* Valeurs cachées aux élèves (sur 100). Cliquez sur une ligne pour le détail (ou pour retirer un joueur).</p></div>
      ${sf ? this.detail(sf) : ''}</div>`;
    if (draft.txt && $('#msgtxt') && !this.msgOk) { $('#msgtxt').value = draft.txt; if (draft.focus) $('#msgtxt').focus(); }
    draft.pm.forEach(([w, v, f]) => { const e = document.querySelector(`[data-pm="${w}"]`); if (e) { e.value = v; if (f) e.focus(); } });
    if (draft.to && $('#msgto')) $('#msgto').value = draft.to; if (draft.kind && $('#msgkind')) $('#msgkind').value = draft.kind;
    if (this.msgOk) setTimeout(() => { this.msgOk = null; }, 3000);
    $('#scr').onclick = () => { const w = window.open(baseUrl() + '#ecran', 'ecran'); if (!w) location.hash = '#ecran'; setTimeout(() => this.toScreen(), 800); };
    $('#go') && ($('#go').onclick = () => this.startGame());
    $('#w1') && ($('#w1').onclick = () => this.startWeek1());
    $('#lbshow') && ($('#lbshow').onclick = () => this.showBoard());
    $('#run') && ($('#run').onclick = () => this.runWeek());
    $('#plus') && ($('#plus').onclick = () => { g.deadline = Math.max(Date.now(), g.deadline) + 60000; this.save(); this.broadcastPub(); this.toScreen(); });
    $('#ev') && ($('#ev').onchange = e => { if (e.target.value) this.addEvent(e.target.value); });
    $('#csv').onclick = () => this.csv();
    $('#savef').onclick = () => this.saveFile();
    $('#pause') && ($('#pause').onclick = () => this.pause());
    $('#evr') && ($('#evr').onclick = () => this.randomEvent());
    document.querySelectorAll('[data-unev]').forEach(b => b.onclick = () => { g.events = g.events.filter(e => !(e.week === g.week && e.id === b.dataset.unev)); this.save(); this.broadcastPub(); this.toScreen(); this.renderGame(); });
    $('#qforce') && ($('#qforce').onclick = () => {
      g.qcmOff = g.qcmOff || {}; const open = ENG.qcmOpen(g);
      if (open) { g.qcmOff[g.week] = true; if (g.qcmForce === g.week) g.qcmForce = null; } else { delete g.qcmOff[g.week]; if (!ENG.qcmPlanned(g)) g.qcmForce = g.week; }
      const dt = open ? -120000 : 120000;
      if (g.paused) g.paused.left = Math.max(0, g.paused.left + dt); else if (g.deadline) { g.deadline = Math.max(Date.now() + 10000, g.deadline + dt); if (g.fullDeadline) g.fullDeadline += dt; }
      this.save(); this.broadcastPub(); this.toScreen(); this.renderGame(); });
    $('#setb') && ($('#setb').onclick = () => { this.showSet = !this.showSet; this.renderGame(); });
    $('#planb') && ($('#planb').onclick = () => { this.showPlan = !this.showPlan; this.renderGame(); });
    const plan = w => { g.plan = g.plan || {}; return g.plan[w] = g.plan[w] || {}; };
    document.querySelectorAll('[data-pev]').forEach(el => el.onchange = () => {
      const w = +el.dataset.pev; if (!g.autoEvents) g.autoEvents = g.events.filter(e => !e.manual).map(e => ({ ...e }));
      g.events = g.events.filter(e => e.week !== w); const P = plan(w); delete P.ev;
      if (el.value === 'auto') g.events.push(...g.autoEvents.filter(e => e.week === w).map(e => ({ ...e })));
      else if (el.value === 'rnd') P.ev = 'rnd'; else if (el.value === '') P.ev = 'none'; else g.events.push({ week: w, id: el.value, manual: true });
      this.save(); this.renderGame(); });
    document.querySelectorAll('[data-pq]').forEach(el => el.onchange = () => {
      const w = +el.dataset.pq; g.qcmOn = g.qcmOn || {}; g.qcmOff = g.qcmOff || {};
      delete g.qcmOn[w]; delete g.qcmOff[w]; if (el.value === 'oui') g.qcmOn[w] = true; else if (el.value === 'non') g.qcmOff[w] = true;
      this.save(); this.renderGame(); });
    document.querySelectorAll('[data-pm]').forEach(el => el.onchange = () => { const P = plan(+el.dataset.pm); P.msg = el.value.trim().slice(0, 300); this.save(); });
    $('#setok') && ($('#setok').onclick = () => {
      const o = g.options; const nw = Math.max(g.week, Math.min(15, +$('#sw').value || g.weeks));
      g.weeks = nw; o.duree = +$('#sd').value; o.aide = +$('#sa').value; o.guide = o.aide > 0; o.aideCout = o.aide === 2; o.indiceMax = +$('#si').value; o.taux = +$('#st').value; o.diff = +$('#sdf').value;
      this.showSet = false; this.save(); this.broadcastPub(); this.toScreen(); this.renderGame(); });
    $('#msgsend') && ($('#msgsend').onclick = () => {
      const txt = $('#msgtxt').value.trim(); if (!txt) return;
      g.msgs = g.msgs || []; g.msgs.push({ id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), to: $('#msgto').value, text: txt.slice(0, 500), kind: $('#msgkind').value, week: g.week, at: Date.now() });
      this.save(); this.broadcastPub(); this.msgOk = 'Message envoyé ✓'; this.renderGame(); });
    $('#auto') && ($('#auto').onchange = e => { g.options.auto = e.target.checked; this.save(); this.broadcastPub(); this.toScreen(); });
    $('#prtall').onclick = () => printHtml(g.order.map(t => { const f = g.firms[t]; return bilanHtml(ENG.studentView(g, f), f.diag.map(d => DIAG_LIB[d.vrai])); }).join('<div class="pbreak"></div>'));
    $('#quit').onclick = () => { if ($('#quit').dataset.sure) { this.net && this.net.close(); clearInterval(this.tick); this.g = null; location.hash = '#prof'; location.reload(); } else { $('#quit').dataset.sure = 1; $('#quit').textContent = 'Retour au tableau de bord ? (la partie reste sauvegardée)'; } };
    document.querySelectorAll('tr[data-t]').forEach(tr => tr.onclick = () => { this.sel = this.sel === tr.dataset.t ? null : tr.dataset.t; this.renderGame(); });
    document.querySelectorAll('input[name=hnet]').forEach(x => x.onchange = () => this.setNet(x.value));
    const kb = $('#kick'); if (kb) kb.onclick = () => { if (kb.dataset.sure) this.kick(kb.dataset.t); else { kb.dataset.sure = '1'; kb.textContent = 'Confirmer : retirer définitivement ?'; } };
    this.onTick();
  },
  setPanel() {
    const g = this.g, o = g.options, sel = (id, opts, v) => `<select id="${id}">${opts.map(([k, l]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    return `<div class="card" style="margin-bottom:16px;border:2px solid var(--pri)"><h3 style="margin-top:0">⚙ Réglages modifiables en cours de partie</h3>
      <div class="row" style="align-items:flex-end">
      <label class="small">Nombre de semaines<input id="sw" type="number" min="${g.week}" max="15" value="${g.weeks}" style="width:90px"></label>
      <label class="small">Temps par semaine${sel('sd', [[240, '4 min'], [360, '6 min'], [480, '8 min'], [600, '10 min'], [720, '12 min']], o.duree)}</label>
      <label class="small">Difficulté${sel('sdf', [1, 2, 3, 4, 5].map(k => [k, k + ' · ' + ENG.DIFF_NOMS[k]]), o.diff || 3)}</label>
      <label class="small">Aide aux élèves${sel('sa', [[0, 'Aucune'], [1, 'Légère'], [2, 'Complète']], o.aide ?? (o.guide ? 2 : 0))}</label>
      <label class="small">Force max. des indices${sel('si', [[1, 'Faible'], [2, 'Moyenne'], [3, 'Forte']], o.indiceMax || 3)}</label>
      <label class="small">Taux des nouveaux prêts${sel('st', [[0.01, '1 %/sem.'], [0.02, '2 %/sem.'], [0.03, '3 %/sem.'], [0.05, '5 %/sem.']], o.taux || 0.02)}</label>
      <button id="setok">Appliquer</button></div>
      <p class="tiny mut" style="margin-bottom:0">Ces réglages s'appliquent à toutes les entreprises à partir de la prochaine simulation, ce qui garde la partie équitable. Le temps par semaine compte à partir de la semaine suivante. Les prêts déjà accordés gardent leur taux. Ce qui fausserait le jeu (métiers, stocks, trésorerie de départ, prix du marché) n'est pas modifiable.</p></div>`;
  },
  detail(f) {
    const g = this.g, pack = PACKS[f.pack];
    return `<div class="card" style="margin-top:16px"><h2>${esc(f.nom)} <span class="mut small">(${esc(f.student)}, ${esc(pack.nom)})</span> <button class="ghost" id="kick" data-t="${f.token}" style="float:right;color:#c0392b">🚫 Retirer ce joueur</button></h2>
      <div class="two"><div><h3>Équipe (valeurs cachées)</h3><table><tr><th>Salarié</th><th class="n">€/h</th><th class="n">Motiv.</th><th class="n">Fatigue</th><th class="n">Compét.</th><th class="n">Sans augm.</th><th>Attente</th></tr>
      ${f.staff.map(s => `<tr><td>${esc(s.nom)}</td><td class="n">${s.wage.toFixed(2)}</td><td class="n ${s.mot < 45 ? 'neg' : ''}">${Math.round(s.mot)}</td><td class="n">${Math.round(s.fatigue)}</td><td class="n">${s.skill.toFixed(2)}</td><td class="n">${s.wsr} sem.</td><td class="small">${esc(SOUHAITS[s.wish])}</td></tr>`).join('')}</table>
      <h3 style="margin-top:14px">Prix</h3><p class="small">${ENG.PK(g, f.pack).prestations.map(p => `${esc(p.nom)} : <b>${eur(f.prices[p.k], 2)}</b> (prix idéal ${eur(p.ref)})${ENG.stockOn(g, f) ? ` · stock : ${f.stock[p.k]} kits` : ''}`).join('<br>')}</p>
      ${f.docs ? `<p class="small">Dernière facture fournisseur : ${f.docs.err ? '<b class="neg">contient une erreur</b>' : 'juste'}${f.docs.closed ? ' (' + ({ ok: 'contestée à raison', faux: 'contestée à tort', perdu: 'non contestée' }[f.docs.res] || 'acceptée') + ')' : ' (en attente)'}</p>` : ''}
      <h3>QCM et indices</h3><p class="small">${f.qcm.map(q => `S${q.week} : ${String(q.score).replace('.', ',')}/10 (indice niv. ${q.level})`).join('<br>') || 'Aucun'}</p>${f.hints.map(h => `<p class="small">💡 S${h.week} : ${esc(h.text)}</p>`).join('')}</div>
      <div><h3>Diagnostics de l'élève et vrai problème</h3><table><tr><th>Sem.</th><th>Élève</th><th>Simulation</th></tr>${f.diag.map(d => `<tr><td>${d.week}</td><td class="small">${esc(d.text || '—')}</td><td class="small">${esc(DIAG_LIB[d.vrai])}</td></tr>`).join('')}</table>
      <h3 style="margin-top:14px">Résultats</h3><table><tr><th>Sem.</th><th class="n">CA</th><th class="n">Résultat</th><th class="n">Planning</th><th class="n">Non servis</th></tr>${f.results.map(r => `<tr><td>${r.week}</td><td class="n">${eur(r.ca)}</td><td class="n">${eur(r.res)}</td><td class="n">${Math.round(r.load * 100)} %</td><td class="n">${pack.prestations.reduce((s, p) => s + r.lost[p.k], 0)}</td></tr>`).join('')}</table></div></div></div>`;
  },
  csv() {
    const g = this.g; const rows = [['Rang', 'Élève', 'Entreprise', 'Métier', 'Semaine', 'CA', 'Charges', 'Résultat', 'Trésorerie', 'Planning %', 'Non servis', 'Diagnostic élève', 'Vrai problème', 'Notes QCM']];
    for (const t of g.order) { const f = g.firms[t]; const pack = PACKS[f.pack]; f.results.forEach((r, i) => rows.push([f.rank, f.student, f.nom, pack.court, r.week, r.ca, r.charges, r.res, r.cash, Math.round(r.load * 100), pack.prestations.reduce((s, p) => s + r.lost[p.k], 0), f.diag[i]?.text || '', DIAG_LIB[f.diag[i]?.vrai] || '', f.qcm.map(q => q.score).join(' / ')])); }
    const txt = '\ufeff' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })); a.download = `partie-${g.code}.csv`; document.body.appendChild(a); a.click(); a.remove();
  }
};

/* =============== ÉCRAN PROJETÉ =============== */
const Screen = {
  pub: null, lastWeek: null, revealing: false, root: null,
  start() {
    this.root = ROOT;
    this.bc = new BroadcastChannel('eco-screen');
    this.bc.onmessage = e => { if (e.data?.t === 'pub') this.onPub(e.data); };
    this.root.innerHTML = `<div class="screen"><h1>En attente de la partie…</h1><p>Ouvrez cet écran depuis l'espace enseignant (même navigateur).</p></div>`;
    this.bc.postMessage({ t: 'screenHello' });
    clearInterval(this.tick); this.tick = setInterval(() => { const el = this.root.querySelector('#stime'); if (el && this.pub?.paused) { el.textContent = '⏸ Pause'; el.classList.remove('hot'); return; } if (el && this.pub?.deadline) { const s = (this.pub.deadline - Date.now()) / 1000; el.textContent = fmtTime(s); el.classList.toggle('hot', s <= 30 && s > 0); } }, 500);
  },
  onPub({ pub, url, reveal }) {
    const prev = this.pub; this.pub = pub; this.url = url;
    if (reveal && prev) { this.reveal(prev, pub); return; }
    if (!this.revealing) this.render();
  },
  render() {
    const p = this.pub; if (!p) return;
    const firms = p.board;
    if (p.phase === 'lobby') {
      this.root.innerHTML = `<div class="screen"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h1>Rejoignez la partie !</h1><div class="url">${esc(this.url)}</div></div><div class="scode">${esc(p.code)}</div></div>
        <h2 style="font-size:32px">${firms.length} entreprise${firms.length > 1 ? 's' : ''} créée${firms.length > 1 ? 's' : ''}</h2>
        <div class="chips">${firms.map(f => `<div class="chip" style="background:${PACKS[f.pack].couleur}">${f.avatar ? PERSOS.draw(f.avatar, 'joie', 46, 'hop') : ''}<span>${esc(f.nom)}</span></div>`).join('')}</div></div>`;
      return;
    }
    if (p.phase === 'end') return this.podium();
    if (p.phase === 'brief') {
      this.root.innerHTML = `<div class="screen"><div class="row" style="justify-content:space-between"><div><h1>Briefing</h1><p style="font-size:26px;max-width:24em">Lisez le dossier de votre entreprise et calculez vos coûts de revient avant de fixer vos prix.</p></div>
        <div style="text-align:center"><div class="bigtime" id="stime">–</div></div><div class="scode" style="font-size:60px">${esc(p.code)}</div></div>
        <div class="chips">${firms.map(f => `<div class="chip" style="background:${PACKS[f.pack].couleur}">${f.avatar ? PERSOS.draw(f.avatar, 'neutre', 46, 'hop') : ''}<span>${esc(f.nom)}</span></div>`).join('')}</div></div>`;
      return;
    }
    const nVal = firms.filter(f => f.validated).length;
    this.root.innerHTML = `<div class="screen"><div class="row" style="justify-content:space-between"><div><div style="font-size:28px;font-weight:700;opacity:.8">Semaine</div><div style="font-size:80px;font-weight:900;line-height:1">${p.week}<span style="opacity:.5">/${p.weeks}</span></div></div>
      <div style="text-align:center"><div class="bigtime" id="stime">–</div><div style="font-size:26px;font-weight:700">${nVal} / ${firms.length} ont validé</div></div><div class="scode" style="font-size:60px">${esc(p.code)}</div></div>
      ${(p.nextEvents || []).map(n => `<div class="ticker">📰 ${esc(n)}</div>`).join('')}
      ${p.qcmBonus ? '<div class="ticker" style="background:#74c0fc">⏱ Semaine de QCM : 2 minutes de plus pour répondre aux questions et gagner un indice !</div>' : ''}
      <div class="sgrid">${firms.map(f => `<div class="sfirm ${f.validated ? 'ok' : ''}"><span class="row" style="gap:8px;flex-wrap:nowrap">${f.avatar ? PERSOS.draw(f.avatar, f.validated ? 'fier' : 'neutre', 34) : ''}${esc(f.nom)}</span><span>${f.validated ? '✓' : '…'}</span></div>`).join('')}</div>
      ${firms.some(f => f.rank) ? this.lbHtml(firms, 'rank', 6) : ''}</div>`;
  },
  lbHtml(firms, key, max) {
    const list = firms.filter(f => f[key]).sort((a, b) => a[key] - b[key]).slice(0, max);
    return `<div><h2 style="font-size:30px">Classement (rentabilité)</h2><div class="lb" style="height:${list.length * 64}px">${list.map((f, i) => this.lbRow(f, i, firms)).join('')}</div></div>`;
  },
  lbRow(f, i, all) {
    const mx = Math.max(1, ...all.map(x => Math.abs(x.rent)));
    const mv = f.prevRank ? f.prevRank - f.rank : 0;
    return `<div class="lbrow" data-t="${f.t}" style="top:${i * 64}px"><div class="rk">${f.rank}</div><div class="av">${f.avatar ? PERSOS.draw(f.avatar, f.mood || 'neutre', 46) : ''}<div class="bub"></div></div><div class="barw"><div class="barf" style="width:${Math.max(4, Math.abs(f.rent) / mx * 100)}%;background:${f.rent >= 0 ? PACKS[f.pack].couleur : '#c92a2a'}"></div><span>${esc(f.nom)}</span></div>
      <div class="v">${pct(f.rent)}</div><div class="v" style="font-size:18px;opacity:.8">${eur(f.res)}</div><div class="mv ${mv > 0 ? 'up' : mv < 0 ? 'down' : ''}">${mv > 0 ? '▲' + mv : mv < 0 ? '▼' + (-mv) : '='}</div></div>`;
  },
  reveal(prev, pub) {
    this.revealing = true; const root = this.root; const rid = this.rid = (this.rid || 0) + 1; const live = () => this.root === root && this.rid === rid;
    const all = pub.board.slice().sort((a, b) => a.rank - b.rank);
    const max = Math.min(all.length, 10);
    const show = all.slice(0, max);
    // positions de départ = ancien rang
    const startPos = f => { const r = f.prevRank || f.rank; return Math.min(r - 1, max); };
    const W = pub.phase === 'end' ? pub.weeks : pub.week - 1;
    this.root.innerHTML = `<div class="screen"><h1>Résultats de la semaine ${W}</h1><div class="lb" style="height:${max * 64}px">${show.map(f => this.lbRow({ ...f, rank: f.prevRank || f.rank }, startPos(f), all)).join('')}</div></div>`;
    const rows = [...this.root.querySelectorAll('.lbrow')];
    rows.forEach(r => { const b = r.querySelector('.barf'); b.dataset.w = b.style.width; b.style.width = '0%'; });
    setTimeout(() => {
      if (!live()) return;
      rows.forEach(r => { const b = r.querySelector('.barf'); b.style.width = b.dataset.w; });
      setTimeout(() => {
        if (!live()) return;
        rows.forEach(r => { const f = show.find(x => x.t === r.dataset.t); const i = show.indexOf(f); r.style.top = i * 64 + 'px'; r.querySelector('.rk').textContent = f.rank; const mv = f.prevRank ? f.prevRank - f.rank : 0; const m = r.querySelector('.mv'); m.className = 'mv ' + (mv > 0 ? 'up' : mv < 0 ? 'down' : ''); m.textContent = mv > 0 ? '▲' + mv : mv < 0 ? '▼' + (-mv) : '='; });
        setTimeout(() => { if (live()) this.taunt(show); }, 1300);
        setTimeout(() => { if (!live()) return; this.revealing = false; if (pub.phase === 'end' || root === ROOT) this.render(); }, pub.phase === 'end' ? 6000 : 11000);
      }, 1600);
    }, 350);
  },
  taunt(show) {
    const rows = [...this.root.querySelectorAll('.lbrow')];
    const leader = show[0], last = show[show.length - 1];
    rows.forEach(r => {
      const f = show.find(x => x.t === r.dataset.t); if (!f) return;
      const av = r.querySelector('.av'), bub = r.querySelector('.bub');
      let expr = f.mood || 'neutre', txt = '';
      const mv = f.prevRank ? f.prevRank - f.rank : 0;
      if (f === leader && show.length > 1) { expr = 'nargue'; txt = PERSOS.bulle('nargue', f.rank + this.pub.week); }
      else if (f === last && show.length > 2) { expr = 'colere'; txt = PERSOS.DEFI[this.pub.week % PERSOS.DEFI.length].replace('{x}', leader.nom); }
      else if (mv > 0) { expr = 'joie'; txt = PERSOS.bulle('joie', f.rank); }
      else if (mv < 0) { expr = expr === 'colere' ? 'colere' : 'triste'; txt = PERSOS.bulle(expr, f.rank); }
      else if (expr === 'surpris' || expr === 'colere') txt = PERSOS.bulle(expr, f.rank);
      if (f.avatar) { av.innerHTML = PERSOS.draw(f.avatar, expr, 46) + '<div class="bub"></div>'; }
      if (txt) { const b = av.querySelector('.bub'); b.textContent = txt; b.classList.add('on'); }
    });
  },
  podium() {
    const all = this.pub.board.slice().sort((a, b) => a.rank - b.rank);
    const top = [all[1], all[0], all[2]];
    const h = [220, 300, 160];
    this.root.innerHTML = `<div class="screen"><h1 style="text-align:center">Podium final</h1><div class="podium">${top.map((f, i) => f ? `<div class="pod">${f.avatar ? PERSOS.draw(f.avatar, i === 1 ? 'nargue' : 'joie', i === 1 ? 120 : 90, 'hop') : ''}<div style="margin-bottom:10px">${esc(f.nom)}<div style="font-size:18px;opacity:.8">${esc(f.student)} · ${pct(f.rent)}</div></div><div class="blk" style="height:${h[i]}px;background:${['#ced4da', '#ffd43b', '#e8a26a'][i]};animation-delay:${[0.6, 1.2, 0][i]}s">${f.rank}</div></div>` : '<div class="pod"></div>').join('')}</div>
      ${all.length > 3 ? this.lbHtml(all.slice(3), 'rank', 7).replace('Classement (rentabilité)', 'Suite du classement') : ''}</div>`;
  }
};

addEventListener('hashchange', () => { if (location.hash === '#prof' && Prof.g) return Prof.renderGame(); route(); });
route();
window.ECO_NET = () => (Student.net && Student.net.how ? Student.net.how() : null);
}
