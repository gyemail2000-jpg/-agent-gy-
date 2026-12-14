// Shared request quota for every agent provider, so switching providers cannot bypass the limits.
// One atomic INSERT ... SELECT enforces the daily, hourly and burst quotas under concurrent requests.
export async function reserveQuota(env, user, daily) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user));
  const userHash = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
  const now = Date.now(), day = new Date(now).toISOString().slice(0, 10);
  const cap = Math.max(1, Math.min(1000, Number(daily) || 100));
  const result = await env.DB.prepare(`INSERT INTO agent_requests(id,user_hash,created_at,day)
    SELECT ?,?,?,? WHERE (SELECT count(*) FROM agent_requests WHERE day=?) < ?
    AND (SELECT count(*) FROM agent_requests WHERE user_hash=? AND created_at>?) < 20
    AND (SELECT count(*) FROM agent_requests WHERE user_hash=? AND created_at>?) = 0`)
    .bind(crypto.randomUUID(), userHash, now, day, day, cap, userHash, now - 3600000, userHash, now - 3000).run();
  return !!result.meta?.changes;
}
