// Card night relay. Passes messages between the host of a table and the guests.
// It keeps no game data. The only thing stored is the host's key, so the host can come back after a drop.
//
//   wss://<relay>/v1/<CODE>?as=host&key=<secret>     wss://<relay>/v1/<CODE>?as=guest
//
// Host frames:   in  "<id>+" guest arrived   "<id>-" guest left   "<id>|<text>" from a guest
//                out "<id>|<text>" to a guest   "<id>!" drop a guest   "x" close the table
// Guest frames:  plain text both ways.   "ping" is answered with "pong" for everyone.
// Before the relay closes a line it sends "!<code>", because a close alone can take seconds to arrive.
import { DurableObject } from 'cloudflare:workers';

const PAGES = new Set(['https://guest0070.github.io', 'http://tauri.localhost', 'https://tauri.localhost']);
const GUESTS = 12, BIG = 65536, PER_SECOND = 60, KEEP = 5 * 60 * 1000;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = /^\/v1\/([A-HJ-NP-Z2-9]{6})$/.exec(url.pathname);
    if (url.pathname === '/') return new Response('Card night relay is running.\n');
    if (!m) return new Response('Not found\n', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket only\n', { status: 426 });
    const from = req.headers.get('Origin') || '';
    if (!PAGES.has(from) && from !== env.EXTRA_ORIGIN) return new Response('Not allowed\n', { status: 403 });
    return env.TABLE.get(env.TABLE.idFromName(m[1])).fetch(req);
  }
};

export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rate = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  host() { return this.ctx.getWebSockets('host').find(w => w.readyState === 1 && !w.deserializeAttachment()?.off); }
  guests() { return this.ctx.getWebSockets('guest').filter(w => w.readyState === 1 && !w.deserializeAttachment()?.off); }
  shut(ws, code, why) {
    const a = ws.deserializeAttachment() || {};
    ws.serializeAttachment({ ...a, off: true });
    this.rate.delete(ws);
    try { ws.send('!' + code); ws.close(code, why); } catch {}
  }
  async fetch(req) {
    const q = new URL(req.url).searchParams, { 0: client, 1: ws } = new WebSocketPair();
    const refuse = (code, why) => { ws.accept(); ws.send('!' + code); ws.close(code, why); return new Response(null, { status: 101, webSocket: client }); };
    const key = await this.ctx.storage.get('key');
    if (q.get('as') === 'host') {
      const mine = q.get('key') || '';
      if (!/^[A-Z0-9]{24}$/.test(mine)) return refuse(4400, 'key');
      if (key && key !== mine) return refuse(4403, 'taken');
      await this.ctx.storage.put('key', mine);
      await this.ctx.storage.deleteAlarm();
      for (const w of this.ctx.getWebSockets('host')) this.shut(w, 4410, 'again');
      for (const w of this.guests()) this.shut(w, 4410, 'again');
      this.ctx.acceptWebSocket(ws, ['host']);
      ws.serializeAttachment({ host: true });
      ws.send('ok');
    } else {
      const host = this.host();
      if (!host) return key ? refuse(4409, 'wait') : refuse(4404, 'code');
      if (this.guests().length >= GUESTS) return refuse(4429, 'full');
      const id = crypto.randomUUID().slice(0, 8);
      this.ctx.acceptWebSocket(ws, ['guest', 'g:' + id]);
      ws.serializeAttachment({ id });
      host.send(id + '+');
      ws.send('ok');
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  flood(ws, most) {
    const now = Date.now(), r = this.rate.get(ws) || { at: now, n: 0 };
    if (now - r.at > 1000) { r.at = now; r.n = 0; }
    r.n++; this.rate.set(ws, r);
    return r.n > most;
  }
  webSocketMessage(ws, s) {
    const a = ws.deserializeAttachment() || {};
    if (a.off) return;
    if (typeof s !== 'string' || s.length > BIG || this.flood(ws, a.host ? PER_SECOND * GUESTS : PER_SECOND)) { this.shut(ws, 4413, 'too much'); return this.left(a); }
    if (!a.host) { this.host()?.send(a.id + '|' + s); return; }
    if (s === 'x') return this.end();
    const to = this.ctx.getWebSockets('g:' + s.slice(0, 8)).find(w => w.readyState === 1 && !w.deserializeAttachment()?.off);
    if (!to) return;
    if (s[8] === '|') to.send(s.slice(9));
    else if (s[8] === '!') this.shut(to, 4410, 'dropped');
  }
  async left(a) {
    if (!a.host) { this.host()?.send(a.id + '-'); return; }
    if (this.host()) return;
    for (const w of this.guests()) this.shut(w, 4410, 'again');
    await this.ctx.storage.setAlarm(Date.now() + KEEP); // the host has this long to come back
  }
  async end() {
    for (const w of this.guests()) this.shut(w, 4410, 'closed');
    for (const w of this.ctx.getWebSockets('host')) this.shut(w, 1000, 'closed');
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
  async webSocketClose(ws) {
    const a = ws.deserializeAttachment() || {};
    if (a.off) return;
    this.shut(ws, 1000, '');
    await this.left(a);
  }
  webSocketError(ws) { return this.webSocketClose(ws); }
  async alarm() { if (!this.host()) await this.ctx.storage.deleteAll(); }
}
