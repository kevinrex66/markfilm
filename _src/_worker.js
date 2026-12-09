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

const USER_RE = /^[\p{L}\p{N}_-]{2,20}$/u;   /* 存量用户名（含历史非 ASCII），用于登录与读取 */
const USER_REG_RE = /^[A-Za-z0-9_-]{2,20}$/;   /* 新注册用户名只允许 ASCII，中文用于昵称 */
const VERIFIER_RE = /^[A-Za-z0-9+/]{43}=?$/;
const SID_RE = /^\d{1,12}$/;
const UID_RE = /^[A-Za-z0-9._-]{1,40}$/;
const USER_PATH_RE = /^\/api\/users\/([^/]+)(\/avatar)?$/;
const USER_FOLLOW_RE = /^\/api\/users\/([^/]+)\/follow$/;
const USER_REL_RE = /^\/api\/users\/([^/]+)\/(following|followers)$/;
const FOLLOW_LIST_MAX = 200;
const FEED_PAGE_SIZE = 20;
const FEED_CURSOR_RE = /^(\d{1,16})_(\d{1,16})$/;
const USER_SEARCH_MAX = 20;
const USER_SEARCH_Q_MAX = 40;
const AVATAR_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
const AVATAR_MAX_BYTES = 100 * 1024;
const DISPLAY_NAME_MAX = 20;
const BIO_MAX = 140;

const DOUBAN_PAGE_SIZE = 30;
const DOUBAN_MAX_START = 4500;
const IMPORT_MAX_SIDS = 1000;
const MIN_WATCH_AT = Date.UTC(1980, 0, 1);
const MARK_VISIBILITIES = ['public', 'followers', 'private'];
const DOUBAN_HEADERS = {
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'referer': 'https://movie.douban.com/',
  'accept': 'text/html,application/xhtml+xml',
  'accept-language': 'zh-CN,zh;q=0.9',
};

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown';
}

