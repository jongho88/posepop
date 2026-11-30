/* 포즈팝 중계 서버 (Cloudflare Worker + Durable Object)
 * 두 폰이 서로를 찾을 수 있게 연결 정보만 전달합니다. 사진이나 영상은 지나가지도, 저장되지도 않습니다.
 * 주소 형식: wss://<worker 주소>/room/<방코드>?role=host|viewer
 */
export class Room {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const role = url.searchParams.get('role') === 'host' ? 'host' : 'viewer';
    const sockets = this.state.getWebSockets();
    if (sockets.length >= 8) return new Response('Room is full', { status: 429 });

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const id = crypto.randomUUID().slice(0, 8);
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ id, role });

    const peers = [];
    for (const ws of sockets) {
      const a = ws.deserializeAttachment();
      if (!a) continue;
      peers.push(a);
      safeSend(ws, { type: 'join', id, role });
    }
    safeSend(server, { type: 'welcome', id, role, peers });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== 'string' || message.length > 64 * 1024) return;
    const me = ws.deserializeAttachment();
    let data;
    try { data = JSON.parse(message); } catch { return; }
    if (!data || typeof data !== 'object') return;
    data.from = me.id;
    for (const other of this.state.getWebSockets()) {
      if (other === ws) continue;
      const a = other.deserializeAttachment();
      if (data.to && (!a || a.id !== data.to)) continue;
      safeSend(other, data);
    }
  }

  async webSocketClose(ws) { this.leave(ws); }
  async webSocketError(ws) { this.leave(ws); }

  leave(ws) {
    const me = ws.deserializeAttachment();
    if (!me) return;
    for (const other of this.state.getWebSockets()) {
      if (other !== ws) safeSend(other, { type: 'leave', id: me.id, role: me.role });
    }
    try { ws.close(1000, 'bye'); } catch { /* 이미 닫힘 */ }
  }
}

function safeSend(ws, obj) {
  try { ws.send(JSON.stringify(obj)); } catch { /* 끊긴 연결은 무시 */ }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/room\/([A-Z0-9]{4,12})$/);
    if (!m) return new Response('PosePop relay is running.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
    return stub.fetch(request);
  },
};
