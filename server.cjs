'use strict';

/**
 * Saitama Project — Zero-Dependency cPanel Node.js Server & Sync API
 * Compatible with cPanel "Setup Node.js App" (Phusion Passenger) and standalone Node 18/20/22+.
 * - Serves prebuilt PWA static assets from ./dist with proper WASM/task/manifest MIME headers.
 * - Persists synced training data atomically in ./data/saitama-state.json protected by a personal PIN.
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const ROOT_DIR = __dirname;
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const STATE_FILE = path.join(DATA_DIR, 'saitama-state.json');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ics': 'text/calendar; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function ensureDataDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

function writeJsonAtomic(filePath, data) {
  ensureDataDirs();
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function hashPin(pin, saltHex) {
  return crypto.pbkdf2Sync(String(pin), saltHex, 100_000, 32, 'sha256').toString('hex');
}

function signToken(secretHex) {
  const payload = Buffer.from(
    JSON.stringify({ iat: Date.now(), exp: Date.now() + TOKEN_TTL_MS }),
    'utf8',
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secretHex).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token, secretHex) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', secretHex).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function getBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readBodyJson(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Deterministic timestamp-based merge so Android phone and laptop never lose logs.
 */
function mergeStates(existing, incoming) {
  if (!existing) {
    return {
      profile: incoming.profile || null,
      dayLogs: incoming.dayLogs || {},
      runs: Array.isArray(incoming.runs) ? incoming.runs : [],
      weightLogs: Array.isArray(incoming.weightLogs) ? incoming.weightLogs : [],
      workoutHistory: Array.isArray(incoming.workoutHistory) ? incoming.workoutHistory : [],
      updatedAtISO: new Date().toISOString(),
    };
  }

  const mergedDayLogs = { ...(existing.dayLogs || {}) };
  for (const [dateISO, log] of Object.entries(incoming.dayLogs || {})) {
    const prev = mergedDayLogs[dateISO];
    if (!prev || (log.updatedAtISO || '') >= (prev.updatedAtISO || '')) {
      mergedDayLogs[dateISO] = log;
    }
  }

  const runMap = new Map();
  for (const r of existing.runs || []) {
    if (r && r.id) runMap.set(r.id, r);
  }
  for (const r of incoming.runs || []) {
    if (r && r.id) {
      const prev = runMap.get(r.id);
      if (!prev || (r.createdAtISO || '') >= (prev.createdAtISO || '')) {
        runMap.set(r.id, r);
      }
    }
  }
  if (Array.isArray(incoming.deletedRunIds)) {
    for (const id of incoming.deletedRunIds) runMap.delete(id);
  }
  const mergedRuns = Array.from(runMap.values()).sort((a, b) =>
    String(b.dateISO || '').localeCompare(String(a.dateISO || '')),
  );

  const weightMap = new Map();
  for (const w of existing.weightLogs || []) {
    if (w && w.dateISO) weightMap.set(w.dateISO, w);
  }
  for (const w of incoming.weightLogs || []) {
    if (w && w.dateISO) {
      const prev = weightMap.get(w.dateISO);
      if (!prev || (w.updatedAtISO || '') >= (prev.updatedAtISO || '')) {
        weightMap.set(w.dateISO, w);
      }
    }
  }
  const mergedWeights = Array.from(weightMap.values()).sort((a, b) =>
    String(a.dateISO || '').localeCompare(String(b.dateISO || '')),
  );

  const historyMap = new Map();
  for (const h of existing.workoutHistory || []) {
    if (h && h.id) historyMap.set(h.id, h);
  }
  for (const h of incoming.workoutHistory || []) {
    if (h && h.id) historyMap.set(h.id, h);
  }
  const mergedHistory = Array.from(historyMap.values()).sort((a, b) =>
    String(b.createdAtISO || '').localeCompare(String(a.createdAtISO || '')),
  );

  return {
    profile: incoming.profile || existing.profile || null,
    dayLogs: mergedDayLogs,
    runs: mergedRuns,
    weightLogs: mergedWeights,
    workoutHistory: mergedHistory,
    updatedAtISO: new Date().toISOString(),
  };
}

