/* ===================== RÉSEAU ===================== */
// Deux transports : PeerJS (PC différents, par Internet) ou BroadcastChannel (?local : onglets d'un même navigateur, pour tester)
const NET = (() => {
  const LOCAL = /[?&]local\b/.test(location.search);
  const PREFIX = 'ecosim-bp-v1-';

  function host(code, { onMsg, onOpen, onError }) {
    const conns = new Map();
    let peer = null, bc = null, tries = 0;
    const api = {
      send(id, msg) { if (LOCAL) bc.postMessage({ to: id, data: msg }); else { const c = conns.get(id); if (c && c.open) try { c.send(msg); } catch (e) { } } },
      ids() { return [...conns.keys()]; },
      close() { try { peer && peer.destroy(); } catch (e) { } try { bc && bc.close(); } catch (e) { } }
    };
    if (LOCAL) {
      bc = new BroadcastChannel('eco-' + code);
      bc.onmessage = e => { const { from, data, to } = e.data || {}; if (to !== 'host' || !from) return; conns.set(from, true); onMsg(from, data); };
      setTimeout(() => onOpen && onOpen('local'), 0);
      return api;
    }
    const start = () => {
      peer = new Peer(PREFIX + code.toLowerCase(), Object.assign({ debug: 0 }, window.PEER_OPTS || {}));
      peer.on('open', () => { tries = 0; onOpen && onOpen('peer'); });
      peer.on('connection', conn => {
        conn.on('open', () => conns.set(conn.peer, conn));
        conn.on('data', d => { conns.set(conn.peer, conn); onMsg(conn.peer, d); });
        conn.on('close', () => { if (conns.get(conn.peer) === conn) conns.delete(conn.peer); });
        conn.on('error', () => { });
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
      peer.on('error', err => {
        if (err.type === 'unavailable-id' && tries < 15) { tries++; try { peer.destroy(); } catch (e) { } setTimeout(start, 3000); onError && onError('Reconnexion du serveur de partie… (' + tries + ')'); return; }
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) { onError && onError('Connexion au service de mise en relation impossible. Vérifiez Internet.'); setTimeout(() => { try { peer.destroy(); } catch (e) { } start(); }, 5000); return; }
        onError && onError('Erreur réseau : ' + err.type);
      });
    };
    start();
    return api;
  }

  function join(code, { onMsg, onStatus }) {
    let peer = null, conn = null, bc = null, closed = false, backoff = 1500;
    const myId = 'c' + Math.random().toString(36).slice(2, 10);
    const api = {
      send(msg) {
        if (LOCAL) bc.postMessage({ to: 'host', from: myId, data: msg });
        else if (conn && conn.open) try { conn.send(msg); } catch (e) { }
      },
      onReady: null, close() { closed = true; clearInterval(hb); try { peer && peer.destroy(); } catch (e) { } },
      pong() { lastPong = Date.now(); },
      reconnect() { if (LOCAL || closed) return; lastPong = Date.now(); try { conn && conn.close(); } catch (e) { } if (peer && !peer.destroyed && peer.open) connect(); }
    };
    // battement de cœur : si l'enseignant ne répond plus, on rouvre la connexion
    let lastPong = Date.now();
    const hb = setInterval(() => {
      if (closed) return;
      api.send({ t: 'ping' });
      if (!LOCAL && conn && conn.open && Date.now() - lastPong > 12000) { onStatus('perdu'); api.reconnect(); }
    }, 4000);
    if (LOCAL) {
      bc = new BroadcastChannel('eco-' + code.toUpperCase());
      bc.onmessage = e => { const { to, data } = e.data || {}; if (to === myId) onMsg(data); };
      setTimeout(() => { onStatus('ok'); api.onReady && api.onReady(); }, 50);
      return api;
    }
    const connect = () => {
      if (closed) return;
      if (conn) { try { conn.removeAllListeners(); conn.close(); } catch (e) { } }
      conn = peer.connect(PREFIX + code.toLowerCase(), { reliable: true });
      const me = conn;
      const timer = setTimeout(() => { if (!conn.open) { onStatus('lent'); } }, 6000);
      me.on('open', () => { clearTimeout(timer); backoff = 1500; lastPong = Date.now(); onStatus('ok'); api.onReady && api.onReady(); });
      me.on('data', d => { lastPong = Date.now(); onMsg(d); });
      me.on('close', () => { if (conn !== me) return; onStatus('perdu'); setTimeout(() => { if (conn === me) connect(); }, backoff); backoff = Math.min(10000, backoff * 1.5); });
      conn.on('error', () => { });
    };
    const makePeer = () => {
      peer = new Peer(Object.assign({ debug: 0 }, window.PEER_OPTS || {}));
      peer.on('open', connect);
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
      peer.on('error', err => {
        if (err.type === 'peer-unavailable') { onStatus('introuvable'); setTimeout(connect, 4000); return; }
        onStatus('erreur', err.type);
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) setTimeout(() => { try { peer.destroy(); } catch (e) { } makePeer(); }, 5000);
      });
    };
    makePeer();
    return api;
  }
  return { host, join, LOCAL };
})();
