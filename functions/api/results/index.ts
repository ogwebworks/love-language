/** POST /api/results  { answers } → { id }   (stores only the 15 computed scores) */
import { score, isComplete, type Answers } from '../../../src/lib/scoring';
import { bad, json, readBody, sameOrigin, uniqueId, RESULT_TTL, type Env } from '../../_lib';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!sameOrigin(request)) return bad('forbidden', 403);
  const body = await readBody<{ answers?: Answers }>(request);
  if (!body?.answers || !isComplete(body.answers)) return bad('invalid answers');
  const r = score(body.answers);
  const id = await uniqueId(env, 'r');
  await env.LLL_KV.put(`r:${id}`, JSON.stringify({ v: 1, overall: r.overall, receiving: r.receiving, giving: r.giving, t: Date.now() }), { expirationTtl: RESULT_TTL });
  return json({ id }, 201);
};
