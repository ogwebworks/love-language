/** POST /api/pairs  { resultId } → { id }   (a couples invite; stores two result IDs, nothing personal) */
import { ID_PATTERN } from '../../../src/lib/scoring';
import { bad, getResult, json, readBody, sameOrigin, uniqueId, PAIR_TTL, type Env } from '../../_lib';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!sameOrigin(request)) return bad('forbidden', 403);
  const body = await readBody<{ resultId?: string }>(request);
  const rid = body?.resultId;
  if (!rid || !ID_PATTERN.test(rid) || !(await getResult(env, rid))) return bad('invalid result');
  const id = await uniqueId(env, 'p');
  await env.LLL_KV.put(`p:${id}`, JSON.stringify({ a: rid, b: null, t: Date.now() }), { expirationTtl: PAIR_TTL });
  return json({ id }, 201);
};