function saveRollingBackup(state) {
  try {
    ensureDataDirs();
    const dayTag = new Date().toISOString().slice(0, 10);
    const backupPath = path.join(BACKUP_DIR, `saitama-${dayTag}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(state, null, 2), 'utf8');
    // Keep last 14 daily backups
    const files = fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.startsWith('saitama-') && f.endsWith('.json'))
      .sort();
    while (files.length > 14) {
      const oldest = files.shift();
      if (oldest) fs.unlinkSync(path.join(BACKUP_DIR, oldest));
    }
  } catch {
    // Non-fatal
  }
}

async function handleApi(req, res, pathname) {
  const auth = readJsonSafe(AUTH_FILE);

  if (req.method === 'GET' && pathname === '/api/health') {
    const state = readJsonSafe(STATE_FILE);
    return sendJson(res, 200, {
      ok: true,
      pinConfigured: Boolean(auth && auth.pinHash),
      updatedAtISO: state ? state.updatedAtISO : null,
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/setup') {
    if (auth && auth.pinHash) {
      return sendJson(res, 409, { error: 'PIN already configured. Please sign in.' });
    }
    const body = await readBodyJson(req);
    const pin = String(body.pin || '').trim();
    if (pin.length < 4 || pin.length > 32) {
      return sendJson(res, 400, { error: 'PIN must be 4 to 32 characters.' });
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const secret = crypto.randomBytes(32).toString('hex');
    const pinHash = hashPin(pin, salt);
    writeJsonAtomic(AUTH_FILE, { salt, secret, pinHash, createdAtISO: new Date().toISOString() });
    const token = signToken(secret);
    return sendJson(res, 200, { ok: true, token });
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    if (!auth || !auth.pinHash || !auth.salt || !auth.secret) {
      return sendJson(res, 400, { error: 'No PIN configured yet. Set up your PIN first.' });
    }
    const body = await readBodyJson(req);
    const pin = String(body.pin || '').trim();
    const candidate = hashPin(pin, auth.salt);
    const a = Buffer.from(candidate, 'hex');
    const b = Buffer.from(auth.pinHash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return sendJson(res, 401, { error: 'Incorrect PIN.' });
    }
    const token = signToken(auth.secret);
    return sendJson(res, 200, { ok: true, token });
  }

  // Protected sync routes
  if (pathname === '/api/state') {
    if (!auth || !auth.secret) {
      return sendJson(res, 401, { error: 'PIN not configured yet.' });
    }
    const token = getBearerToken(req);
    if (!verifyToken(token, auth.secret)) {
      return sendJson(res, 401, { error: 'Session expired or invalid PIN token.' });
    }

    if (req.method === 'GET') {
      const state = readJsonSafe(STATE_FILE);
      return sendJson(res, 200, { ok: true, state });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const incoming = await readBodyJson(req);
      const existing = readJsonSafe(STATE_FILE);
      const merged = mergeStates(existing, incoming);
      writeJsonAtomic(STATE_FILE, merged);
      saveRollingBackup(merged);
      return sendJson(res, 200, { ok: true, updatedAtISO: merged.updatedAtISO, state: merged });
    }
  }

  return sendJson(res, 404, { error: 'API route not found.' });
}

function serveStatic(req, res, pathname) {
  let relPath = pathname === '/' ? '/index.html' : pathname;
  try {
    relPath = decodeURIComponent(relPath);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  // Prevent directory traversal and never expose dotfiles or server files
  const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
  let fullPath = path.join(DIST_DIR, safePath);
  if (!fullPath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
    fullPath = path.join(fullPath, 'index.html');
  }

  if (!fs.existsSync(fullPath)) {
    // Fallback to index.html for SPA routes without file extensions
    if (!path.extname(safePath)) {
      fullPath = path.join(DIST_DIR, 'index.html');
    } else {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
  }

  const ext = path.extname(fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl =
    ext === '.wasm' || ext === '.task'
      ? 'public, max-age=2592000, immutable'
      : ext === '.html' || ext === '.webmanifest' || path.basename(fullPath) === 'sw.js'
        ? 'no-cache, must-revalidate'
        : 'public, max-age=604800';

  const stat = fs.statSync(fullPath);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(fullPath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  // Support subpath deployments (e.g. /saitama/api/health -> /api/health)
  const apiIdx = urlObj.pathname.indexOf('/api/');
  if (apiIdx !== -1) {
    const apiPath = urlObj.pathname.slice(apiIdx);
    try {
      await handleApi(req, res, apiPath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Server error';
      sendJson(res, msg === 'PAYLOAD_TOO_LARGE' ? 413 : 400, { error: msg });
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end('Method Not Allowed');
    return;
  }

  serveStatic(req, res, urlObj.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`[saitama-server] Listening on http://${HOST}:${PORT} (serving ${DIST_DIR})`);
});
