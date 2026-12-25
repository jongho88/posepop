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

// ---------- Walgreens 1시간 인화 (Photo Prints API) ----------
// API 키는 앱에 두지 않고 Cloudflare 비밀값으로만 둡니다:
//   npx wrangler secret put WAG_API_KEY
//   npx wrangler secret put WAG_AFF_ID
//   (선택) npx wrangler secret put WAG_PUBLISHER_ID   ← 수익 공유용
//   (선택) WAG_ENV = "prod" 로 두면 실제 서버, 아니면 연습(QA) 서버
const PRINT_ORIGINS = ['https://posepop.pages.dev', 'http://localhost:8765'];
const wagBase = (env) => (env.WAG_ENV === 'prod' ? 'https://services.walgreens.com' : 'https://services-qa.walgreens.com');
function cors(request) {
  const o = request.headers.get('Origin') || '';
  const ok = PRINT_ORIGINS.includes(o) || o.endsWith('.posepop.pages.dev');
  return { 'Access-Control-Allow-Origin': ok ? o : PRINT_ORIGINS[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', Vary: 'Origin' };
}
const json = (request, obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...cors(request) } });
async function wag(env, path, body) {
  const r = await fetch(wagBase(env) + path, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ apiKey: String(env.WAG_API_KEY).trim(), affId: String(env.WAG_AFF_ID).trim(), appVer: '2.0', devInf: 'web,1.0', ...body }),
  });
  const text = await r.text();
  try { return JSON.parse(text); } catch { return { err: 'bad-response', errDesc: text.slice(0, 200) }; }
}
// 4×6 인화 상품 찾기. 못 찾으면 Walgreens가 보낸 내용을 짧게 돌려줘서 원인을 볼 수 있게 한다
async function product4x6(env) {
  let d = await wag(env, '/api/photo/products/v3', { productGroupId: 'STDPR', act: 'getphotoprods' });
  if (!(d.products || []).length) d = await wag(env, '/api/photo/products/v3', { act: 'getphotoprods' });
  const list = d.products || [];
  const is4x6 = (x) => /4\s*[x×X]\s*6/.test(`${x.productSize || ''} ${x.productDesc || ''}`);
  const p = list.find((x) => is4x6(x) && /print/i.test(x.productDesc || '')) || list.find(is4x6);
  if (p) return { productId: p.productId, price: p.productPrice, desc: p.productDesc };
  return {
    err: 'no-product', errDesc: String(d.errDesc || d.err || '').slice(0, 200),
    seen: list.slice(0, 12).map((x) => `${x.productId}|${x.productSize}|${x.productDesc}`),
    keys: Object.keys(d).slice(0, 10),
  };
}
async function handlePrint(request, env, what) {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors(request) });
  if (!env.WAG_API_KEY || !env.WAG_AFF_ID) return json(request, { err: 'not-configured' }, 503);
  try {
    if (what === 'check') {   // 연결 점검: 연습·실제 서버에서 각 단계가 되는지 (키 값은 보여주지 않음)
      const aff = String(env.WAG_AFF_ID), key = String(env.WAG_API_KEY);
      const out = { env: env.WAG_ENV || 'qa', affId: { length: aff.length, looks: aff.length > 2 ? aff[0] + '…' + aff[aff.length - 1] : aff, spaces: /\s/.test(aff) }, keyLength: key.length, keySpaces: /\s/.test(key) };
      for (const [name, base] of [['qa', 'https://services-qa.walgreens.com'], ['prod', 'https://services.walgreens.com']]) {
        const call = async (path, body) => {
          const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ apiKey: key.trim(), affId: aff.trim(), appVer: '2.0', devInf: 'web,1.0', ...body }) });
          const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = { raw: t.slice(0, 80) }; }
          return `${r.status} ${d.status || ''} ${d.err || d.errCode || ''} ${d.errDesc || d.raw || ''} ${d.products ? d.products.length + ' products' : ''}${d.cloud ? ' creds-ok' : ''}`.replace(/\s+/g, ' ').trim();
        };
        out[name] = {
          creds: await call('/api/photo/creds/v3', { platform: 'android', transaction: 'photocheckoutv2' }),
          products: await call('/api/photo/products/v3', { productGroupId: 'STDPR', act: 'getphotoprods' }),
        };
      }
      return json(request, out);
    }
    if (what === 'product') {   // 4×6 상품 번호와 한 장 가격
      const p = await product4x6(env);
      return json(request, p, p.err ? 502 : 200);
    }
    if (what === 'stores') {   // 가까운 매장과 찾을 수 있는 시간
      const { lat, lng, productId, qty } = await request.json();
      const d = await wag(env, '/api/photo/store/v3', { latitude: String(lat), longitude: String(lng), act: 'photoStores', productDetails: [{ productId, qty: String(qty) }] });
      const stores = (d.photoStores || []).map((s) => s.photoStoreDetails || s).slice(0, 12);
      return json(request, { stores, err: d.errCode || d.err || '', errDesc: d.errDesc || '' });
    }
    if (what === 'upload') {   // 사진을 Walgreens 사진 저장소에 올리고 주소 돌려주기
      const buf = await request.arrayBuffer();
      if (!buf.byteLength || buf.byteLength > 15 * 1024 * 1024) return json(request, { err: 'bad-image' }, 400);
      const c = await wag(env, '/api/photo/creds/v3', { platform: 'android', transaction: 'photocheckoutv2' });
      const sas = c.cloud && c.cloud[0] && c.cloud[0].sasKeyToken;
      if (!sas) return json(request, { err: c.err || 'no-creds', errDesc: c.errDesc || '' }, 502);
      const [container, sig] = sas.split('?');
      const name = `Image-${env.WAG_AFF_ID}-${crypto.randomUUID()}.jpg`;
      const putUrl = `${container}/${name}?${sig}`;
      const r = await fetch(putUrl, { method: 'PUT', body: buf, headers: { 'Content-Type': 'image/jpeg', 'x-ms-client-request-id': crypto.randomUUID(), 'x-ms-blob-type': 'BlockBlob' } });
      if (r.status !== 201) return json(request, { err: 'upload-failed', errDesc: String(r.status) }, 502);
      return json(request, { url: putUrl });
    }
    if (what === 'order') {   // 주문 넣기 (결제는 매장에서)
      const o = await request.json();
      const d = await wag(env, '/api/photo/order/submit/v3', {
        act: 'submitphotoorder', firstName: o.firstName, lastName: o.lastName, phone: o.phone, email: o.email,
        storeNum: o.storeNum, promiseTime: o.promiseTime, affNotes: 'posepop',
        ...(env.WAG_PUBLISHER_ID ? { publisherId: env.WAG_PUBLISHER_ID } : {}),
        productDetails: [{ productId: o.productId, imageDetails: [{ url: o.url, qty: String(o.qty) }] }],
      });
      return json(request, { orderId: d.vendorOrderId || '', err: d.status === 'success' ? '' : (d.err || 'order-failed'), errDesc: d.errDesc || '' });
    }
    if (what === 'status') {
      const { orderId } = await request.json();
      const d = await wag(env, '/api/photo/order/status/v3', { act: 'orderstatus', orders: [String(orderId)] });
      const s = (d.statuses || [])[0] || {};
      return json(request, { code: s.code, status: s.orderStatus || '' });
    }
  } catch (e) {
    return json(request, { err: 'server', errDesc: String(e).slice(0, 200) }, 500);
  }
  return json(request, { err: 'not-found' }, 404);
}

