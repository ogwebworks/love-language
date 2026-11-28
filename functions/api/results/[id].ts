/** GET /api/results/:id → scores */
import { bad, getResult, json, type Env } from '../../_lib';

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const r = await getResult(env, String(params.id));
  if (!r) return bad('not found', 404);
  return json({ overall: r.overall, receiving: r.receiving, giving: r.giving }, 200, { 'cache-control': 'public, max-age=300' });
};
