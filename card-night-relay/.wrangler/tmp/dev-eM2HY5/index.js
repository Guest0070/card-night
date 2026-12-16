var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
import { DurableObject } from "cloudflare:workers";
var PAGES = /* @__PURE__ */ new Set(["https://guest0070.github.io", "http://tauri.localhost", "https://tauri.localhost"]);
var GUESTS = 12;
var BIG = 65536;
var PER_SECOND = 60;
var KEEP = 5 * 60 * 1e3;
var src_default = {
  async fetch(req, env) {
    const url = new URL(req.url), m = /^\/v1\/([A-HJ-NP-Z2-9]{6})$/.exec(url.pathname);
    if (url.pathname === "/") return new Response("Card night relay is running.\n");
    if (!m) return new Response("Not found\n", { status: 404 });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("WebSocket only\n", { status: 426 });
    const from = req.headers.get("Origin") || "";
    if (!PAGES.has(from) && from !== env.EXTRA_ORIGIN) return new Response("Not allowed\n", { status: 403 });
    return env.TABLE.get(env.TABLE.idFromName(m[1])).fetch(req);
  }
};
var Table = class extends DurableObject {
  static {
    __name(this, "Table");
  }
  constructor(ctx, env) {
    super(ctx, env);
    this.rate = /* @__PURE__ */ new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  host() {
    return this.ctx.getWebSockets("host").find((w) => w.readyState === 1 && !w.deserializeAttachment()?.off);
  }
  guests() {
    return this.ctx.getWebSockets("guest").filter((w) => w.readyState === 1 && !w.deserializeAttachment()?.off);
  }
  shut(ws, code, why) {
    const a = ws.deserializeAttachment() || {};
    ws.serializeAttachment({ ...a, off: true });
    this.rate.delete(ws);
    try {
      ws.send("!" + code);
      ws.close(code, why);
    } catch {
    }
  }
  async fetch(req) {
    const q = new URL(req.url).searchParams, { 0: client, 1: ws } = new WebSocketPair();
    const refuse = /* @__PURE__ */ __name((code, why) => {
      ws.accept();
      ws.send("!" + code);
      ws.close(code, why);
      return new Response(null, { status: 101, webSocket: client });
    }, "refuse");
    const key = await this.ctx.storage.get("key");
    if (q.get("as") === "host") {
      const mine = q.get("key") || "";
      if (!/^[A-Z0-9]{24}$/.test(mine)) return refuse(4400, "key");
      if (key && key !== mine) return refuse(4403, "taken");
      await this.ctx.storage.put("key", mine);
      await this.ctx.storage.deleteAlarm();
      for (const w of this.ctx.getWebSockets("host")) this.shut(w, 4410, "again");
      for (const w of this.guests()) this.shut(w, 4410, "again");
      this.ctx.acceptWebSocket(ws, ["host"]);
      ws.serializeAttachment({ host: true });
      ws.send("ok");
    } else {
      const host = this.host();
      if (!host) return key ? refuse(4409, "wait") : refuse(4404, "code");
      if (this.guests().length >= GUESTS) return refuse(4429, "full");
      const id = crypto.randomUUID().slice(0, 8);
      this.ctx.acceptWebSocket(ws, ["guest", "g:" + id]);
      ws.serializeAttachment({ id });
      host.send(id + "+");
      ws.send("ok");
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  flood(ws, most) {
    const now = Date.now(), r = this.rate.get(ws) || { at: now, n: 0 };
    if (now - r.at > 1e3) {
      r.at = now;
      r.n = 0;
    }
    r.n++;
    this.rate.set(ws, r);
    return r.n > most;
  }
  webSocketMessage(ws, s) {
    const a = ws.deserializeAttachment() || {};
    if (a.off) return;
    if (typeof s !== "string" || s.length > BIG || this.flood(ws, a.host ? PER_SECOND * GUESTS : PER_SECOND)) {
      this.shut(ws, 4413, "too much");
      return this.left(a);
    }
    if (!a.host) {
      this.host()?.send(a.id + "|" + s);
      return;
    }
    if (s === "x") return this.end();
    const to = this.ctx.getWebSockets("g:" + s.slice(0, 8)).find((w) => w.readyState === 1 && !w.deserializeAttachment()?.off);
    if (!to) return;
    if (s[8] === "|") to.send(s.slice(9));
    else if (s[8] === "!") this.shut(to, 4410, "dropped");
  }
  async left(a) {
    if (!a.host) {
      this.host()?.send(a.id + "-");
      return;
    }
    if (this.host()) return;
    for (const w of this.guests()) this.shut(w, 4410, "again");
    await this.ctx.storage.setAlarm(Date.now() + KEEP);
  }
  async end() {
    for (const w of this.guests()) this.shut(w, 4410, "closed");
    for (const w of this.ctx.getWebSockets("host")) this.shut(w, 1e3, "closed");
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
  async webSocketClose(ws) {
    const a = ws.deserializeAttachment() || {};
    if (a.off) return;
    this.shut(ws, 1e3, "");
    await this.left(a);
  }
  webSocketError(ws) {
    return this.webSocketClose(ws);
  }
  async alarm() {
    if (!this.host()) await this.ctx.storage.deleteAll();
  }
};

// ../../relay/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../relay/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-4SyXYS/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../../relay/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-4SyXYS/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  Table,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