// ---------- Cloudflare TURN 중계 접속 정보 (셀룰러 등에서 직접 연결이 막힐 때) ----------
// 비밀값: npx wrangler secret put TURN_KEY_ID / npx wrangler secret put TURN_KEY_TOKEN
const TURN_TTL = 6 * 3600;   // 접속 정보 유효 시간 (초)
async function handleTurn(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors(request) });
  if (!env.TURN_KEY_ID || !env.TURN_KEY_TOKEN) return json(request, { err: 'not-configured' }, 503);
  const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.TURN_KEY_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ttl: TURN_TTL }),
  });
  if (!r.ok) return json(request, { err: 'turn-failed', status: r.status }, 502);
  const d = await r.json();
  // 53번 포트 주소는 브라우저에서 자주 멈춰서 뺀다
  const iceServers = (d.iceServers || []).map((s) => ({ ...s, urls: [].concat(s.urls).filter((u) => !/:53\b/.test(u)) })).filter((s) => s.urls.length);
  return json(request, { iceServers, ttl: TURN_TTL });
}

// ---------- 사용 횟수 세기 ----------
// 앱이 보내는 것은 "무슨 일이 몇 번" 숫자뿐 (사진·이름·위치 없음). 기기마다 앱이 만든 임의 번호(u)는 하루 사용자 수를 세는 데만 쓴다.
// 관리자 페이지: https://posepop.pages.dev/admin.html  (열쇠 = ADMIN_KEY 비밀값, 없으면 NTFY_TOPIC)
const STAT_EVENTS = ['open', 'install', 'strip', 'save', 'save4x6', 'char', 'char_save', 'print', 'kakao', 'coffee', 'duo', 'single', 'single_save'];
export class Stats {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS counts (day TEXT, ev TEXT, n INTEGER, PRIMARY KEY (day, ev))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users (day TEXT, u TEXT, PRIMARY KEY (day, u))`);
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/add') {
      const { day, ev, u } = await request.json();
      this.sql.exec(`INSERT INTO counts (day, ev, n) VALUES (?, ?, 1) ON CONFLICT (day, ev) DO UPDATE SET n = n + 1`, day, ev);
      if (u) this.sql.exec(`INSERT OR IGNORE INTO users (day, u) VALUES (?, ?)`, day, u);
      return new Response('ok');
    }
    // 읽기: 최근 N일의 날짜별 숫자 + 하루·한 달 사용자 수
    const days = Math.min(400, Number(url.searchParams.get('days')) || 120);
    const from = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
    const counts = this.sql.exec(`SELECT day, ev, n FROM counts WHERE day >= ? ORDER BY day`, from).toArray();
    const daily = this.sql.exec(`SELECT day, COUNT(*) AS n FROM users WHERE day >= ? GROUP BY day ORDER BY day`, from).toArray();
    const monthly = this.sql.exec(`SELECT substr(day, 1, 7) AS month, COUNT(DISTINCT u) AS n FROM users WHERE day >= ? GROUP BY month ORDER BY month`, from).toArray();
    const total = this.sql.exec(`SELECT ev, SUM(n) AS n FROM counts GROUP BY ev`).toArray();
    const people = this.sql.exec(`SELECT COUNT(DISTINCT u) AS n FROM users`).one().n;
    return Response.json({ counts, daily, monthly, total, people, since: (this.sql.exec(`SELECT MIN(day) AS d FROM counts`).one() || {}).d });
  }
}
const statsStub = (env) => env.STATS.get(env.STATS.idFromName('all'));
async function handleStat(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors(request) });
  let b = {};
  try { b = JSON.parse(await request.text()); } catch { /* 빈 값 */ }
  const e = String(b.e || ''), d = String(b.d || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20);
  if (!STAT_EVENTS.includes(e)) return new Response('bad', { status: 400, headers: cors(request) });
  const u = String(b.u || '').replace(/[^a-z0-9]/gi, '').slice(0, 16);
  const day = new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10);   // 미 동부 날짜 기준
  await statsStub(env).fetch('https://stats/add', { method: 'POST', body: JSON.stringify({ day, ev: d ? e + ':' + d : e, u: e === 'open' ? u : '' }) });
  return new Response('ok', { headers: cors(request) });
}
async function handleStats(request, env, url) {
  const key = env.ADMIN_KEY || env.NTFY_TOPIC;
  if (!key || url.searchParams.get('k') !== key) return json(request, { error: 'key' }, 403);
  const r = await statsStub(env).fetch('https://stats/read?days=' + (url.searchParams.get('days') || ''));
  return json(request, await r.json());
}
async function weekStats(env) {   // 주간 알림에 붙일 지난 7일 숫자
  try {
    const d = await (await statsStub(env).fetch('https://stats/read?days=7')).json();
    const sum = (p) => d.counts.filter((c) => c.ev === p || c.ev.startsWith(p + ':')).reduce((a, c) => a + c.n, 0);
    const users = d.daily.reduce((a, x) => a + x.n, 0);
    return `\n\n지난 7일 앱 사용\n열기(하루 사용자 합): ${users}\n네컷 촬영: ${sum('strip')} · 저장: ${sum('save')}\n4×6 인화용 저장: ${sum('save4x6')} · 인화 업체 누름: ${sum('print')}\n캐릭터·배경: ${sum('char')} · 저장: ${sum('char_save')}\n한 컷: ${sum('single')} · 저장: ${sum('single_save')}`;
  } catch { return ''; }
}

// ---------- 매주 TURN 사용량 보고 (ntfy 폰 알림) ----------
// 비밀값: CF_ACCOUNT_ID (계정 ID), CF_API_TOKEN (Account Analytics 읽기 전용 토큰), NTFY_TOPIC (ntfy 구독 주소 이름)
// 매주 월요일 아침 자동 (wrangler.toml의 crons). 지금 바로 시험: /report?t=<NTFY_TOPIC>
const FREE_GB = 1000, PRICE_PER_GB = 0.05;
async function turnBytes(env, from, to) {
  const query = `query($a: String!, $f: Date!, $t: Date!) { viewer { accounts(filter: { accountTag: $a }) {
    callsTurnUsageAdaptiveGroups(limit: 1, filter: { date_geq: $f, date_leq: $t }) { sum { egressBytes } } } } }`;
  const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST', headers: { Authorization: `Bearer ${env.CF_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { a: env.CF_ACCOUNT_ID, f: from, t: to } }),
  });
  const d = await r.json();
  if (d.errors && d.errors.length) throw new Error(d.errors[0].message);
  const g = d.data.viewer.accounts[0].callsTurnUsageAdaptiveGroups[0];
  return g ? g.sum.egressBytes : 0;
}
async function sendReport(env) {
  const day = (dt) => dt.toISOString().slice(0, 10);
  const now = new Date(), monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const weekAgo = new Date(now.getTime() - 7 * 864e5);
  const gb = (b) => b / 1e9, fmt = (v) => (v < 10 ? v.toFixed(2) : v.toFixed(1));
  let message, tags = 'bar_chart', priority = 3;
  try {
    const month = gb(await turnBytes(env, day(monthStart), day(now)));
    const week = gb(await turnBytes(env, day(weekAgo), day(now)));
    const pct = (month / FREE_GB) * 100, cost = Math.max(0, month - FREE_GB) * PRICE_PER_GB;
    message = `이번 달 TURN 중계: ${fmt(month)}GB / 무료 ${FREE_GB}GB (${pct.toFixed(1)}%)\n지난 7일: ${fmt(week)}GB\n예상 요금: $${cost.toFixed(2)}`;
    if (pct >= 80) { tags = 'warning'; priority = 4; message += '\n⚠️ 무료 한도의 80%를 넘었어요'; }
  } catch (e) {
    message = `사용량을 읽지 못했어요: ${String(e.message || e).slice(0, 160)}`; tags = 'x';
  }
  message += await weekStats(env);
  await fetch('https://ntfy.sh/', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic: env.NTFY_TOPIC, title: '포즈팝 주간 사용량', message, tags: [tags], priority }),
  });
  return message;
}

export default {
  async scheduled(event, env, ctx) {
    if (env.NTFY_TOPIC) ctx.waitUntil(sendReport(env));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/report') {   // 지금 바로 보내 보기 (구독 주소 이름을 아는 사람만)
      if (!env.NTFY_TOPIC || url.searchParams.get('t') !== env.NTFY_TOPIC) return new Response('no', { status: 403 });
      if (!env.CF_API_TOKEN || !env.CF_ACCOUNT_ID) return new Response('CF_API_TOKEN / CF_ACCOUNT_ID missing', { status: 503 });
      return new Response('보냈어요:\n' + (await sendReport(env)), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    if (url.pathname === '/turn') return handleTurn(request, env);
    if (url.pathname === '/stat') return handleStat(request, env);
    if (url.pathname === '/stats') return handleStats(request, env, url);
    const pm = url.pathname.match(/^\/print\/(check|product|stores|upload|order|status)$/);
    if (pm) return handlePrint(request, env, pm[1]);
    const m = url.pathname.match(/^\/room\/([A-Z0-9]{4,12})$/);
    if (!m) return new Response('PosePop relay is running.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
    return stub.fetch(request);
  },
};
