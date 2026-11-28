/** POST /api/pairs/:id/join  { resultId } → { ok }   (first partner to join wins; can't join your own invite) */
import { ID_PATTERN } from '../../../../src/lib/scoring';
import { bad, getResult, json, readBody, sameOrigin, PAIR_TTL, type Env } from '../../../_lib';

export const onRequestPost: PagesFunction<Env> = async ({ request, params, env }) => {
  if (!sameOrigin(request)) return bad('forbidden', 403);
  const id = String(params.id);
  if (!ID_PATTERN.test(id)) return bad('not found', 404);
  const body = await readBody<{ resultId?: string }>(request);
  const rid = body?.resultId;
  if (!rid || !ID_PATTERN.test(rid) || !(await getResult(env, rid))) return bad('invalid result');
  const pair = await env.LLL_KV.get<{ a: string; b: string | null; t: number }>(`p:${id}`, 'json');
  if (!pair) return bad('not found', 404);
  if (pair.a === rid) return bad('cannot join own invite', 409);
  if (pair.b && pair.b !== rid) return bad('already complete', 409);
  pair.b = rid;
  await env.LLL_KV.put(`p:${id}`, JSON.stringify(pair), { expirationTtl: PAIR_TTL });
  return json({ ok: true });
};
