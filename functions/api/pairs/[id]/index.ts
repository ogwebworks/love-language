/** GET /api/pairs/:id → { a: scores|null, b: scores|null } */
import { ID_PATTERN } from '../../../../src/lib/scoring';
import { bad, getResult, json, type Env } from '../../../_lib';

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const id = String(params.id);
  if (!ID_PATTERN.test(id)) return bad('not found', 404);
  const pair = await env.LLL_KV.get<{ a: string; b: string | null }>(`p:${id}`, 'json');
  if (!pair) return bad('not found', 404);
  const [a, b] = await Promise.all([getResult(env, pair.a), pair.b ? getResult(env, pair.b) : null]);
  const pick = (r: typeof a) => (r ? { overall: r.overall, receiving: r.receiving, giving: r.giving } : null);
  return json({ a: pick(a), b: pick(b) });
};
