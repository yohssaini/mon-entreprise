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

  function host(code, { onMsg, onOpen, onError }) {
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
    if (hasMqtt()) BROKERS.forEach(url => {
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
      if (closed || !hasPeer()) return;
      peer = new Peer(PREFIX + code.toLowerCase(), peerOpts());
      peer.on('open', () => { tries = 0; open('peer'); });
      peer.on('connection', conn => {
        conn.on('open', () => conns.set(conn.peer, conn));
        conn.on('data', d => { conns.set(conn.peer, conn); onMsg(conn.peer, d); });
        conn.on('close', () => { if (conns.get(conn.peer) === conn) conns.delete(conn.peer); });
        conn.on('error', () => { });
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
      peer.on('error', err => {
        if (err.type === 'unavailable-id' && tries < 15) { tries++; try { peer.destroy(); } catch (e) { } setTimeout(start, 3000); return; }
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) { setTimeout(() => { try { peer.destroy(); } catch (e) { } start(); }, 8000); }
      });
    };
    start();
    setTimeout(() => { if (!opened) onError && onError('Connexion aux services de mise en relation impossible. Vérifiez Internet.'); }, 15000);
    return api;
  }

  function join(code, { onMsg, onStatus }) {
    let peer = null, conn = null, bc = null, closed = false, backoff = 1500;
    let active = null;            // 'peer' | 'relay'
    let relayC = null;            // client MQTT retenu
    const relayTry = [];
    const C = code.toUpperCase();
    const myId = 'c' + Math.random().toString(36).slice(2, 10);
    let lastPong = Date.now(), ready = false;
    const becomeReady = how => {
      if (closed) return;
      if (!active) active = how;
      if (active !== how) return;
      lastPong = Date.now(); backoff = 1500; onStatus('ok'); ready = true;
      if (how === 'relay' && peer) { try { peer.destroy(); } catch (e) { } }
      api.onReady && api.onReady();
    };
    const api = {
      send(msg) {
        if (LOCAL) { bc.postMessage({ to: 'host', from: myId, data: msg }); return; }
        if (active === 'peer' && conn && conn.open) { try { conn.send(msg); } catch (e) { } return; }
        if (active === 'relay' && relayC && relayC.connected) { try { relayC.publish(TOPIC + C + '/h', JSON.stringify({ from: myId, data: msg })); } catch (e) { } return; }
        if (conn && conn.open) { try { conn.send(msg); } catch (e) { } }
      },
      onReady: null,
      close() { closed = true; clearInterval(hb); try { peer && peer.destroy(); } catch (e) { } relayTry.forEach(c => { try { c.end(true); } catch (e) { } }); },
      pong() { lastPong = Date.now(); },
      reconnect() {
        if (LOCAL || closed) return; lastPong = Date.now();
        if (active === 'relay' && relayC) { sayHi(relayC); return; }
        try { conn && conn.close(); } catch (e) { } if (peer && !peer.destroyed && peer.open) connect();
      }
    };
    const hb = setInterval(() => {
      if (closed) return;
      api.send({ t: 'ping' });
      if (!LOCAL && active && Date.now() - lastPong > 12000) { onStatus('perdu'); api.reconnect(); }
    }, 4000);
    if (LOCAL) {
      bc = new BroadcastChannel('eco-' + code.toUpperCase());
      bc.onmessage = e => { const { to, data } = e.data || {}; if (to === myId) onMsg(data); };
      setTimeout(() => { onStatus('ok'); api.onReady && api.onReady(); }, 50);
      return api;
    }
    // --- relais MQTT
    const sayHi = c => { try { c.publish(TOPIC + C + '/h', JSON.stringify({ from: myId, data: { t: '__hi' } })); } catch (e) { } };
    if (hasMqtt()) BROKERS.forEach(url => {
      let c; try { c = mq(url); } catch (e) { return; }
      relayTry.push(c);
      let hiT = null;
      c.on('connect', () => {
        c.subscribe(TOPIC + C + '/c/' + myId, () => sayHi(c));
        clearInterval(hiT); hiT = setInterval(() => { if (relayC === c || closed) { clearInterval(hiT); return; } if (!relayC) sayHi(c); else clearInterval(hiT); }, 3000);
      });
      c.on('message', (t, buf) => {
        let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
        if (m && m.t === '__ok') {
          if (!relayC) { relayC = c; relayTry.forEach(o => { if (o !== c) try { o.end(true); } catch (e) { } }); }
          if (relayC === c && active !== 'peer') becomeReady('relay');
          return;
        }
        if (relayC !== c) return;
        lastPong = Date.now();
        if (active === 'relay') onMsg(m);
      });
      c.on('error', () => { });
    });
    // --- PeerJS
    const connect = () => {
      if (closed || active === 'relay') return;
      if (conn) { try { conn.removeAllListeners(); conn.close(); } catch (e) { } }
      conn = peer.connect(PREFIX + code.toLowerCase(), { reliable: true });
      const me = conn;
      me.on('open', () => { if (active === 'relay') { try { me.close(); } catch (e) { } return; } becomeReady('peer'); });
      me.on('data', d => { if (active !== 'peer') return; lastPong = Date.now(); onMsg(d); });
      me.on('close', () => { if (conn !== me || active === 'relay') return; onStatus('perdu'); setTimeout(() => { if (conn === me) connect(); }, backoff); backoff = Math.min(10000, backoff * 1.5); });
      me.on('error', () => { });
    };
    const makePeer = () => {
      if (closed || !hasPeer()) return;
      peer = new Peer(peerOpts());
      peer.on('open', connect);
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
      peer.on('error', err => {
        if (active === 'relay') return;
        if (err.type === 'peer-unavailable') { setTimeout(connect, 4000); return; }
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) setTimeout(() => { try { peer.destroy(); } catch (e) { } makePeer(); }, 8000);
      });
    };
    makePeer();
    // messages d'attente
    setTimeout(() => { if (!active && !closed) onStatus('lent'); }, 7000);
    setTimeout(() => { if (!active && !closed) onStatus('introuvable'); }, 20000);
    return api;
  }
  return { host, join, LOCAL };
})();
