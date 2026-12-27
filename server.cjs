'use strict';

/**
 * Saitama Coach — Zero-Dependency cPanel Node.js Server, Multi-User Auth & Partner Progress API
 * Compatible with cPanel "Setup Node.js App" (Phusion Passenger) and standalone Node 18/20/22+.
 * - Serves prebuilt PWA static assets from ./dist with proper WASM/task/manifest/image MIME headers.
 * - Supports multiple user accounts (username + salted scrypt password) with isolated per-user state.
 * - Computes live Together / Partner Leaderboard progress so partners can push each other.
 */

const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT_DIR = __dirname;
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const STATES_DIR = path.join(DATA_DIR, 'states');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const LEGACY_STATE_FILE = path.join(DATA_DIR, 'saitama-state.json');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '';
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
  fs.mkdirSync(STATES_DIR, { recursive: true });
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

function loadUsersDb() {
  const db = readJsonSafe(USERS_FILE);
  if (db && typeof db.jwtSecret === 'string' && Array.isArray(db.users)) {
    return db;
  }
  const fresh = {
    jwtSecret: crypto.randomBytes(32).toString('hex'),
    users: [],
  };
  writeJsonAtomic(USERS_FILE, fresh);
  return fresh;
}

function publicUser(u) {
  return { id: u.id, username: u.username, displayName: u.displayName, isAdmin: u.role === 'admin' };
}

function isApproved(u) {
  return u.status !== 'pending';
}

function requireAdmin(req, res, usersDb) {
  const user = authenticateRequest(req, usersDb);
  if (!user) {
    sendJson(res, 401, { error: 'Please sign in.' });
    return null;
  }
  if (user.role !== 'admin') {
    sendJson(res, 403, { error: 'Admin only.' });
    return null;
  }
  return user;
}

function validateUsername(u) {
  return /^[a-z0-9._-]{3,24}$/.test(u);
}

function hashPassword(password, saltHex) {
  return crypto.scryptSync(String(password), saltHex, 64).toString('hex');
}

function verifyPassword(password, saltHex, expectedHex) {
  const candidate = hashPassword(password, saltHex);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function signToken(user, secretHex) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      username: user.username,
      displayName: user.displayName,
      iat: Date.now(),
      exp: Date.now() + TOKEN_TTL_MS,
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secretHex).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token, secretHex) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', secretHex).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) return null;
    if (typeof decoded.sub !== 'string' || !decoded.sub) return null;
    return decoded;
  } catch {
    return null;
  }
}

function getBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function userStatePath(userId) {
  const safeId = String(userId).replace(/[^a-zA-Z0-9_-]/g, '');
  return path.join(STATES_DIR, `${safeId}.json`);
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

function saveRollingBackup(userId, state) {
  try {
    ensureDataDirs();
    const safeId = String(userId).replace(/[^a-zA-Z0-9_-]/g, '');
    const dayTag = new Date().toISOString().slice(0, 10);
    const prefix = `user-${safeId}-`;
    const backupPath = path.join(BACKUP_DIR, `${prefix}${dayTag}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(state, null, 2), 'utf8');
    const files = fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.startsWith(prefix) && f.endsWith('.json'))
      .sort();
    while (files.length > 14) {
      const oldest = files.shift();
      if (oldest) fs.unlinkSync(path.join(BACKUP_DIR, oldest));
    }
  } catch {
    // Non-fatal
  }
}

function getMondayISO(dateISO) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

function summarizeUserProgress(user, state, todayISO, currentUserId) {
  const profile = (state && state.profile) || {};
  const dayLogs = (state && state.dayLogs) || {};
  const runs = Array.isArray(state && state.runs) ? state.runs : [];
  const history = Array.isArray(state && state.workoutHistory) ? state.workoutHistory : [];

  const mondayISO = getMondayISO(todayISO);
  const activeDates = new Set();
  const weekActiveDates = new Set();

  let completedDayLogs = 0;
  let bestPushups = (profile.baseline && profile.baseline.maxPushups) || 0;
  let bestSquats = (profile.baseline && profile.baseline.maxSquats) || 0;
  let bestSitups = (profile.baseline && profile.baseline.maxSitups) || 0;

  for (const [dateISO, log] of Object.entries(dayLogs)) {
    if (!log) continue;
    if (log.status === 'completed' || log.status === 'completed_minimum') {
      completedDayLogs += 1;
      activeDates.add(dateISO);
      if (dateISO >= mondayISO && dateISO <= todayISO) weekActiveDates.add(dateISO);
    }
    let pu = 0;
    let sq = 0;
    let su = 0;
    for (const s of log.setLogs || []) {
      const reps = Number(s.repsCompleted) || 0;
      if (s.exerciseId === 'pushup') pu += reps;
      if (s.exerciseId === 'squat') sq += reps;
      if (s.exerciseId === 'situp') su += reps;
    }
    if (pu > bestPushups) bestPushups = pu;
    if (sq > bestSquats) bestSquats = sq;
    if (su > bestSitups) bestSitups = su;
  }

  for (const h of history) {
    if (h && h.dateISO) {
      activeDates.add(h.dateISO);
      if (h.dateISO >= mondayISO && h.dateISO <= todayISO) weekActiveDates.add(h.dateISO);
    }
  }

  let totalRunKm = 0;
  let longestRunKm = 0;
  let runSec = 0;
  for (const r of runs) {
    const km = Number(r && r.distanceKm) || 0;
    totalRunKm += km;
    if (km > longestRunKm) longestRunKm = km;
    runSec += Number(r && r.durationSec) || 0;
    if (r && r.dateISO) {
      activeDates.add(r.dateISO);
      if (r.dateISO >= mondayISO && r.dateISO <= todayISO) weekActiveDates.add(r.dateISO);
    }
  }

  const totalWorkouts = Math.max(completedDayLogs, history.length);
  const historyKcal = history.reduce((sum, h) => sum + (Number(h && h.kcal) || 0), 0);
  const totalKcal = Math.round(historyKcal + totalRunKm * 60);
  const historySec = history.reduce((sum, h) => sum + (Number(h && h.durationSec) || 0), 0);
  const totalMinutes = Math.round((historySec + runSec) / 60);

  // Streak calculation from activeDates descending
  const sortedDates = Array.from(activeDates).sort().reverse();
  let currentStreakDays = 0;
  if (sortedDates.length > 0) {
    const dt = new Date(`${todayISO}T00:00:00Z`);
    const todayStr = dt.toISOString().slice(0, 10);
    dt.setUTCDate(dt.getUTCDate() - 1);
    const yesterdayStr = dt.toISOString().slice(0, 10);
    if (activeDates.has(todayStr) || activeDates.has(yesterdayStr)) {
      let cursor = new Date(`${activeDates.has(todayStr) ? todayStr : yesterdayStr}T00:00:00Z`);
      while (activeDates.has(cursor.toISOString().slice(0, 10))) {
        currentStreakDays += 1;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
      }
    }
  }

  const goalReadinessPct = Math.round(
    ((Math.min(1, bestPushups / 100) +
      Math.min(1, bestSquats / 100) +
      Math.min(1, bestSitups / 100) +
      Math.min(1, longestRunKm / 10)) /
      4) *
      100,
  );

  const lastHistory = history[0] || null;
  const lastActiveDateISO = sortedDates[0] || null;

  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    isCurrentUser: user.id === currentUserId,
    totalWorkouts,
    workoutsThisWeek: weekActiveDates.size,
    weeklyGoalDays: Number(profile.weeklyGoalDays) || 5,
    currentStreakDays,
    totalKcal,
    totalMinutes,
    totalRunKm: Math.round(totalRunKm * 10) / 10,
    longestRunKm: Math.round(longestRunKm * 10) / 10,
    bestPushups,
    bestSquats,
    bestSitups,
    goalReadinessPct,
    lastWorkoutTitle: lastHistory ? lastHistory.title : null,
    lastActiveDateISO,
    updatedAtISO: (state && state.updatedAtISO) || null,
  };
}

function authenticateRequest(req, usersDb) {
  const token = getBearerToken(req);
  const decoded = verifyToken(token, usersDb.jwtSecret);
  if (!decoded) return null;
  const user = usersDb.users.find((u) => u.id === decoded.sub);
  return user && isApproved(user) ? user : null;
}

async function handleApi(req, res, pathname, urlObj) {
  const usersDb = loadUsersDb();
  // Migration: accounts created before roles existed -> oldest account becomes admin.
  if (usersDb.users.length > 0 && !usersDb.users.some((u) => u.role === 'admin')) {
    usersDb.users[0].role = 'admin';
    usersDb.users[0].status = 'approved';
    writeJsonAtomic(USERS_FILE, usersDb);
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      multiUser: true,
      userCount: usersDb.users.length,
      hasUsers: usersDb.users.length > 0,
      pendingCount: usersDb.users.filter((u) => !isApproved(u)).length,
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/register') {
    const body = await readBodyJson(req);
    const usernameRaw = String(body.username || '').trim().toLowerCase();
    const displayName = String(body.displayName || '').trim();
    const password = String(body.password || '');

    if (!/^[a-z0-9._-]{3,24}$/.test(usernameRaw)) {
      return sendJson(res, 400, {
        error: 'Username must be 3-24 characters (letters, numbers, ., _, -).',
      });
    }
    if (displayName.length < 1 || displayName.length > 32) {
      return sendJson(res, 400, { error: 'Display name must be 1 to 32 characters.' });
    }
    if (password.length < 6 || password.length > 72) {
      return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
    }
    if (usersDb.users.some((u) => u.username === usernameRaw)) {
      return sendJson(res, 409, { error: 'That username is already taken.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    const user = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      username: usernameRaw,
      displayName,
      salt,
      passwordHash,
      createdAtISO: new Date().toISOString(),
    };

    const isFirstUser = usersDb.users.length === 0;
    user.role = isFirstUser ? 'admin' : 'user';
    user.status = isFirstUser ? 'approved' : 'pending';
    usersDb.users.push(user);
    writeJsonAtomic(USERS_FILE, usersDb);

    // If migrating from single-user legacy state, preserve it for the first registered account
    if (isFirstUser && fs.existsSync(LEGACY_STATE_FILE)) {
      const legacy = readJsonSafe(LEGACY_STATE_FILE);
      if (legacy) {
        writeJsonAtomic(userStatePath(user.id), legacy);
      }
    }

    if (!isApproved(user)) {
      return sendJson(res, 200, {
        ok: true,
        pending: true,
        message: 'Account created. Ask the admin to approve it, then sign in.',
      });
    }
    const token = signToken(user, usersDb.jwtSecret);
    return sendJson(res, 200, { ok: true, token, user: publicUser(user) });
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    const body = await readBodyJson(req);
    const usernameRaw = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');

    const user = usersDb.users.find((u) => u.username === usernameRaw);
    if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
      return sendJson(res, 401, { error: 'Invalid username or password.' });
    }
    if (!isApproved(user)) {
      return sendJson(res, 403, { error: 'Waiting for admin approval. Ask the admin to approve your account.' });
    }

    const token = signToken(user, usersDb.jwtSecret);
    return sendJson(res, 200, { ok: true, token, user: publicUser(user) });
  }

  if (req.method === 'GET' && pathname === '/api/auth/me') {
    const user = authenticateRequest(req, usersDb);
    if (!user) {
      return sendJson(res, 401, { error: 'Session expired. Please sign in again.' });
    }
    return sendJson(res, 200, { ok: true, user: publicUser(user) });
  }

  if (req.method === 'POST' && pathname === '/api/auth/password') {
    const user = authenticateRequest(req, usersDb);
    if (!user) return sendJson(res, 401, { error: 'Please sign in.' });
    const body = await readBodyJson(req);
    if (!verifyPassword(String(body.oldPassword || ''), user.salt, user.passwordHash)) {
      return sendJson(res, 401, { error: 'Current password is wrong.' });
    }
    const np = String(body.newPassword || '');
    if (np.length < 6 || np.length > 72) {
      return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
    }
    user.salt = crypto.randomBytes(16).toString('hex');
    user.passwordHash = hashPassword(np, user.salt);
    writeJsonAtomic(USERS_FILE, usersDb);
    return sendJson(res, 200, { ok: true });
  }

  // Admin: list, approve, reject, recover account
  if (req.method === 'GET' && pathname === '/api/admin/users') {
    if (!requireAdmin(req, res, usersDb)) return;
    return sendJson(res, 200, {
      ok: true,
      users: usersDb.users.map((u) => ({
        ...publicUser(u),
        pending: !isApproved(u),
        createdAtISO: u.createdAtISO,
      })),
    });
  }

  if (req.method === 'POST' && pathname.startsWith('/api/admin/')) {
    const admin = requireAdmin(req, res, usersDb);
    if (!admin) return;
    const body = await readBodyJson(req);
    const target = usersDb.users.find((u) => u.id === String(body.id || ''));
    if (!target) return sendJson(res, 404, { error: 'User not found.' });

    if (pathname === '/api/admin/approve') {
      target.status = 'approved';
      writeJsonAtomic(USERS_FILE, usersDb);
      return sendJson(res, 200, { ok: true });
    }
    if (pathname === '/api/admin/reject') {
      if (target.id === admin.id) return sendJson(res, 400, { error: 'You cannot remove yourself.' });
      usersDb.users = usersDb.users.filter((u) => u.id !== target.id);
      writeJsonAtomic(USERS_FILE, usersDb);
      return sendJson(res, 200, { ok: true });
    }
    if (pathname === '/api/admin/update') {
      if (body.username !== undefined && body.username !== '') {
        const nu = String(body.username).trim().toLowerCase();
        if (!validateUsername(nu)) return sendJson(res, 400, { error: 'Username must be 3-24 characters (letters, numbers, ., _, -).' });
        if (usersDb.users.some((u) => u.username === nu && u.id !== target.id)) {
          return sendJson(res, 409, { error: 'That username is already taken.' });
        }
        target.username = nu;
      }
      if (body.displayName !== undefined && body.displayName !== '') {
        const dn = String(body.displayName).trim();
        if (dn.length < 1 || dn.length > 32) return sendJson(res, 400, { error: 'Display name must be 1 to 32 characters.' });
        target.displayName = dn;
      }
      if (body.newPassword !== undefined && body.newPassword !== '') {
        const np = String(body.newPassword);
        if (np.length < 6 || np.length > 72) return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
        target.salt = crypto.randomBytes(16).toString('hex');
        target.passwordHash = hashPassword(np, target.salt);
      }
      writeJsonAtomic(USERS_FILE, usersDb);
      return sendJson(res, 200, { ok: true, user: publicUser(target) });
    }
  }

  // Protected per-user state sync
  if (pathname === '/api/state') {
    const user = authenticateRequest(req, usersDb);
    if (!user) {
      return sendJson(res, 401, { error: 'Please sign in to sync your training data.' });
    }
    const filePath = userStatePath(user.id);

    if (req.method === 'GET') {
      const state = readJsonSafe(filePath);
      return sendJson(res, 200, { ok: true, state });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const incoming = await readBodyJson(req);
      const existing = readJsonSafe(filePath);
      const merged = mergeStates(existing, incoming);
      writeJsonAtomic(filePath, merged);
      saveRollingBackup(user.id, merged);
      return sendJson(res, 200, { ok: true, updatedAtISO: merged.updatedAtISO, state: merged });
    }
  }

  // Protected Together / Partner Progress Leaderboard
  if (req.method === 'GET' && pathname === '/api/leaderboard') {
    const user = authenticateRequest(req, usersDb);
    if (!user) {
      return sendJson(res, 401, { error: 'Please sign in to view Together Progress.' });
    }
    const todayParam = urlObj.searchParams.get('today');
    const todayISO =
      todayParam && /^\d{4}-\d{2}-\d{2}$/.test(todayParam)
        ? todayParam
        : new Date().toISOString().slice(0, 10);

    const members = usersDb.users
      .filter(isApproved)
      .map((u) => {
        const st = readJsonSafe(userStatePath(u.id));
        return summarizeUserProgress(u, st, todayISO, user.id);
      })
      .sort((a, b) => {
        if (b.workoutsThisWeek !== a.workoutsThisWeek) return b.workoutsThisWeek - a.workoutsThisWeek;
        if (b.totalWorkouts !== a.totalWorkouts) return b.totalWorkouts - a.totalWorkouts;
        return b.currentStreakDays - a.currentStreakDays;
      });

    const team = {
      memberCount: members.length,
      combinedWorkouts: members.reduce((s, m) => s + m.totalWorkouts, 0),
      combinedWorkoutsThisWeek: members.reduce((s, m) => s + m.workoutsThisWeek, 0),
      combinedRunKm: Math.round(members.reduce((s, m) => s + m.totalRunKm, 0) * 10) / 10,
      combinedKcal: members.reduce((s, m) => s + m.totalKcal, 0),
      combinedMinutes: members.reduce((s, m) => s + m.totalMinutes, 0),
    };

    return sendJson(res, 200, { ok: true, todayISO, team, members });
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
  const apiIdx = urlObj.pathname.indexOf('/api/');
  if (apiIdx !== -1) {
    const apiPath = urlObj.pathname.slice(apiIdx);
    try {
      await handleApi(req, res, apiPath, urlObj);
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

const onListening = () => {
  console.log(`[saitama-server] Listening on ${HOST ? `http://${HOST}:` : 'port '}${PORT} (serving ${DIST_DIR})`);
};

if (HOST) {
  server.listen(PORT, HOST, onListening);
} else {
  server.listen(PORT, onListening);
}
