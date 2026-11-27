export async function onRequestGet({ env }) {
  const row = await env.tspdt_users.prepare('SELECT 1 AS ok').first();
  return new Response(JSON.stringify({ ok: !!(row && row.ok === 1) }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
