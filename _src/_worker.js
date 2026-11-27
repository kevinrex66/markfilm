const SESSION_COOKIE = 'wl_session';
const SESSION_MS = 30 * 24 * 3600 * 1000;
const PEBBLE_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...PEBBLE_HEADERS, ...extra } });

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

async function sha256hex(text) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}

function timingEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function sameOrigin(request, url) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try { return new URL(origin).host === url.host; } catch (e) { return false; }
}

async function currentUser(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256hex(token);
  const row = await env.tspdt_users
    .prepare('SELECT u.id, u.username, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?')
    .bind(tokenHash).first();
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    await env.tspdt_users.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }
  return { id: row.id, username: row.username };
}

async function createSession(env, userId, request) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256hex(token);
  const now = Date.now();
  const ua = (request && request.headers.get('User-Agent') || '').slice(0, 200);
  const ipHash = await sha256hex(clientIp(request || { headers: { get: () => '' } }));
  await env.tspdt_users.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, last_seen_at, ua, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(tokenHash, userId, now, now + SESSION_MS, now, ua, ipHash).run();
  await env.tspdt_users.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now).run();
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${SESSION_MS / 1000}; HttpOnly; Secure; SameSite=Lax`;
}

const USER_RE = /^[\p{L}\p{N}_-]{2,20}$/u;
const VERIFIER_RE = /^[A-Za-z0-9+/]{43}=?$/;
const SID_RE = /^\d{1,12}$/;
const UID_RE = /^[A-Za-z0-9._-]{1,40}$/;

const DOUBAN_PAGE_SIZE = 15;
const DOUBAN_MAX_START = 4500;
const IMPORT_MAX_SIDS = 1000;
const DOUBAN_HEADERS = {
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'referer': 'https://movie.douban.com/',
  'accept': 'text/html,application/xhtml+xml',
  'accept-language': 'zh-CN,zh;q=0.9',
};

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown';
}

async function throttleCheck(env, key) {
  const row = await env.tspdt_users.prepare('SELECT fails, window_start FROM auth_throttle WHERE k = ?').bind(key).first();
  if (!row) return 0;
  if (Date.now() - row.window_start > 10 * 60 * 1000) return 0;
  return row.fails || 0;
}

async function throttleFail(env, key) {
  const now = Date.now();
  await env.tspdt_users.prepare(
    'INSERT INTO auth_throttle (k, fails, window_start) VALUES (?, 1, ?) ' +
    'ON CONFLICT(k) DO UPDATE SET fails = CASE WHEN ? - window_start > 600000 THEN 1 ELSE fails + 1 END, ' +
    'window_start = CASE WHEN ? - window_start > 600000 THEN ? ELSE window_start END'
  ).bind(key, now, now, now, now).run();
}

async function throttleClear(env, key) {
  await env.tspdt_users.prepare('DELETE FROM auth_throttle WHERE k = ?').bind(key).run();
}

async function readJson(request) {
  const type = request.headers.get('content-type') || '';
  if (!type.includes('application/json')) return null;
  try { return await request.json(); } catch (e) { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path.startsWith('/api/')) {
        if (request.method !== 'GET' && request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
        if (request.method === 'POST' && !sameOrigin(request, url)) return json({ error: 'bad_origin' }, 403);

        if (path === '/api/health' && request.method === 'GET') {
          const row = await env.tspdt_users.prepare('SELECT 1 AS ok').first();
          return json({ ok: !!(row && row.ok === 1) });
        }

        if (path === '/api/register' && request.method === 'POST') {
          if (!env.AUTH_PEPPER) return json({ error: 'server_not_configured' }, 500);
          const body = await readJson(request);
          if (!body) return json({ error: 'bad_json' }, 400);
          const username = String(body.username || '').trim();
          const verifier = String(body.verifier || '');
          const iterations = Number(body.iterations || 0);
          if (!USER_RE.test(username)) return json({ error: '用户名需为 2–20 位字母、数字、下划线、短横线或中文' }, 400);
          if (!VERIFIER_RE.test(verifier)) return json({ error: '客户端密码校验值无效' }, 400);
          if (!(iterations >= 100000 && iterations <= 2000000)) return json({ error: 'invalid_iterations' }, 400);
          const lc = username.toLowerCase();
          const verifierHash = await hmacHex(env.AUTH_PEPPER, 'v1:' + verifier);
          const now = Date.now();
          let userId;
          try {
            const res = await env.tspdt_users
              .prepare('INSERT INTO users (username, username_lc, verifier_hash, kdf_iterations, display_name, created_at, updated_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
              .bind(username, lc, verifierHash, Math.round(iterations), username, now, now, now).run();
            userId = res.meta.last_row_id;
          } catch (e) {
            if (String(e.message || e).toLowerCase().includes('unique')) return json({ error: '该用户名已被注册' }, 409);
            throw e;
          }
          const cookie = await createSession(env, userId, request);
          return json({ user: { username }, marks: [] }, 200, { 'Set-Cookie': cookie });
        }

        if (path === '/api/login' && request.method === 'POST') {
          if (!env.AUTH_PEPPER) return json({ error: 'server_not_configured' }, 500);
          const body = await readJson(request);
          if (!body) return json({ error: 'bad_json' }, 400);
          const username = String(body.username || '').trim();
          const verifier = String(body.verifier || '');
          if (!USER_RE.test(username) || !VERIFIER_RE.test(verifier)) return json({ error: '用户名或密码不正确' }, 401);
          const lc = username.toLowerCase();
          const throttleKey = clientIp(request) + ':' + lc;
          const fails = await throttleCheck(env, throttleKey);
          if (fails >= 10) return json({ error: '尝试次数过多，请 10 分钟后再试' }, 429);
          const user = await env.tspdt_users
            .prepare('SELECT id, username, verifier_hash FROM users WHERE username_lc = ?')
            .bind(lc).first();
          const expected = user ? user.verifier_hash : await hmacHex(env.AUTH_PEPPER, 'v1:missing');
          const given = await hmacHex(env.AUTH_PEPPER, 'v1:' + verifier);
          if (!user || !timingEqual(given, expected)) {
            await throttleFail(env, throttleKey);
            await sleep(400);
            return json({ error: '用户名或密码不正确' }, 401);
          }
          await throttleClear(env, throttleKey);
          await env.tspdt_users.prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?')
            .bind(Date.now(), Date.now(), user.id).run();
          const cookie = await createSession(env, user.id, request);
          const marks = await env.tspdt_users.prepare(
            'SELECT m.douban_id AS sid FROM marks mk JOIN movies m ON m.id = mk.movie_id WHERE mk.user_id = ? AND mk.status = ?'
          ).bind(user.id, 'watched').all();
          return json({ user: { username: user.username }, marks: (marks.results || []).map(r => r.sid) }, 200, { 'Set-Cookie': cookie });
        }

        if (path === '/api/logout' && request.method === 'POST') {
          const token = getCookie(request, SESSION_COOKIE);
          if (token) {
            await env.tspdt_users.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256hex(token)).run();
          }
          return json({ ok: true }, 200, { 'Set-Cookie': `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
        }

        if (path === '/api/catalogs' && request.method === 'GET') {
          const rows = await env.tspdt_users.prepare(
            'SELECT c.slug, c.title, c.description, c.source, c.source_id, COUNT(ci.movie_id) AS count ' +
            'FROM catalogs c LEFT JOIN catalog_items ci ON ci.catalog_id = c.id ' +
            'WHERE c.is_public = 1 GROUP BY c.id ORDER BY c.id'
          ).all();
          return json({ catalogs: rows.results || [] });
        }

        if (path === '/api/me' && request.method === 'GET') {
          const user = await currentUser(request, env);
          if (!user) return json({ user: null }, 401);
          const marks = await env.tspdt_users.prepare(
            'SELECT m.douban_id AS sid FROM marks mk JOIN movies m ON m.id = mk.movie_id WHERE mk.user_id = ? AND mk.status = ?'
          ).bind(user.id, 'watched').all();
          return json({ user: { username: user.username }, marks: (marks.results || []).map(r => r.sid) });
        }

        if (path === '/api/marks' && request.method === 'POST') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const body = await readJson(request);
          if (!body) return json({ error: 'bad_json' }, 400);
          const sid = String(body.sid || '');
          const watched = !!body.watched;
          if (!SID_RE.test(sid)) return json({ error: 'invalid_sid' }, 400);
          const movie = await env.tspdt_users.prepare('SELECT id FROM movies WHERE douban_id = ?').bind(sid).first();
          if (!movie) return json({ error: 'movie_not_found' }, 404);
          const now = Date.now();
          if (watched) {
            await env.tspdt_users.prepare(
              'INSERT INTO marks (user_id, movie_id, status, watched_at, created_at, updated_at) VALUES (?, ?, \'watched\', ?, ?, ?) ' +
              'ON CONFLICT(user_id, movie_id) DO UPDATE SET status = \'watched\', watched_at = COALESCE(marks.watched_at, excluded.watched_at), updated_at = excluded.updated_at'
            ).bind(user.id, movie.id, now, now, now).run();
          } else {
            await env.tspdt_users.prepare('DELETE FROM marks WHERE user_id = ? AND movie_id = ?').bind(user.id, movie.id).run();
          }
          const cnt = await env.tspdt_users.prepare("SELECT COUNT(*) AS n FROM marks WHERE user_id = ? AND status = 'watched'")
            .bind(user.id).first();
          return json({ ok: true, count: (cnt && cnt.n) || 0 });
        }

        if (path === '/api/marks/import' && request.method === 'POST') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const body = await readJson(request);
          if (!body) return json({ error: 'bad_json' }, 400);
          const raw = Array.isArray(body.sids) ? body.sids : [];
          const sids = [...new Set(raw.map(s => String(s)).filter(s => SID_RE.test(s)))];
          if (!sids.length) return json({ error: '没有可导入的影片' }, 400);
          if (sids.length > IMPORT_MAX_SIDS) return json({ error: '单次最多导入 ' + IMPORT_MAX_SIDS + ' 部' }, 400);
          const now = Date.now();
          await env.tspdt_users.prepare(
            'INSERT INTO marks (user_id, movie_id, status, watched_at, created_at, updated_at) ' +
            'SELECT ?, m.id, \'watched\', ?, ?, ? FROM movies m JOIN json_each(?) j ON j.value = m.douban_id WHERE 1 ' +
            'ON CONFLICT(user_id, movie_id) DO UPDATE SET status = \'watched\', watched_at = COALESCE(marks.watched_at, excluded.watched_at), updated_at = excluded.updated_at'
          ).bind(user.id, now, now, now, JSON.stringify(sids)).run();
          const cnt = await env.tspdt_users.prepare("SELECT COUNT(*) AS n FROM marks WHERE user_id = ? AND status = 'watched'")
            .bind(user.id).first();
          return json({ ok: true, count: (cnt && cnt.n) || 0 });
        }

        if (path === '/api/import/douban' && request.method === 'GET') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const uid = String(url.searchParams.get('uid') || '').trim();
          const start = Number(url.searchParams.get('start') || 0);
          if (!UID_RE.test(uid)) return json({ error: '豆瓣 ID 格式不正确' }, 400);
          if (!(Number.isInteger(start) && start >= 0 && start <= DOUBAN_MAX_START && start % DOUBAN_PAGE_SIZE === 0)) {
            return json({ error: 'invalid_start' }, 400);
          }
          let res;
          try {
            res = await fetch(
              'https://movie.douban.com/people/' + uid + '/collect?start=' + start + '&sort=time&rating=all&filter=all&mode=grid',
              { headers: DOUBAN_HEADERS, redirect: 'follow' }
            );
          } catch (e) {
            return json({ error: '读取豆瓣失败，请稍后重试' }, 502);
          }
          if (!String(res.url || '').startsWith('https://movie.douban.com/')) {
            return json({ error: '豆瓣要求安全验证，请稍后再试' }, 502);
          }
          if (res.status === 404) return json({ error: '没有找到这个豆瓣用户' }, 404);
          if (res.status === 403) return json({ error: '该用户的收藏不公开，无法读取' }, 403);
          if (res.status !== 200) return json({ error: '豆瓣暂时不可用，请稍后重试' }, 502);
          const page = await res.text();
          if (page.includes('没有权限') || page.includes('仅自己可见')) {
            return json({ error: '该用户的收藏不公开，无法读取' }, 403);
          }
          const sids = [...new Set(Array.from(page.matchAll(/subject\/(\d+)/g), m => m[1]))];
          const totalMatch = page.match(/看过的影视\((\d+)\)/);
          const total = totalMatch ? Number(totalMatch[1]) : null;
          if (!sids.length && total && start + DOUBAN_PAGE_SIZE <= total) {
            return json({ error: '豆瓣返回了异常页面，请稍后重试' }, 502);
          }
          let matched = [];
          if (sids.length) {
            const rows = await env.tspdt_users.prepare(
              'SELECT douban_id FROM movies WHERE douban_id IN (' + sids.map(() => '?').join(',') + ')'
            ).bind(...sids).all();
            matched = (rows.results || []).map(r => r.douban_id);
          }
          return json({ matched, scanned: sids.length, total, done: sids.length === 0, next: start + DOUBAN_PAGE_SIZE });
        }

        return json({ error: 'not_found' }, 404);
      }
    } catch (e) {
      return json({ error: 'server_error' }, 500);
    }

    return env.ASSETS.fetch(request);
  },
};