function cleanDoubanText(html, max) {
  const text = String(html)
    .replace(/<span class="pl">[\s\S]*?<\/span>/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (m, n) => {
      const c = Number(n);
      return Number.isFinite(c) && c > 0 && c < 0x110000 ? String.fromCodePoint(c) : m;
    })
    .replace(/\s+/g, ' ')
    .trim();
  return text ? text.slice(0, max) : null;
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

/* 头像以 data URL 存在 users.avatar_url：存时校验前缀/类型/解码体积，取时再验一次 */
function parseAvatarDataUrl(value) {
  if (typeof value === 'string' && value.length > 140000) return { error: '头像需压缩到 100KB 以内' };
  const m = typeof value === 'string' ? AVATAR_RE.exec(value) : null;
  if (!m) return { error: '头像仅支持 JPEG / PNG / WebP' };
  let bin;
  try { bin = atob(m[2]); } catch (e) { return { error: '头像数据无效' }; }
  if (bin.length > AVATAR_MAX_BYTES) return { error: '头像需压缩到 100KB 以内' };
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const mime = m[1];
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isWebp = bytes.length > 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  const ok = mime === 'image/jpeg' ? isJpeg : (mime === 'image/png' ? isPng : isWebp);
  if (!ok) return { error: '头像文件与格式不符' };
  return { data: m[0], mime, bytes };
}

/* 记录可见性共享谓词：本人全见；公开所有人可见；仅关注者在查看者已关注主人时可见。
   返回 { sql, binds }，配合 marks 别名 mk；任何读取他人记录的通路（资料/Feed/均分/最爱/广播）
   必须复用，不得内联可见性条件。viewerId 为查看者 id（游客 null），
   viewerFollowsOwner 表示查看者是否已关注主人（本人主页可为 false，由 user_id 兜底）。 */
function visibleMarksClause(viewerId, viewerFollowsOwner) {
  if (viewerId == null) return { sql: "mk.visibility = 'public'", binds: [] };
  const sql = viewerFollowsOwner
    ? "(mk.visibility = 'public' OR mk.visibility = 'followers' OR mk.user_id = ?)"
    : "(mk.visibility = 'public' OR mk.user_id = ?)";
  return { sql, binds: [viewerId] };
}

async function watchedRows(env, userId, clause) {
  let sql = 'SELECT m.douban_id AS sid, COALESCE(mk.watched_at, mk.created_at) AS at, mk.rating AS rating, ' +
    'mk.is_favorite AS is_favorite ' +
    'FROM marks mk JOIN movies m ON m.id = mk.movie_id WHERE mk.user_id = ? AND mk.status = ?';
  const binds = [userId, 'watched'];
  if (clause && clause.sql){ sql += ' AND ' + clause.sql; binds.push(...clause.binds); }
  const rows = await env.tspdt_users.prepare(sql).bind(...binds).all();
  return rows.results || [];
}

function publicUser(row) {
  return {
    username: row.username,
    display_name: row.display_name || null,
    avatar_ver: row.avatar_url ? row.updated_at : 0,
  };
}

/* LIKE 片段匹配前转义通配符（配合 ESCAPE '\'） */
function likeEscape(text) {
  return String(text).replace(/[\\%_]/g, c => '\\' + c);
}

/* 友邻/粉丝计数与列表同一口径：只计 status='active' 的用户 */
async function followCounts(env, userId) {
  const row = await env.tspdt_users.prepare(
    "SELECT (SELECT COUNT(*) FROM follows f JOIN users u ON u.id = f.followee_id WHERE f.follower_id = ? AND u.status = 'active') AS following, " +
    "(SELECT COUNT(*) FROM follows f JOIN users u ON u.id = f.follower_id WHERE f.followee_id = ? AND u.status = 'active') AS followers"
  ).bind(userId, userId).first();
  return { following: (row && row.following) || 0, followers: (row && row.followers) || 0 };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    const LEGACY_HOST = 'tspdt-watchlist.pages.dev';
    if (url.hostname === LEGACY_HOST && request.method === 'GET'
        && !path.startsWith('/api/') && path !== '/sw.js'
        && (request.headers.get('accept') || '').includes('text/html')) {
      return Response.redirect('https://cinefold.pages.dev' + path + url.search, 301);
    }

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
          if (!USER_REG_RE.test(username)) return json({ error: '用户名需为 2–20 位英文字母、数字、下划线或短横线；中文可用于昵称' }, 400);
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
          return json({ user: { username }, marks: [], markTimes: [], ratings: [] }, 200, { 'Set-Cookie': cookie });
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
            'SELECT m.douban_id AS sid, COALESCE(mk.watched_at, mk.created_at) AS at, mk.rating AS rating ' +
            'FROM marks mk JOIN movies m ON m.id = mk.movie_id WHERE mk.user_id = ? AND mk.status = ?'
          ).bind(user.id, 'watched').all();
          const rows = marks.results || [];
          return json({
            user: { username: user.username },
            marks: rows.map(r => r.sid),
            markTimes: rows.map(r => [r.sid, r.at]),
            ratings: rows.filter(r => r.rating != null).map(r => [r.sid, r.rating]),
          }, 200, { 'Set-Cookie': cookie });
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
          const rows = await watchedRows(env, user.id);
          return json({
            user: { username: user.username },
            marks: rows.map(r => r.sid),
            markTimes: rows.map(r => [r.sid, r.at]),
            ratings: rows.filter(r => r.rating != null).map(r => [r.sid, r.rating]),
          });
        }

        const userPath = path.match(USER_PATH_RE);
        if (userPath && request.method === 'GET') {
          let username;
          try { username = decodeURIComponent(userPath[1]); } catch (e) { return json({ error: 'user_not_found' }, 404); }
          if (!USER_RE.test(username)) return json({ error: 'user_not_found' }, 404);
          const profile = await env.tspdt_users.prepare(
            'SELECT id, username, display_name, bio, avatar_url, updated_at FROM users WHERE username_lc = ? AND status = ?'
          ).bind(username.toLowerCase(), 'active').first();
          if (!profile) return json({ error: 'user_not_found' }, 404);
          if (userPath[2]) {
            const av = parseAvatarDataUrl(profile.avatar_url);
            if (!av.data) return json({ error: 'avatar_not_found' }, 404);
            return new Response(av.bytes, {
              status: 200,
              headers: {
                'content-type': av.mime,
                'content-length': String(av.bytes.length),
                'cache-control': 'public, max-age=300',
              },
            });
          }
          /* 可选会话：访客为 null，登录后告知查看者是否已关注（本人主页恒为 false） */
          const viewer = await currentUser(request, env);
          let viewerFollowing = null;
          if (viewer){
            const rel = await env.tspdt_users.prepare(
              'SELECT 1 AS ok FROM follows WHERE follower_id = ? AND followee_id = ?'
            ).bind(viewer.id, profile.id).first();
            viewerFollowing = !!rel;
          }
          const social = await followCounts(env, profile.id);
          /* 他人视角只拿可见谓词放行的记录（本人/游客/粉丝同一入口） */
          const rows = await watchedRows(env, profile.id, visibleMarksClause(viewer ? viewer.id : null, viewerFollowing === true));
          return json({
            user: {
              username: profile.username,
              display_name: profile.display_name || null,
              bio: profile.bio || null,
              avatar_ver: profile.avatar_url ? profile.updated_at : 0,
              following: social.following,
              followers: social.followers,
              viewer_following: viewerFollowing,
            },
            marks: rows.map(r => r.sid),
            markTimes: rows.map(r => [r.sid, r.at]),
            ratings: rows.filter(r => r.rating != null).map(r => [r.sid, r.rating]),
            /* 最爱：同一批可见记录里 is_favorite=1 的子集，可见性随共享谓词一并生效 */
            favorites: rows.filter(r => r.is_favorite).map(r => r.sid),
          });
        }

        if (path === '/api/users' && request.method === 'GET') {
          const q = String(url.searchParams.get('q') || '').trim();
          if (!q) return json({ users: [] });
          if ([...q].length > USER_SEARCH_Q_MAX) return json({ error: 'invalid_q' }, 400);
          const lc = q.toLowerCase();
          const pattern = '%' + likeEscape(lc) + '%';
          const namePattern = '%' + likeEscape(q) + '%';
          const prefix = likeEscape(lc) + '%';
          /* display_name 用原文匹配：SQLite LIKE 自带 ASCII 大小写折叠，非 ASCII 原样精确匹配 */
          const rows = await env.tspdt_users.prepare(
            "SELECT username, display_name, avatar_url, updated_at FROM users WHERE status = 'active' AND " +
            "(username_lc LIKE ? ESCAPE '\\' OR display_name LIKE ? ESCAPE '\\') " +
            "ORDER BY CASE WHEN username_lc LIKE ? ESCAPE '\\' THEN 0 ELSE 1 END, username_lc LIMIT " + USER_SEARCH_MAX
          ).bind(pattern, namePattern, prefix).all();
          return json({ users: (rows.results || []).map(publicUser) });
        }

        const followPath = path.match(USER_FOLLOW_RE);
        if (followPath && request.method === 'POST') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          let username;
          try { username = decodeURIComponent(followPath[1]); } catch (e) { return json({ error: 'user_not_found' }, 404); }
          if (!USER_RE.test(username)) return json({ error: 'user_not_found' }, 404);
          const body = await readJson(request);
          if (!body || typeof body.followed !== 'boolean') return json({ error: 'bad_json' }, 400);
          const target = await env.tspdt_users.prepare('SELECT id FROM users WHERE username_lc = ? AND status = ?')
            .bind(username.toLowerCase(), 'active').first();
          if (!target) return json({ error: 'user_not_found' }, 404);
          if (target.id === user.id) return json({ error: 'self_follow' }, 400);
          /* 幂等：关注 INSERT OR IGNORE、取关 DELETE，重复请求不产生重复关系 */
          if (body.followed) {
            await env.tspdt_users.prepare(
              'INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)'
            ).bind(user.id, target.id, Date.now()).run();
          } else {
            await env.tspdt_users.prepare('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?')
              .bind(user.id, target.id).run();
          }
          const social = await followCounts(env, target.id);
          return json({ ok: true, viewer_following: body.followed, following: social.following, followers: social.followers });
        }

        const relPath = path.match(USER_REL_RE);
        if (relPath && request.method === 'GET') {
          let username;
          try { username = decodeURIComponent(relPath[1]); } catch (e) { return json({ error: 'user_not_found' }, 404); }
          if (!USER_RE.test(username)) return json({ error: 'user_not_found' }, 404);
          const target = await env.tspdt_users.prepare('SELECT id FROM users WHERE username_lc = ? AND status = ?')
            .bind(username.toLowerCase(), 'active').first();
          if (!target) return json({ error: 'user_not_found' }, 404);
          const rows = relPath[2] === 'following'
            ? await env.tspdt_users.prepare(
                'SELECT u.username, u.display_name, u.avatar_url, u.updated_at FROM follows f ' +
                "JOIN users u ON u.id = f.followee_id WHERE f.follower_id = ? AND u.status = 'active' " +
                'ORDER BY f.created_at DESC, u.id DESC LIMIT ' + FOLLOW_LIST_MAX
              ).bind(target.id).all()
            : await env.tspdt_users.prepare(
                'SELECT u.username, u.display_name, u.avatar_url, u.updated_at FROM follows f ' +
                "JOIN users u ON u.id = f.follower_id WHERE f.followee_id = ? AND u.status = 'active' " +
                'ORDER BY f.created_at DESC, u.id DESC LIMIT ' + FOLLOW_LIST_MAX
              ).bind(target.id).all();
          return json({ users: (rows.results || []).map(publicUser) });
        }

        if (path === '/api/me/profile' && request.method === 'POST') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const body = await readJson(request);
          if (!body) return json({ error: 'bad_json' }, 400);
          const rawName = typeof body.display_name === 'string' ? body.display_name.trim() : '';
          const rawBio = typeof body.bio === 'string' ? body.bio.trim() : '';
          if ([...rawName].length > DISPLAY_NAME_MAX) return json({ error: '昵称最多 ' + DISPLAY_NAME_MAX + ' 个字符' }, 400);
          if ([...rawBio].length > BIO_MAX) return json({ error: '简介最多 ' + BIO_MAX + ' 个字符' }, 400);
          const displayName = rawName || null;
          const bio = rawBio.replace(/\s+/g, ' ') || null;
          await env.tspdt_users.prepare('UPDATE users SET display_name = ?, bio = ?, updated_at = ? WHERE id = ?')
            .bind(displayName, bio, Date.now(), user.id).run();
          return json({ ok: true, user: { username: user.username, display_name: displayName, bio } });
        }

        if (path === '/api/me/avatar' && request.method === 'POST') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const body = await readJson(request);
          if (!body) return json({ error: 'bad_json' }, 400);
          if (!Object.prototype.hasOwnProperty.call(body, 'data')) return json({ error: 'bad_json' }, 400);
          const now = Date.now();
          if (body.data == null) {
            await env.tspdt_users.prepare('UPDATE users SET avatar_url = NULL, updated_at = ? WHERE id = ?')
              .bind(now, user.id).run();
            return json({ ok: true, has_avatar: false, avatar_ver: 0 });
          }
          const av = parseAvatarDataUrl(body.data);
          if (av.error) return json({ error: av.error }, 400);
          await env.tspdt_users.prepare('UPDATE users SET avatar_url = ?, updated_at = ? WHERE id = ?')
            .bind(av.data, now, user.id).run();
          return json({ ok: true, has_avatar: true, avatar_ver: now });
        }

        if (path === '/api/marks' && request.method === 'GET') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const sid = String(url.searchParams.get('sid') || '');
          if (!SID_RE.test(sid)) return json({ error: 'invalid_sid' }, 400);
          const row = await env.tspdt_users.prepare(
            'SELECT mk.rating, mk.comment, mk.visibility, mk.is_favorite, COALESCE(mk.watched_at, mk.created_at) AS at ' +
            'FROM marks mk JOIN movies m ON m.id = mk.movie_id WHERE mk.user_id = ? AND mk.status = ? AND m.douban_id = ?'
          ).bind(user.id, 'watched', sid).first();
          return json({
            mark: row ? {
              watched: true, at: row.at, rating: row.rating, comment: row.comment || null,
              visibility: row.visibility || 'public', favorite: !!row.is_favorite,
            } : null,
          });
        }

        if (path === '/api/marks' && request.method === 'POST') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const body = await readJson(request);
          if (!body) return json({ error: 'bad_json' }, 400);
          const sid = String(body.sid || '');
          const watched = !!body.watched;
          const hasRating = Object.prototype.hasOwnProperty.call(body, 'rating');
          let rating = null;
          if (hasRating && body.rating != null) {
            rating = Number(body.rating);
            if (!Number.isFinite(rating) || rating < 0 || rating > 10) return json({ error: 'invalid_rating' }, 400);
            rating = Math.round(rating * 2) / 2;
          }
          const hasComment = Object.prototype.hasOwnProperty.call(body, 'comment');
          let comment = null;
          if (hasComment && body.comment != null) {
            comment = String(body.comment).replace(/\s+/g, ' ').trim().slice(0, 1000) || null;
          }
          /* 可见性可选：未携带（旧客户端）或 null 均不改变已有档位；非法档位在任何写入前拒绝 */
          const hasVisibility = Object.prototype.hasOwnProperty.call(body, 'visibility');
          let visibility = null;
          if (hasVisibility && body.visibility != null) {
            visibility = String(body.visibility);
            if (!MARK_VISIBILITIES.includes(visibility)) return json({ error: 'invalid_visibility' }, 400);
          }
          /* 喜欢可选：未携带（旧客户端/导入）或 null 均不改变原值；只接受 boolean */
          const hasFavorite = Object.prototype.hasOwnProperty.call(body, 'favorite');
          let favorite = null;
          if (hasFavorite && body.favorite != null) {
            if (typeof body.favorite !== 'boolean') return json({ error: 'invalid_favorite' }, 400);
            favorite = body.favorite;
          }
          if (!SID_RE.test(sid)) return json({ error: 'invalid_sid' }, 400);
          const movie = await env.tspdt_users.prepare('SELECT id FROM movies WHERE douban_id = ?').bind(sid).first();
          if (!movie) return json({ error: 'movie_not_found' }, 404);
          const now = Date.now();
          let removedRow = null;
          if (watched) {
            await env.tspdt_users.prepare(
              'INSERT INTO marks (user_id, movie_id, status, watched_at, created_at, updated_at) VALUES (?, ?, \'watched\', ?, ?, ?) ' +
              'ON CONFLICT(user_id, movie_id) DO UPDATE SET status = \'watched\', watched_at = COALESCE(marks.watched_at, excluded.watched_at), updated_at = excluded.updated_at'
            ).bind(user.id, movie.id, now, now, now).run();
            const sets = [], binds = [];
            if (hasRating){ sets.push('rating = ?'); binds.push(rating); }
            if (hasComment){ sets.push('comment = ?'); binds.push(comment); }
            if (visibility){ sets.push('visibility = ?'); binds.push(visibility); }
            if (favorite != null){ sets.push('is_favorite = ?'); binds.push(favorite ? 1 : 0); }
            if (sets.length){
              sets.push('updated_at = ?'); binds.push(now, user.id, movie.id);
              await env.tspdt_users.prepare('UPDATE marks SET ' + sets.join(', ') + ' WHERE user_id = ? AND movie_id = ?')
                .bind(...binds).run();
            }
          } else {
            /* 撤销时回传被删行的档位/评分/短评/喜欢，供「撤销」恢复保留原状态 */
            removedRow = await env.tspdt_users.prepare(
              'DELETE FROM marks WHERE user_id = ? AND movie_id = ? RETURNING visibility, rating, comment, is_favorite, watched_at AS at'
            ).bind(user.id, movie.id).first();
          }
          const cnt = await env.tspdt_users.prepare("SELECT COUNT(*) AS n FROM marks WHERE user_id = ? AND status = 'watched'")
            .bind(user.id).first();
          return json({
            ok: true, count: (cnt && cnt.n) || 0, rating, comment, visibility: watched ? visibility : null,
            favorite: watched ? favorite : null,
            removed: removedRow ? {
              visibility: removedRow.visibility || 'public',
              rating: removedRow.rating == null ? null : removedRow.rating,
              comment: removedRow.comment || null,
              favorite: !!removedRow.is_favorite,
              at: removedRow.at == null ? null : removedRow.at,
            } : null,
          });
        }

        if (path === '/api/marks/import' && request.method === 'POST') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const body = await readJson(request);
          if (!body) return json({ error: 'bad_json' }, 400);
          const raw = Array.isArray(body.items) ? body.items : (Array.isArray(body.sids) ? body.sids : []);
          const now = Date.now();
          const bySid = new Map();
          for (const it of raw) {
            const rec = (typeof it === 'object' && it !== null) ? it : { sid: it };
            const sid = String(rec.sid || '');
            if (!SID_RE.test(sid)) continue;
            let at = Number(rec.at);
            if (!Number.isFinite(at) || at < MIN_WATCH_AT || at > now + 864e5) at = null;
            let rating = null;
            if (rec.rating != null) {
              rating = Number(rec.rating);
              if (!Number.isFinite(rating) || rating < 0 || rating > 10) rating = null;
              else rating = Math.round(rating * 2) / 2;
            }
            let comment = typeof rec.comment === 'string'
              ? rec.comment.replace(/\s+/g, ' ').trim().slice(0, 1000) || null
              : null;
            const prev = bySid.get(sid);
            if (!prev) bySid.set(sid, { at, rating, comment });
            else {
              if (prev.at == null && at != null) prev.at = at;
              if (prev.rating == null && rating != null) prev.rating = rating;
              if (!prev.comment && comment) prev.comment = comment;
            }
          }
          const items = [...bySid.entries()].map(([sid, rec]) => ({ sid, at: rec.at, rating: rec.rating, comment: rec.comment }));
          if (!items.length) return json({ error: '没有可导入的影片' }, 400);
          if (items.length > IMPORT_MAX_SIDS) return json({ error: '单次最多导入 ' + IMPORT_MAX_SIDS + ' 部' }, 400);
          await env.tspdt_users.prepare(
            'INSERT INTO marks (user_id, movie_id, status, watched_at, rating, comment, created_at, updated_at) ' +
            'SELECT ?, m.id, \'watched\', json_extract(j.value, \'$.at\'), json_extract(j.value, \'$.rating\'), json_extract(j.value, \'$.comment\'), ?, ? ' +
            'FROM movies m JOIN json_each(?) j ON json_extract(j.value, \'$.sid\') = m.douban_id WHERE 1 ' +
            'ON CONFLICT(user_id, movie_id) DO UPDATE SET status = \'watched\', ' +
            'watched_at = COALESCE(excluded.watched_at, marks.watched_at, excluded.updated_at), ' +
            'rating = COALESCE(marks.rating, excluded.rating), ' +
            'comment = COALESCE(marks.comment, excluded.comment), ' +
            'updated_at = excluded.updated_at'
          ).bind(user.id, now, now, JSON.stringify(items)).run();
          const cnt = await env.tspdt_users.prepare("SELECT COUNT(*) AS n FROM marks WHERE user_id = ? AND status = 'watched'")
            .bind(user.id).first();
          return json({ ok: true, count: (cnt && cnt.n) || 0 });
        }

        if (path === '/api/marks/clear' && request.method === 'POST') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const res = await env.tspdt_users.prepare('DELETE FROM marks WHERE user_id = ?').bind(user.id).run();
          return json({ ok: true, count: (res.meta && res.meta.changes) || 0 });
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
              'https://movie.douban.com/people/' + uid + '/collect?start=' + start + '&sort=time&rating=all&filter=all&mode=list',
              { headers: DOUBAN_HEADERS, redirect: 'follow' }
            );
          } catch (e) {
            return json({ error: '读取豆瓜失败，请稍后重试' }, 502);
          }
          if (!String(res.url || '').startsWith('https://movie.douban.com/')) {
            return json({ error: '豆瓜要求安全验证，请稍后再试' }, 502);
          }
          if (res.status === 404) return json({ error: '没有找到这个豆瓜用户' }, 404);
          if (res.status === 403) return json({ error: '该用户的收藏不公开，无法读取' }, 403);
          if (res.status !== 200) return json({ error: '豆瓜暂时不可用，请稍后重试' }, 502);
          const page = await res.text();
          if (page.includes('没有权限') || page.includes('仅自己可见')) {
            return json({ error: '该用户的收藏不公开，无法读取' }, 403);
          }
          /* 列表模式逐条目解析：sid、看过日期、个人星级（ratingN-t / allstarN0）与短评 */
          const seen = new Map();
          for (const chunk of page.split(/<div class="item(?:[^"]*)?"/).slice(1)) {
            const sidMatch = chunk.match(/subject\/(\d+)/);
            if (!sidMatch) continue;
            const sid = sidMatch[1];
            const dateDiv = chunk.match(/<div class="date"[^>]*>([\s\S]*?)<\/div>/);
            const dateSpan = dateDiv ? null : chunk.match(/<span class="date"[^>]*>([\s\S]*?)<\/span>/);
            const dateScope = dateDiv ? dateDiv[1] : (dateSpan ? dateSpan[1] : '');
            let at = null;
            const dateMatch = dateScope.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (dateMatch) {
              const [y, m, d] = [Number(dateMatch[1]), Number(dateMatch[2]), Number(dateMatch[3])];
              const t = Date.UTC(y, m - 1, d, 12);
              if (Number.isFinite(t) && t >= MIN_WATCH_AT && t <= Date.now() + 864e5) at = t;
            }
            const starMatch = chunk.match(/class="rating([1-5])-t"/) || chunk.match(/class="allstar([1-5])0[\s"]/);
            const rating = starMatch ? Number(starMatch[1]) * 2 : null;
            const cm = chunk.match(/<div class="comment">([\s\S]*?)<\/div>/);
            const comment = cm ? cleanDoubanText(cm[1], 1000) : null;
            const prev = seen.get(sid);
            if (!prev) seen.set(sid, { at, rating, comment });
            else {
              if (prev.at == null && at != null) prev.at = at;
              if (prev.rating == null && rating != null) prev.rating = rating;
              if (!prev.comment && comment) prev.comment = comment;
            }
          }
          const items = [...seen.entries()].map(([sid, rec]) => ({ sid, at: rec.at, rating: rec.rating, comment: rec.comment }));
          const sids = items.map(x => x.sid);
          const totalMatch = page.match(/看过的影视\((\d+)\)/);
          const total = totalMatch ? Number(totalMatch[1]) : null;
          if (!sids.length && total && start + DOUBAN_PAGE_SIZE <= total) {
            return json({ error: '豆瓣返回了异常页面，请稍后重试' }, 502);
          }
          let matched = [];
          let matchedItems = [];
          if (sids.length) {
            const rows = await env.tspdt_users.prepare(
              'SELECT douban_id FROM movies WHERE douban_id IN (' + sids.map(() => '?').join(',') + ')'
            ).bind(...sids).all();
            const libSet = new Set((rows.results || []).map(r => r.douban_id));
            matched = sids.filter(s => libSet.has(s));
            matchedItems = items.filter(x => libSet.has(x.sid));
          }
          return json({
            matched, items: matchedItems,
            scanned: sids.length, total,
            done: sids.length === 0, next: start + DOUBAN_PAGE_SIZE,
          });
        }

        if (path === '/api/feed' && request.method === 'GET') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          /* 游标 <at>_<marks.rowid>：非法游标在任何查询前拒绝 */
          let cursorAt = null, cursorRowid = null;
          const rawCursor = String(url.searchParams.get('cursor') || '');
          if (rawCursor) {
            const cm = FEED_CURSOR_RE.exec(rawCursor);
            if (!cm) return json({ error: 'invalid_cursor' }, 400);
            cursorAt = Number(cm[1]);
            cursorRowid = Number(cm[2]);
          }
          /* 作者集合恒为「我 + 我关注的人」，可见性只经共享谓词（followers 分支对每个作者都成立，私密仅本人可见） */
          const clause = visibleMarksClause(user.id, true);
          const atExpr = 'COALESCE(mk.watched_at, mk.created_at)';
          let sql = 'SELECT u.username, u.display_name, u.avatar_url, u.updated_at, ' +
            'm.douban_id AS sid, ' + atExpr + ' AS at, mk.rowid AS rid, mk.rating AS rating ' +
            "FROM marks mk JOIN movies m ON m.id = mk.movie_id JOIN users u ON u.id = mk.user_id AND u.status = 'active' " +
            "WHERE mk.status = 'watched' " +
            'AND (mk.user_id = ? OR mk.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)) ' +
            'AND ' + clause.sql;
          const binds = [user.id, user.id, ...clause.binds];
          if (cursorAt != null) {
            sql += ' AND (' + atExpr + ' < ? OR (' + atExpr + ' = ? AND mk.rowid < ?))';
            binds.push(cursorAt, cursorAt, cursorRowid);
          }
          sql += ' ORDER BY ' + atExpr + ' DESC, mk.rowid DESC LIMIT ' + (FEED_PAGE_SIZE + 1);
          const rows = (await env.tspdt_users.prepare(sql).bind(...binds).all()).results || [];
          const page = rows.slice(0, FEED_PAGE_SIZE);
          const tail = page[page.length - 1];
          return json({
            items: page.map(r => ({
              username: r.username,
              display_name: r.display_name || null,
              avatar_ver: r.avatar_url ? r.updated_at : 0,
              sid: r.sid,
              at: r.at,
              rating: r.rating == null ? null : r.rating,
            })),
            next: rows.length > FEED_PAGE_SIZE ? String(tail.at) + '_' + String(tail.rid) : null,
          });
        }

        if (path === '/api/neighbor-rating' && request.method === 'GET') {
          const user = await currentUser(request, env);
          if (!user) return json({ error: 'login_required' }, 401);
          const sid = String(url.searchParams.get('sid') || '');
          if (!SID_RE.test(sid)) return json({ error: 'invalid_sid' }, 400);
          /* 友邻均分：作者恒取「我关注的人」（天然不含自己），可见性只经共享谓词 */
          const clause = visibleMarksClause(user.id, true);
          const row = await env.tspdt_users.prepare(
            'SELECT COUNT(*) AS n, AVG(mk.rating) AS avg FROM marks mk ' +
            "JOIN movies m ON m.id = mk.movie_id JOIN users u ON u.id = mk.user_id AND u.status = 'active' " +
            "WHERE m.douban_id = ? AND mk.status = 'watched' AND mk.rating IS NOT NULL " +
            'AND mk.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?) ' +
            'AND ' + clause.sql
          ).bind(sid, user.id, ...clause.binds).first();
          return json({ count: (row && row.n) || 0, avg: row && row.avg != null ? row.avg : null });
        }

        return json({ error: 'not_found' }, 404);
      }
    } catch (e) {
      return json({ error: 'server_error' }, 500);
    }

    /* 公开主页 /u/<username> 与友邻动态 /feed：交给同一份 index.html，由客户端按路径渲染（不做子路径） */
    if (request.method === 'GET' && (/^\/u(?:\/[^/]+)?\/?$/.test(path) || /^\/feed\/?$/.test(path))) {
      const indexUrl = new URL(url.toString());
      indexUrl.pathname = '/';
      indexUrl.search = '';
      return env.ASSETS.fetch(new Request(indexUrl.toString(), request));
    }

    return env.ASSETS.fetch(request);
  },
};