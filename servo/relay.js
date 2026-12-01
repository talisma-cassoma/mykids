const { WebSocketServer, WebSocket } = require('ws');

const port = Number(process.env.PORT) || 8080;
const wss = new WebSocketServer({ port, maxPayload: 4 * 1024 * 1024 });

const peersIn = (room) =>
  [...wss.clients].filter((c) => c.room === room && c.readyState === WebSocket.OPEN);

function announce(room) {
  const peers = peersIn(room);
  const text = JSON.stringify({ type: 'PEERS', room, count: peers.length });
  peers.forEach((c) => c.send(text));
}

wss.on('connection', (ws) => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', (err) => console.error(err.message));

  ws.on('message', (data) => {
    const text = data.toString();
    let msg;
    try { msg = JSON.parse(text); } catch { return; }
    if (!msg || typeof msg.room !== 'string') return;

    if (msg.type === 'JOIN') {
      ws.room = msg.room;
      announce(ws.room);
      return;
    }
    if (msg.room !== ws.room) return;
    for (const peer of peersIn(ws.room)) if (peer !== ws) peer.send(text);
  });

  ws.on('close', () => { if (ws.room) announce(ws.room); });
});

// Drop connections that stopped answering (sleeping laptop, lost Wi-Fi).
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 30000);

wss.on('listening', () => console.log(`Relay listening on ws://localhost:${port}`));


