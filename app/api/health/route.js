import { route, preflight } from '@/lib/http';
import { store } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const OPTIONS = preflight;
export const GET = route(async () => ({
  ok: true,
  storage: store.usingRedis ? 'redis' : 'memory (dev only)',
  time: Date.now(),
}));
