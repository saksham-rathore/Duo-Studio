// Tiny key-value layer. Uses Upstash Redis (free tier) when configured,
// otherwise an in-memory Map (fine for local dev, NOT for production on Vercel).
import { Redis } from "@upstash/redis";

const hasRedis = !!(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);
const redis = hasRedis
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
      automaticDeserialization: false,
    })
  : null;

const mem = globalThis.__duoMem || (globalThis.__duoMem = new Map());
const alive = (key) => {
  const e = mem.get(key);
  if (!e) return null;
  if (e.exp && e.exp < Date.now()) {
    mem.delete(key);
    return null;
  }
  return e;
};

export const store = {
  usingRedis: hasRedis,

  async get(key) {
    if (redis) {
      const v = await redis.get(key);
      return v == null ? null : JSON.parse(v);
    }
    const e = alive(key);
    return e ? JSON.parse(e.v) : null;
  },

  async set(key, value, ttl) {
    const s = JSON.stringify(value);
    if (redis) {
      await redis.set(key, s, { ex: ttl });
      return;
    }
    mem.set(key, { v: s, exp: Date.now() + ttl * 1000 });
  },

  // Set only if the key does not exist. Returns true when it was created.
  async setnx(key, value, ttl) {
    const s = JSON.stringify(value);
    if (redis) return (await redis.set(key, s, { nx: true, ex: ttl })) === "OK";
    if (alive(key)) return false;
    mem.set(key, { v: s, exp: Date.now() + ttl * 1000 });
    return true;
  },

  async del(key) {
    if (redis) await redis.del(key);
    else mem.delete(key);
  },

  async incr(key, ttl) {
    if (redis) {
      const n = await redis.incr(key);
      if (n === 1) await redis.expire(key, ttl);
      return n;
    }
    const e = alive(key);
    const n = (e ? e.v : 0) + 1;
    mem.set(key, { v: n, exp: e ? e.exp : Date.now() + ttl * 1000 });
    return n;
  },

  // Append to a list. Returns the new length.
  async push(key, value, ttl) {
    const s = JSON.stringify(value);
    if (redis) {
      const n = await redis.rpush(key, s);
      await redis.expire(key, ttl);
      return n;
    }
    const e = alive(key) || { v: [], exp: 0 };
    e.v.push(s);
    e.exp = Date.now() + ttl * 1000;
    mem.set(key, e);
    return e.v.length;
  },

  // Items from index `from` to the end.
  async range(key, from) {
    if (redis)
      return (await redis.lrange(key, from, -1)).map((x) => JSON.parse(x));
    const e = alive(key);
    return e ? e.v.slice(from).map((x) => JSON.parse(x)) : [];
  },
};
