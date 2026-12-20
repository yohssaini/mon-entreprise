/* ===================== RÉSEAU ===================== */
// Trois transports :
//  - PeerJS (WebRTC direct entre le PC enseignant et l'élève),
//  - relais MQTT public (secours : les messages passent par un relais Internet, sans connexion directe),
//  - BroadcastChannel (?local : onglets d'un même navigateur, pour tester).
// L'enseignant écoute sur PeerJS ET sur les relais. L'élève essaie les deux et garde le premier qui répond.
const NET = (() => {
  const LOCAL = /[?&]local\b/.test(location.search);
  const PREFIX = 'ecosim-bp-v1-';
  const TOPIC = 'ecosim-bp-v1/';
  const BROKERS = (window.MQTT_BROKERS) || [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081/mqtt'
  ];
  const peerOpts = () => Object.assign({ debug: 0 }, window.PEER_OPTS || {});
  const hasMqtt = () => typeof mqtt !== 'undefined' && !window.NO_MQTT;
  const hasPeer = () => typeof Peer !== 'undefined' && !window.NO_PEER;
  const mq = url => mqtt.connect(url, { clientId: 'eco' + Math.random().toString(36).slice(2, 12), reconnectPeriod: 3000, connectTimeout: 8000, keepalive: 30, clean: true });

  function host(code, { onMsg, onOpen, onError, mode }) {
    mode = mode || 'auto';
    const conns = new Map();   // id -> conn PeerJS
    const relay = new Map();   // id -> client MQTT par lequel l'élève est arrivé
    const clients = [];
    let peer = null, bc = null, tries = 0, opened = false, closed = false;
    const C = code.toUpperCase();
    const open = how => { if (!opened) { opened = true; onOpen && onOpen(how); } };
    const api = {
      send(id, msg) {
        if (LOCAL) { bc.postMessage({ to: id, data: msg }); return; }
        const c = conns.get(id);
        if (c && c.open) { try { c.send(msg); } catch (e) { } return; }
        const m = relay.get(id);
        if (m && m.connected) try { m.publish(TOPIC + C + '/c/' + id, JSON.stringify(msg)); } catch (e) { }
      },
      ids() { return [...new Set([...conns.keys(), ...relay.keys()])]; },
      close() { closed = true; try { peer && peer.destroy(); } catch (e) { } try { bc && bc.close(); } catch (e) { } clients.forEach(c => { try { c.end(true); } catch (e) { } }); }
    };
    if (LOCAL) {
      bc = new BroadcastChannel('eco-' + code);
      bc.onmessage = e => { const { from, data, to } = e.data || {}; if (to !== 'host' || !from) return; conns.set(from, true); onMsg(from, data); };
      setTimeout(() => onOpen && onOpen('local'), 0);
      return api;
    }
    // relais MQTT : on se branche sur tous, l'élève arrivera par celui qui marche chez lui
    if (mode !== 'peer' && hasMqtt()) BROKERS.forEach(url => {
      let c; try { c = mq(url); } catch (e) { return; }
      clients.push(c);
      c.on('connect', () => { c.subscribe(TOPIC + C + '/h'); open('relais'); });
      c.on('message', (t, buf) => {
        let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
        if (!m || !m.from) return;
        if (m.data && m.data.t === '__hi') { relay.set(m.from, c); try { c.publish(TOPIC + C + '/c/' + m.from, JSON.stringify({ t: '__ok' })); } catch (e) { } return; }
        if (!conns.has(m.from)) relay.set(m.from, c);
        onMsg(m.from, m.data);
      });
      c.on('error', () => { });
    });
    const start = () => {
      if (closed || !hasPeer() || mode === 'relay') return;
      peer = new Peer(PREFIX + code.toLowerCase(), peerOpts());
      peer.on('open', () => { tries = 0; open('peer'); });
      peer.on('connection', conn => {
        conn.on('open', () => conns.set(conn.peer, conn));
        conn.on('data', d => { conns.set(conn.peer, conn); onMsg(conn.peer, d); });
        conn.on('close', () => { if (conns.get(conn.peer) === conn) conns.delete(conn.peer); });
        conn.on('error', () => { });
      });
      peer.on('disconnected', () => { if (closed || peer.destroyed) return; try { peer.reconnect(); } catch (e) { } });
      peer.on('error', err => {
        if (err.type === 'unavailable-id' && tries < 15) { tries++; try { peer.destroy(); } catch (e) { } setTimeout(start, 3000); return; }
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) { setTimeout(() => { try { peer.destroy(); } catch (e) { } start(); }, 8000); }
      });
    };
    start();
    setTimeout(() => { if (!opened) onError && onError('Connexion aux services de mise en relation impossible. Vérifiez Internet.'); }, 15000);
    return api;
  }

  function join(code, { onMsg, onStatus, mode }) {
    // mode : 'auto' (les deux, le premier qui répond), 'peer' (directe) ou 'relay' (relais)
    const C = code.toUpperCase();
    const myId = 'c' + Math.random().toString(36).slice(2, 10);
    let closed = false, bc = null, lastPong = Date.now(), lostSince = 0, gen = 0;
    let S = null;   // état d'une tentative : { peer, conn, relayTry, relayC, active, timers }
    const useMode = () => api.mode || mode || 'auto';
    const api = {
      mode: null, onReady: null,
      send(msg) {
        if (LOCAL) { bc.postMessage({ to: 'host', from: myId, data: msg }); return; }
        if (!S) return;
        if (S.active === 'peer' && S.conn && S.conn.open) { try { S.conn.send(msg); } catch (e) { } return; }
        if (S.active === 'relay' && S.relayC && S.relayC.connected) { try { S.relayC.publish(TOPIC + C + '/h', JSON.stringify({ from: myId, data: msg })); } catch (e) { } }
      },
      close() { closed = true; clearInterval(hb); stop(); },
      pong() { lastPong = Date.now(); },
      reconnect() { if (LOCAL || closed) return; restart(); },
      setMode(m) { api.mode = m; if (!LOCAL && !closed) restart(); },
      how() { return S && S.active; }
    };
    const stop = () => {
      if (!S) return;
      S.dead = true; S.timers.forEach(t => { clearTimeout(t); clearInterval(t); });
      try { S.conn && S.conn.close(); } catch (e) { } try { S.peer && S.peer.destroy(); } catch (e) { }
      S.relayTry.forEach(c => { try { c.end(true); } catch (e) { } });
      S = null;
    };
    const hb = setInterval(() => {
      if (closed) return;
      api.send({ t: 'ping' });
      if (LOCAL || !S || !S.active) return;
      if (Date.now() - lastPong > 12000) {
        onStatus('perdu');
        if (!lostSince) lostSince = Date.now();
        if (Date.now() - lostSince > 20000) { lostSince = 0; api.mode = 'auto'; restart(); }   // on repart de zéro, avec tous les modes permis
      } else lostSince = 0;
    }, 4000);
    if (LOCAL) {
      bc = new BroadcastChannel('eco-' + C);
      bc.onmessage = e => { const { to, data } = e.data || {}; if (to === myId) onMsg(data); };
      setTimeout(() => { onStatus('ok'); api.onReady && api.onReady(); }, 50);
      return api;
    }
    function restart() { stop(); start(); }
    function start() {
      const st = S = { peer: null, conn: null, relayTry: [], relayC: null, active: null, timers: [], dead: false }; gen++;
      const m = useMode();
      const ready = how => {
        if (st.dead) return;
        if (!st.active) st.active = how;
        if (st.active !== how) return;
        lastPong = Date.now(); onStatus('ok');
        if (how === 'relay' && st.peer) { try { st.peer.destroy(); } catch (e) { } st.peer = null; }
        if (how === 'peer') { st.relayTry.forEach(c => { try { c.end(true); } catch (e) { } }); st.relayTry = []; }
        api.onReady && api.onReady();
      };
      const sayHi = c => { try { c.publish(TOPIC + C + '/h', JSON.stringify({ from: myId, data: { t: '__hi' } })); } catch (e) { } };
      if (m !== 'peer' && hasMqtt()) BROKERS.forEach(url => {
        let c; try { c = mq(url); } catch (e) { return; }
        st.relayTry.push(c);
        c.on('connect', () => {
          if (st.dead) return;
          c.subscribe(TOPIC + C + '/c/' + myId, () => sayHi(c));
          const t = setInterval(() => { if (st.dead || st.relayC) { clearInterval(t); return; } sayHi(c); }, 3000); st.timers.push(t);
        });
        c.on('message', (t, buf) => {
          if (st.dead) return;
          let msg; try { msg = JSON.parse(buf.toString()); } catch (e) { return; }
          if (msg && msg.t === '__ok') {
            if (!st.relayC && st.active !== 'peer') { st.relayC = c; st.relayTry.forEach(o => { if (o !== c) try { o.end(true); } catch (e) { } }); st.relayTry = [c]; }
            if (st.relayC === c) ready('relay');
            return;
          }
          if (st.relayC !== c || st.active !== 'relay') return;
          lastPong = Date.now(); onMsg(msg);
        });
        c.on('error', () => { });
      });
      let backoff = 1500;
      const connect = () => {
        if (st.dead || st.active === 'relay' || !st.peer) return;
        if (st.conn) { try { st.conn.removeAllListeners(); st.conn.close(); } catch (e) { } }
        const me = st.conn = st.peer.connect(PREFIX + code.toLowerCase(), { reliable: true });
        me.on('open', () => { if (st.dead || st.active === 'relay') { try { me.close(); } catch (e) { } return; } ready('peer'); });
        me.on('data', d => { if (st.dead || st.active !== 'peer') return; lastPong = Date.now(); onMsg(d); });
        me.on('close', () => { if (st.dead || st.conn !== me || st.active === 'relay') return; onStatus('perdu'); const t = setTimeout(() => { if (st.conn === me) connect(); }, backoff); st.timers.push(t); backoff = Math.min(10000, backoff * 1.5); });
        me.on('error', () => { });
      };
      const makePeer = () => {
        if (st.dead || !hasPeer()) return;
        const p = st.peer = new Peer(peerOpts());
        p.on('open', connect);
        p.on('disconnected', () => { if (st.dead || p.destroyed) return; try { p.reconnect(); } catch (e) { } });
        p.on('error', err => {
          if (st.dead || st.active === 'relay') return;
          if (err.type === 'peer-unavailable') { st.timers.push(setTimeout(connect, 4000)); return; }
          if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) st.timers.push(setTimeout(() => { try { p.destroy(); } catch (e) { } if (!st.dead) makePeer(); }, 8000));
        });
      };
      if (m !== 'relay') makePeer();
      st.timers.push(setTimeout(() => { if (!st.active && !st.dead) onStatus('lent'); }, 7000));
      st.timers.push(setTimeout(() => { if (!st.active && !st.dead) onStatus('introuvable'); }, 20000));
      if (m !== 'auto') st.timers.push(setTimeout(() => { if (!st.active && !st.dead) { api.mode = 'auto'; restart(); } }, 25000));
    }
    start();
    return api;
  }
  return { host, join, LOCAL };
})();
