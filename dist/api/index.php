<?php
declare(strict_types=1);

/**
 * Saitama Coach — Zero-Dependency PHP Backend (cPanel LiteSpeed native)
 * Mirrors server.cjs API 1:1 so accounts, admin approval, per-user sync,
 * and the Together leaderboard work directly on cPanel without Passenger.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    http_response_code(204);
    exit;
}

const MAX_BODY_BYTES = 5242880;
const TOKEN_TTL_SEC = 2592000; // 30 days

function resolveDataDir(): string {
    $envDir = getenv('SAITAMA_DATA_DIR');
    if (is_string($envDir) && $envDir !== '') {
        return rtrim($envDir, '/');
    }
    $docRoot = $_SERVER['DOCUMENT_ROOT'] ?? '';
    if ($docRoot !== '') {
        $parent = dirname(rtrim($docRoot, '/'));
        if ($parent !== '' && $parent !== '/' && @is_writable($parent)) {
            return $parent . '/saitama-data';
        }
    }
    return __DIR__ . '/data';
}

$DATA_DIR = resolveDataDir();
$USERS_FILE = $DATA_DIR . '/users.json';
$STATES_DIR = $DATA_DIR . '/states';
$BACKUP_DIR = $DATA_DIR . '/backups';

function ensureDirs(string $dataDir, string $statesDir, string $backupDir): void {
    foreach ([$dataDir, $statesDir, $backupDir] as $dir) {
        if (!is_dir($dir)) {
            @mkdir($dir, 0750, true);
        }
    }
    // Guard fallback directory inside public_html if used
    if (str_starts_with($dataDir, __DIR__)) {
        $ht = $dataDir . '/.htaccess';
        if (!file_exists($ht)) {
            @file_put_contents($ht, "Require all denied\nDeny from all\n");
        }
    }
}

function sendJson(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function readJsonFile(string $path): ?array {
    if (!is_file($path)) return null;
    $raw = @file_get_contents($path);
    if ($raw === false || $raw === '') return null;
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}

function writeJsonAtomic(string $path, array $data): void {
    global $DATA_DIR, $STATES_DIR, $BACKUP_DIR;
    ensureDirs($DATA_DIR, $STATES_DIR, $BACKUP_DIR);
    $tmp = $path . '.' . getmypid() . '.' . bin2hex(random_bytes(4)) . '.tmp';
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if ($json === false) {
        sendJson(500, ['error' => 'Failed to encode data.']);
    }
    if (@file_put_contents($tmp, $json, LOCK_EX) === false) {
        sendJson(500, ['error' => 'Server cannot write data directory.']);
    }
    if (!@rename($tmp, $path)) {
        @unlink($tmp);
        sendJson(500, ['error' => 'Server failed to save data.']);
    }
}

function readBodyJson(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') return [];
    if (strlen($raw) > MAX_BODY_BYTES) {
        sendJson(413, ['error' => 'PAYLOAD_TOO_LARGE']);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        sendJson(400, ['error' => 'Invalid JSON body.']);
    }
    return $decoded;
}

function withFileLock(string $lockName, callable $fn) {
    global $DATA_DIR;
    $safe = preg_replace('/[^a-zA-Z0-9._-]/', '_', $lockName) ?? 'default';
    $lockPath = $DATA_DIR . '/.' . $safe . '.lock';
    $fp = @fopen($lockPath, 'c+');
    if ($fp) {
        @flock($fp, LOCK_EX);
    }
    try {
        return $fn();
    } finally {
        if ($fp) {
            @flock($fp, LOCK_UN);
            @fclose($fp);
        }
    }
}

function checkAuthRateLimit(string $action, int $maxAttempts = 20, int $windowSec = 900): void {
    global $DATA_DIR;
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $key = hash('sha256', $action . '|' . $ip);
    $rateFile = $DATA_DIR . '/.ratelimit.json';
    $now = time();

    $blocked = withFileLock('ratelimit', function () use ($rateFile, $key, $now, $maxAttempts, $windowSec): bool {
        $data = readJsonFile($rateFile);
        if (!is_array($data)) $data = [];

        // Prune stale buckets
        foreach ($data as $k => $stamps) {
            if (!is_array($stamps)) { unset($data[$k]); continue; }
            $fresh = array_values(array_filter($stamps, fn($t) => is_int($t) && ($now - $t) < $windowSec));
            if (count($fresh) === 0) unset($data[$k]);
            else $data[$k] = $fresh;
        }

        $bucket = $data[$key] ?? [];
        if (count($bucket) >= $maxAttempts) {
            writeJsonAtomic($rateFile, $data);
            return true;
        }
        $bucket[] = $now;
        $data[$key] = $bucket;
        writeJsonAtomic($rateFile, $data);
        return false;
    });

    if ($blocked) {
        sendJson(429, ['error' => 'Too many attempts. Please wait a few minutes and try again.']);
    }
}

function loadUsersDb(): array {
    global $USERS_FILE;
    $db = readJsonFile($USERS_FILE);
    if (is_array($db) && isset($db['jwtSecret']) && is_string($db['jwtSecret']) && isset($db['users']) && is_array($db['users'])) {
        return $db;
    }
    $fresh = [
        'jwtSecret' => bin2hex(random_bytes(32)),
        'users' => [],
    ];
    writeJsonAtomic($USERS_FILE, $fresh);
    return $fresh;
}

function publicUser(array $u): array {
    return [
        'id' => (string)$u['id'],
        'username' => (string)$u['username'],
        'displayName' => (string)$u['displayName'],
        'email' => (string)($u['email'] ?? ''),
        'isAdmin' => ($u['role'] ?? '') === 'admin',
    ];
}

function isApproved(array $u): bool {
    return ($u['status'] ?? 'approved') !== 'pending';
}

function validateUsername(string $u): bool {
    return (bool)preg_match('/^[a-z0-9._-]{3,24}$/', $u);
}

function validateEmail(string $e): bool {
    return strlen($e) >= 5 && strlen($e) <= 120 && filter_var($e, FILTER_VALIDATE_EMAIL) !== false;
}

function b64urlEncode(string $s): string {
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

function b64urlDecode(string $s): string {
    $pad = strlen($s) % 4;
    if ($pad > 0) $s .= str_repeat('=', 4 - $pad);
    $out = base64_decode(strtr($s, '-_', '+/'), true);
    return $out === false ? '' : $out;
}

function signToken(array $user, string $secretHex): string {
    $now = (int)round(microtime(true) * 1000);
    $payload = b64urlEncode(json_encode([
        'sub' => $user['id'],
        'username' => $user['username'],
        'displayName' => $user['displayName'],
        'tv' => (int)($user['tokenVersion'] ?? 1),
        'iat' => $now,
        'exp' => $now + TOKEN_TTL_SEC * 1000,
    ], JSON_UNESCAPED_SLASHES));
    $sig = b64urlEncode(hash_hmac('sha256', $payload, $secretHex, true));
    return $payload . '.' . $sig;
}

function verifyToken(?string $token, string $secretHex): ?array {
    if (!$token || !str_contains($token, '.')) return null;
    [$payload, $sig] = explode('.', $token, 2);
    if ($payload === '' || $sig === '') return null;
    $expected = b64urlEncode(hash_hmac('sha256', $payload, $secretHex, true));
    if (!hash_equals($expected, $sig)) return null;
    $decoded = json_decode(b64urlDecode($payload), true);
    if (!is_array($decoded) || empty($decoded['sub'])) return null;
    $now = (int)round(microtime(true) * 1000);
    if (isset($decoded['exp']) && $now > (int)$decoded['exp']) return null;
    return $decoded;
}

function getBearerToken(): ?string {
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($auth === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strtolower((string)$k) === 'authorization') {
                $auth = (string)$v;
                break;
            }
        }
    }
    if (preg_match('/^Bearer\s+(.+)$/i', trim($auth), $m)) {
        return trim($m[1]);
    }
    return null;
}

function authenticateRequest(array $usersDb): ?array {
    $decoded = verifyToken(getBearerToken(), $usersDb['jwtSecret']);
    if (!$decoded) return null;
    $tokenTv = (int)($decoded['tv'] ?? 1);
    foreach ($usersDb['users'] as $u) {
        if (($u['id'] ?? '') === $decoded['sub']) {
            $userTv = (int)($u['tokenVersion'] ?? 1);
            if ($tokenTv !== $userTv) return null;
            return isApproved($u) ? $u : null;
        }
    }
    return null;
}

function requireAdmin(array $usersDb): array {
    $user = authenticateRequest($usersDb);
    if (!$user) sendJson(401, ['error' => 'Please sign in.']);
    if (($user['role'] ?? '') !== 'admin') sendJson(403, ['error' => 'Admin only.']);
    return $user;
}

function userStatePath(string $userId): string {
    global $STATES_DIR;
    $safe = preg_replace('/[^a-zA-Z0-9_-]/', '', $userId) ?? '';
    return $STATES_DIR . '/' . $safe . '.json';
}

function mergeStates(?array $existing, array $incoming): array {
    $base = $existing ?? [
        'profile' => null,
        'dayLogs' => [],
        'runs' => [],
        'weightLogs' => [],
        'workoutHistory' => [],
    ];

    $deletedRunIds = [];
    foreach (($incoming['deletedRunIds'] ?? []) as $id) {
        if (is_string($id)) $deletedRunIds[$id] = true;
    }

    $dayLogs = is_array($base['dayLogs'] ?? null) ? $base['dayLogs'] : [];
    foreach (($incoming['dayLogs'] ?? []) as $dateISO => $inLog) {
        if (!is_array($inLog)) continue;
        $prev = $dayLogs[$dateISO] ?? null;
        if (!$prev || (($inLog['updatedAtISO'] ?? '') >= ($prev['updatedAtISO'] ?? ''))) {
            $dayLogs[$dateISO] = $inLog;
        }
    }

    $runMap = [];
    foreach (($base['runs'] ?? []) as $r) {
        if (is_array($r) && isset($r['id']) && !isset($deletedRunIds[$r['id']])) {
            $runMap[$r['id']] = $r;
        }
    }
    foreach (($incoming['runs'] ?? []) as $r) {
        if (!is_array($r) || !isset($r['id']) || isset($deletedRunIds[$r['id']])) continue;
        $prev = $runMap[$r['id']] ?? null;
        if (!$prev || (($r['createdAtISO'] ?? '') >= ($prev['createdAtISO'] ?? ''))) {
            $runMap[$r['id']] = $r;
        }
    }
    $runs = array_values($runMap);
    usort($runs, fn($a, $b) => strcmp((string)($b['dateISO'] ?? ''), (string)($a['dateISO'] ?? '')));

    $weightMap = [];
    foreach (($base['weightLogs'] ?? []) as $w) {
        if (is_array($w) && isset($w['dateISO'])) $weightMap[$w['dateISO']] = $w;
    }
    foreach (($incoming['weightLogs'] ?? []) as $w) {
        if (!is_array($w) || !isset($w['dateISO'])) continue;
        $prev = $weightMap[$w['dateISO']] ?? null;
        if (!$prev || (($w['updatedAtISO'] ?? '') >= ($prev['updatedAtISO'] ?? ''))) {
            $weightMap[$w['dateISO']] = $w;
        }
    }
    $weights = array_values($weightMap);
    usort($weights, fn($a, $b) => strcmp((string)($a['dateISO'] ?? ''), (string)($b['dateISO'] ?? '')));

    $historyMap = [];
    foreach (($base['workoutHistory'] ?? []) as $h) {
        if (is_array($h) && isset($h['id'])) $historyMap[$h['id']] = $h;
    }
    foreach (($incoming['workoutHistory'] ?? []) as $h) {
        if (is_array($h) && isset($h['id'])) $historyMap[$h['id']] = $h;
    }
    $history = array_values($historyMap);
    usort($history, fn($a, $b) => strcmp((string)($b['createdAtISO'] ?? ''), (string)($a['createdAtISO'] ?? '')));

    $baseProf = is_array($base['profile'] ?? null) ? $base['profile'] : null;
    $inProf = (array_key_exists('profile', $incoming) && is_array($incoming['profile'])) ? $incoming['profile'] : null;
    $mergedProf = $inProf ?? $baseProf;
    if ($baseProf !== null && $inProf !== null) {
        $baseTs = (string)($baseProf['updatedAtISO'] ?? '');
        $inTs = (string)($inProf['updatedAtISO'] ?? '');
        $mergedProf = ($inTs >= $baseTs) ? $inProf : $baseProf;

        $chProg = is_array($baseProf['challengeProgress'] ?? null) ? $baseProf['challengeProgress'] : [];
        foreach (($inProf['challengeProgress'] ?? []) as $cid => $day) {
            $chProg[$cid] = max((int)($chProg[$cid] ?? 1), (int)$day);
        }
        $mergedProf['challengeProgress'] = $chProg;

        $cpMap = [];
        foreach (($baseProf['customPrograms'] ?? []) as $cp) {
            if (is_array($cp) && isset($cp['id'])) $cpMap[$cp['id']] = $cp;
        }
        foreach (($inProf['customPrograms'] ?? []) as $cp) {
            if (!is_array($cp) || !isset($cp['id'])) continue;
            $prev = $cpMap[$cp['id']] ?? null;
            if (!$prev || ((string)($cp['updatedAtISO'] ?? '') >= (string)($prev['updatedAtISO'] ?? ''))) {
                $cpMap[$cp['id']] = $cp;
            }
        }
        $mergedProf['customPrograms'] = array_values($cpMap);
    }

    $wellnessLogs = is_array($base['wellnessLogs'] ?? null) ? $base['wellnessLogs'] : [];
    foreach (($incoming['wellnessLogs'] ?? []) as $dateISO => $inW) {
        if (!is_array($inW)) continue;
        $prev = $wellnessLogs[$dateISO] ?? null;
        if (!$prev || (($inW['updatedAtISO'] ?? '') >= ($prev['updatedAtISO'] ?? ''))) {
            $wellnessLogs[$dateISO] = $inW;
        }
    }

    $measMap = [];
    foreach (($base['measurements'] ?? []) as $m) {
        if (is_array($m) && isset($m['dateISO'])) $measMap[$m['dateISO']] = $m;
    }
    foreach (($incoming['measurements'] ?? []) as $m) {
        if (!is_array($m) || !isset($m['dateISO'])) continue;
        $prev = $measMap[$m['dateISO']] ?? null;
        if (!$prev || (($m['updatedAtISO'] ?? '') >= ($prev['updatedAtISO'] ?? ''))) {
            $measMap[$m['dateISO']] = $m;
        }
    }
    $measurements = array_values($measMap);
    usort($measurements, fn($a, $b) => strcmp((string)($b['dateISO'] ?? ''), (string)($a['dateISO'] ?? '')));

    return [
        'profile' => $mergedProf,
        'dayLogs' => (object)$dayLogs,
        'runs' => $runs,
        'weightLogs' => $weights,
        'workoutHistory' => $history,
        'wellnessLogs' => (object)$wellnessLogs,
        'measurements' => $measurements,
        'updatedAtISO' => gmdate('Y-m-d\TH:i:s.000\Z'),
    ];
}

function getMondayISO(string $dateISO): string {
    $ts = strtotime($dateISO . ' 00:00:00 UTC');
    if ($ts === false) return $dateISO;
    $dow = (int)gmdate('N', $ts); // 1=Mon..7=Sun
    $monday = $ts - ($dow - 1) * 86400;
    return gmdate('Y-m-d', $monday);
}

function summarizeUserProgress(array $user, ?array $state, string $todayISO, string $currentUserId): array {
    $profile = is_array($state['profile'] ?? null) ? $state['profile'] : [];
    $dayLogs = is_array($state['dayLogs'] ?? null) ? $state['dayLogs'] : [];
    $runs = is_array($state['runs'] ?? null) ? $state['runs'] : [];
    $history = is_array($state['workoutHistory'] ?? null) ? $state['workoutHistory'] : [];

    $mondayISO = getMondayISO($todayISO);
    $activeDates = [];
    $weekActiveDates = [];
    $completedDayLogs = 0;

    $baseline = is_array($profile['baseline'] ?? null) ? $profile['baseline'] : [];
    $bestPushups = (int)($baseline['maxPushups'] ?? 0);
    $bestSquats = (int)($baseline['maxSquats'] ?? 0);
    $bestSitups = (int)($baseline['maxSitups'] ?? 0);

    foreach ($dayLogs as $dateISO => $log) {
        if (!is_array($log)) continue;
        $status = (string)($log['status'] ?? '');
        if ($status === 'completed' || $status === 'completed_minimum') {
            $completedDayLogs++;
            $activeDates[$dateISO] = true;
            if ($dateISO >= $mondayISO && $dateISO <= $todayISO) $weekActiveDates[$dateISO] = true;
        }
        $pu = 0; $sq = 0; $su = 0;
        foreach (($log['setLogs'] ?? []) as $s) {
            if (!is_array($s)) continue;
            $reps = (int)($s['repsCompleted'] ?? 0);
            $ex = $s['exerciseId'] ?? '';
            if ($ex === 'pushup') $pu += $reps;
            if ($ex === 'squat') $sq += $reps;
            if ($ex === 'situp') $su += $reps;
        }
        if ($pu > $bestPushups) $bestPushups = $pu;
        if ($sq > $bestSquats) $bestSquats = $sq;
        if ($su > $bestSitups) $bestSitups = $su;
    }

    $historyKcal = 0.0;
    $historySec = 0.0;
    foreach ($history as $h) {
        if (!is_array($h)) continue;
        $d = (string)($h['dateISO'] ?? '');
        if ($d !== '') {
            $activeDates[$d] = true;
            if ($d >= $mondayISO && $d <= $todayISO) $weekActiveDates[$d] = true;
        }
        $historyKcal += (float)($h['kcal'] ?? 0);
        $historySec += (float)($h['durationSec'] ?? 0);
    }

    $totalRunKm = 0.0;
    $longestRunKm = 0.0;
    $runSec = 0.0;
    foreach ($runs as $r) {
        if (!is_array($r)) continue;
        $km = (float)($r['distanceKm'] ?? 0);
        $totalRunKm += $km;
        if ($km > $longestRunKm) $longestRunKm = $km;
        $runSec += (float)($r['durationSec'] ?? 0);
        $d = (string)($r['dateISO'] ?? '');
        if ($d !== '') {
            $activeDates[$d] = true;
            if ($d >= $mondayISO && $d <= $todayISO) $weekActiveDates[$d] = true;
        }
    }

    $totalWorkouts = max($completedDayLogs, count($history));
    $totalKcal = (int)round($historyKcal + $totalRunKm * 60.0);
    $totalMinutes = (int)round(($historySec + $runSec) / 60.0);

    $sortedDates = array_keys($activeDates);
    rsort($sortedDates);
    $currentStreakDays = 0;
    if (count($sortedDates) > 0) {
        $todayTs = strtotime($todayISO . ' 00:00:00 UTC') ?: time();
        $todayStr = gmdate('Y-m-d', $todayTs);
        $yesterdayStr = gmdate('Y-m-d', $todayTs - 86400);
        if (isset($activeDates[$todayStr]) || isset($activeDates[$yesterdayStr])) {
            $cursor = isset($activeDates[$todayStr]) ? $todayTs : ($todayTs - 86400);
            while (isset($activeDates[gmdate('Y-m-d', $cursor)])) {
                $currentStreakDays++;
                $cursor -= 86400;
            }
        }
    }

    $readiness = (int)round((
        min(1.0, $bestPushups / 100.0) +
        min(1.0, $bestSquats / 100.0) +
        min(1.0, $bestSitups / 100.0) +
        min(1.0, $longestRunKm / 10.0)
    ) / 4.0 * 100.0);

    $lastHistory = $history[0] ?? null;

    return [
        'id' => (string)$user['id'],
        'username' => (string)$user['username'],
        'displayName' => (string)$user['displayName'],
        'isCurrentUser' => ($user['id'] ?? '') === $currentUserId,
        'totalWorkouts' => $totalWorkouts,
        'workoutsThisWeek' => count($weekActiveDates),
        'weeklyGoalDays' => (int)($profile['weeklyGoalDays'] ?? 5),
        'currentStreakDays' => $currentStreakDays,
        'totalKcal' => $totalKcal,
        'totalMinutes' => $totalMinutes,
        'totalRunKm' => round($totalRunKm, 1),
        'longestRunKm' => round($longestRunKm, 1),
        'bestPushups' => $bestPushups,
        'bestSquats' => $bestSquats,
        'bestSitups' => $bestSitups,
        'goalReadinessPct' => $readiness,
        'lastWorkoutTitle' => is_array($lastHistory) ? ($lastHistory['title'] ?? null) : null,
        'lastActiveDateISO' => $sortedDates[0] ?? null,
        'updatedAtISO' => $state['updatedAtISO'] ?? null,
    ];
}

// Resolve route from ?route=... or PATH_INFO
$route = '';
if (isset($_GET['route']) && is_string($_GET['route'])) {
    $route = trim($_GET['route'], '/');
} elseif (isset($_SERVER['PATH_INFO']) && is_string($_SERVER['PATH_INFO'])) {
    $route = trim($_SERVER['PATH_INFO'], '/');
}
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

$usersDb = loadUsersDb();
if (count($usersDb['users']) > 0) {
    $hasAdmin = false;
    foreach ($usersDb['users'] as $u) {
        if (($u['role'] ?? '') === 'admin') { $hasAdmin = true; break; }
    }
    if (!$hasAdmin) {
        $usersDb['users'][0]['role'] = 'admin';
        $usersDb['users'][0]['status'] = 'approved';
        writeJsonAtomic($USERS_FILE, $usersDb);
    }
}

if ($method === 'GET' && ($route === 'health' || $route === '')) {
    $pendingCount = 0;
    foreach ($usersDb['users'] as $u) {
        if (!isApproved($u)) $pendingCount++;
    }
    sendJson(200, [
        'ok' => true,
        'multiUser' => true,
        'backend' => 'php',
        'userCount' => count($usersDb['users']),
        'hasUsers' => count($usersDb['users']) > 0,
        'pendingCount' => $pendingCount,
    ]);
}

if ($method === 'POST' && $route === 'auth/register') {
    checkAuthRateLimit('register', 10, 900);
    $body = readBodyJson();
    $username = strtolower(trim((string)($body['username'] ?? '')));
    $displayName = trim((string)($body['displayName'] ?? ''));
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');

    if (!validateUsername($username)) {
        sendJson(400, ['error' => 'Username must be 3-24 characters (letters, numbers, ., _, -).']);
    }
    $dnLen = function_exists('mb_strlen') ? mb_strlen($displayName) : strlen($displayName);
    if ($dnLen < 1 || $dnLen > 32) {
        sendJson(400, ['error' => 'Display name must be 1 to 32 characters.']);
    }
    if (!validateEmail($email)) {
        sendJson(400, ['error' => 'Please enter a valid recovery email address.']);
    }
    if (strlen($password) < 6 || strlen($password) > 72) {
        sendJson(400, ['error' => 'Password must be at least 6 characters.']);
    }

    $result = withFileLock('users', function () use ($USERS_FILE, $username, $displayName, $email, $password): array {
        $db = loadUsersDb();
        foreach ($db['users'] as $u) {
            if (($u['username'] ?? '') === $username) {
                return ['status' => 409, 'body' => ['error' => 'That username is already taken.']];
            }
            if ($email !== '' && strtolower((string)($u['email'] ?? '')) === $email) {
                return ['status' => 409, 'body' => ['error' => 'That email is already registered.']];
            }
        }
        $isFirst = count($db['users']) === 0;
        $user = [
            'id' => 'usr_' . bin2hex(random_bytes(8)),
            'username' => $username,
            'displayName' => $displayName,
            'email' => $email,
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'role' => $isFirst ? 'admin' : 'user',
            'status' => $isFirst ? 'approved' : 'pending',
            'tokenVersion' => 1,
            'createdAtISO' => gmdate('Y-m-d\TH:i:s.000\Z'),
        ];
        $db['users'][] = $user;
        writeJsonAtomic($USERS_FILE, $db);

        if (!isApproved($user)) {
            return [
                'status' => 200,
                'body' => [
                    'ok' => true,
                    'pending' => true,
                    'message' => 'Account created. Ask admin to approve it.',
                ],
            ];
        }
        $token = signToken($user, $db['jwtSecret']);
        return ['status' => 200, 'body' => ['ok' => true, 'token' => $token, 'user' => publicUser($user)]];
    });
    sendJson($result['status'], $result['body']);
}

if ($method === 'POST' && $route === 'auth/login') {
    checkAuthRateLimit('login', 20, 900);
    $body = readBodyJson();
    $identifier = strtolower(trim((string)($body['username'] ?? '')));
    $password = (string)($body['password'] ?? '');

    $found = null;
    foreach ($usersDb['users'] as $u) {
        $uName = strtolower((string)($u['username'] ?? ''));
        $uEmail = strtolower((string)($u['email'] ?? ''));
        if ($identifier !== '' && ($uName === $identifier || ($uEmail !== '' && $uEmail === $identifier))) {
            $found = $u;
            break;
        }
    }
    if (!$found || !password_verify($password, (string)($found['passwordHash'] ?? ''))) {
        sendJson(401, ['error' => 'Invalid username/email or password.']);
    }
    if (!isApproved($found)) {
        sendJson(403, ['error' => 'Waiting for admin approval.']);
    }
    $token = signToken($found, $usersDb['jwtSecret']);
    sendJson(200, ['ok' => true, 'token' => $token, 'user' => publicUser($found)]);
}

if ($method === 'GET' && $route === 'auth/me') {
    $user = authenticateRequest($usersDb);
    if (!$user) sendJson(401, ['error' => 'Session expired.']);
    sendJson(200, ['ok' => true, 'user' => publicUser($user)]);
}

if ($method === 'POST' && $route === 'auth/email') {
    $user = authenticateRequest($usersDb);
    if (!$user) sendJson(401, ['error' => 'Please sign in.']);
    $body = readBodyJson();
    $email = strtolower(trim((string)($body['email'] ?? '')));
    if (!validateEmail($email)) {
        sendJson(400, ['error' => 'Please enter a valid email address.']);
    }
    $res = withFileLock('users', function () use ($USERS_FILE, $user, $email): array {
        $db = loadUsersDb();
        foreach ($db['users'] as $u) {
            if (($u['id'] ?? '') !== $user['id'] && strtolower((string)($u['email'] ?? '')) === $email) {
                return ['status' => 409, 'body' => ['error' => 'That email is already used by another account.']];
            }
        }
        $updated = null;
        foreach ($db['users'] as &$u) {
            if (($u['id'] ?? '') === $user['id']) {
                $u['email'] = $email;
                $updated = $u;
                break;
            }
        }
        unset($u);
        if (!$updated) return ['status' => 404, 'body' => ['error' => 'Account not found.']];
        writeJsonAtomic($USERS_FILE, $db);
        return ['status' => 200, 'body' => ['ok' => true, 'user' => publicUser($updated)]];
    });
    sendJson($res['status'], $res['body']);
}

if ($method === 'POST' && $route === 'auth/forgot-password') {
    checkAuthRateLimit('forgot_pw', 6, 900);
    $body = readBodyJson();
    $identifier = strtolower(trim((string)($body['identifier'] ?? '')));
    if ($identifier === '') {
        sendJson(400, ['error' => 'Enter your username or registered email.']);
    }

    $sentEmail = null;
    $sentCode = null;
    $sentName = '';
    withFileLock('users', function () use ($USERS_FILE, $identifier, &$sentEmail, &$sentCode, &$sentName): void {
        $db = loadUsersDb();
        foreach ($db['users'] as &$u) {
            $uName = strtolower((string)($u['username'] ?? ''));
            $uEmail = strtolower((string)($u['email'] ?? ''));
            if ($uName === $identifier || ($uEmail !== '' && $uEmail === $identifier)) {
                if (validateEmail($uEmail)) {
                    $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
                    $u['resetCodeHash'] = hash('sha256', $code);
                    $u['resetExpiresAt'] = time() + 900; // 15 minutes
                    $u['resetAttempts'] = 0;
                    writeJsonAtomic($USERS_FILE, $db);
                    $sentEmail = $uEmail;
                    $sentCode = $code;
                    $sentName = (string)($u['displayName'] ?? $u['username'] ?? 'Athlete');
                }
                break;
            }
        }
        unset($u);
    });

    if ($sentEmail !== null && $sentCode !== null) {
        $host = preg_replace('/[^a-zA-Z0-9.-]/', '', (string)($_SERVER['HTTP_HOST'] ?? 'coachsaitama.my.id')) ?: 'coachsaitama.my.id';
        $host = preg_replace('/^www\./i', '', $host);
        $subject = 'Saitama Coach — Kode Reset Password Anda';
        $message = "Halo {$sentName},\n\n"
            . "Kami menerima permintaan reset kata sandi untuk akun Saitama Coach Anda.\n\n"
            . "Kode Pemulihan 6 Digit: {$sentCode}\n"
            . "Berlaku selama 15 menit.\n\n"
            . "Masukkan kode ini di halaman Reset Password aplikasi Saitama Coach.\n"
            . "Jika Anda tidak merasa meminta reset ini, abaikan email ini.\n\n"
            . "— Saitama Coach";
        $headers = implode("\r\n", [
            "From: Saitama Coach <noreply@{$host}>",
            "Reply-To: noreply@{$host}",
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
        ]);
        @mail($sentEmail, $subject, $message, $headers);
    }

    // Generic response to prevent account enumeration
    sendJson(200, [
        'ok' => true,
        'message' => 'Jika username/email terdaftar dan memiliki email pemulihan, kode 6 digit telah dikirim. Cek Inbox atau folder Spam.',
    ]);
}

if ($method === 'POST' && $route === 'auth/reset-password') {
    checkAuthRateLimit('reset_pw', 10, 900);
    $body = readBodyJson();
    $identifier = strtolower(trim((string)($body['identifier'] ?? '')));
    $code = preg_replace('/\s+/', '', (string)($body['code'] ?? ''));
    $newPassword = (string)($body['newPassword'] ?? '');

    if ($identifier === '' || !preg_match('/^\d{6}$/', $code)) {
        sendJson(400, ['error' => 'Enter a valid username/email and 6-digit code.']);
    }
    if (strlen($newPassword) < 6 || strlen($newPassword) > 72) {
        sendJson(400, ['error' => 'New password must be at least 6 characters.']);
    }

    $res = withFileLock('users', function () use ($USERS_FILE, $identifier, $code, $newPassword): array {
        $db = loadUsersDb();
        foreach ($db['users'] as &$u) {
            $uName = strtolower((string)($u['username'] ?? ''));
            $uEmail = strtolower((string)($u['email'] ?? ''));
            if ($uName !== $identifier && ($uEmail === '' || $uEmail !== $identifier)) {
                continue;
            }
            $storedHash = (string)($u['resetCodeHash'] ?? '');
            $expiresAt = (int)($u['resetExpiresAt'] ?? 0);
            $attempts = (int)($u['resetAttempts'] ?? 0);

            if ($storedHash === '' || $expiresAt <= 0 || time() > $expiresAt) {
                return ['status' => 400, 'body' => ['error' => 'Kode reset sudah kadaluarsa. Minta kode baru.']];
            }
            if ($attempts >= 5) {
                unset($u['resetCodeHash'], $u['resetExpiresAt'], $u['resetAttempts']);
                writeJsonAtomic($USERS_FILE, $db);
                return ['status' => 429, 'body' => ['error' => 'Terlalu banyak percobaan salah. Minta kode reset baru.']];
            }

            if (!hash_equals($storedHash, hash('sha256', $code))) {
                $u['resetAttempts'] = $attempts + 1;
                writeJsonAtomic($USERS_FILE, $db);
                return ['status' => 400, 'body' => ['error' => 'Kode 6 digit salah. Periksa email Anda.']];
            }

            $u['passwordHash'] = password_hash($newPassword, PASSWORD_DEFAULT);
            $u['tokenVersion'] = ((int)($u['tokenVersion'] ?? 1)) + 1;
            unset($u['resetCodeHash'], $u['resetExpiresAt'], $u['resetAttempts']);
            writeJsonAtomic($USERS_FILE, $db);
            return ['status' => 200, 'body' => ['ok' => true, 'message' => 'Password updated. Please sign in.']];
        }
        unset($u);
        return ['status' => 400, 'body' => ['error' => 'Kode reset tidak valid atau akun tidak ditemukan.']];
    });
    sendJson($res['status'], $res['body']);
}

if ($method === 'POST' && $route === 'auth/password') {
    $user = authenticateRequest($usersDb);
    if (!$user) sendJson(401, ['error' => 'Please sign in.']);
    $body = readBodyJson();
    if (!password_verify((string)($body['oldPassword'] ?? ''), (string)($user['passwordHash'] ?? ''))) {
        sendJson(401, ['error' => 'Current password is wrong.']);
    }
    $np = (string)($body['newPassword'] ?? '');
    if (strlen($np) < 6 || strlen($np) > 72) {
        sendJson(400, ['error' => 'Password must be at least 6 characters.']);
    }
    $newToken = withFileLock('users', function () use ($USERS_FILE, $user, $np): ?string {
        $db = loadUsersDb();
        foreach ($db['users'] as &$u) {
            if ($u['id'] === $user['id']) {
                $u['passwordHash'] = password_hash($np, PASSWORD_DEFAULT);
                $u['tokenVersion'] = ((int)($u['tokenVersion'] ?? 1)) + 1;
                writeJsonAtomic($USERS_FILE, $db);
                return signToken($u, $db['jwtSecret']);
            }
        }
        unset($u);
        return null;
    });
    sendJson(200, ['ok' => true, 'token' => $newToken]);
}

if ($method === 'GET' && $route === 'admin/users') {
    requireAdmin($usersDb);
    $rows = [];
    foreach ($usersDb['users'] as $u) {
        $rows[] = array_merge(publicUser($u), [
            'pending' => !isApproved($u),
            'createdAtISO' => $u['createdAtISO'] ?? null,
        ]);
    }
    sendJson(200, ['ok' => true, 'users' => $rows]);
}

if ($method === 'POST' && str_starts_with($route, 'admin/')) {
    $admin = requireAdmin($usersDb);
    $body = readBodyJson();
    $targetId = (string)($body['id'] ?? '');

    $result = withFileLock('users', function () use ($USERS_FILE, $route, $admin, $body, $targetId): array {
        $db = loadUsersDb();
        $targetIdx = null;
        foreach ($db['users'] as $i => $u) {
            if (($u['id'] ?? '') === $targetId) { $targetIdx = $i; break; }
        }
        if ($targetIdx === null) return ['status' => 404, 'body' => ['error' => 'User not found.']];

        if ($route === 'admin/approve') {
            $db['users'][$targetIdx]['status'] = 'approved';
            writeJsonAtomic($USERS_FILE, $db);
            return ['status' => 200, 'body' => ['ok' => true]];
        }
        if ($route === 'admin/reject') {
            if ($targetId === $admin['id']) return ['status' => 400, 'body' => ['error' => 'Cannot remove yourself.']];
            array_splice($db['users'], $targetIdx, 1);
            writeJsonAtomic($USERS_FILE, $db);
            return ['status' => 200, 'body' => ['ok' => true]];
        }
        if ($route === 'admin/update') {
            if (isset($body['username']) && $body['username'] !== '') {
                $nu = strtolower(trim((string)$body['username']));
                if (!validateUsername($nu)) return ['status' => 400, 'body' => ['error' => 'Invalid username.']];
                foreach ($db['users'] as $i => $u) {
                    if ($i !== $targetIdx && ($u['username'] ?? '') === $nu) {
                        return ['status' => 409, 'body' => ['error' => 'Username already taken.']];
                    }
                }
                $db['users'][$targetIdx]['username'] = $nu;
            }
            if (isset($body['displayName']) && $body['displayName'] !== '') {
                $dn = trim((string)$body['displayName']);
                if ($dn === '' || strlen($dn) > 32) return ['status' => 400, 'body' => ['error' => 'Invalid display name.']];
                $db['users'][$targetIdx]['displayName'] = $dn;
            }
            if (isset($body['newPassword']) && $body['newPassword'] !== '') {
                $np = (string)$body['newPassword'];
                if (strlen($np) < 6 || strlen($np) > 72) return ['status' => 400, 'body' => ['error' => 'Password must be at least 6 characters.']];
                $db['users'][$targetIdx]['passwordHash'] = password_hash($np, PASSWORD_DEFAULT);
                $db['users'][$targetIdx]['tokenVersion'] = ((int)($db['users'][$targetIdx]['tokenVersion'] ?? 1)) + 1;
            }
            writeJsonAtomic($USERS_FILE, $db);
            return ['status' => 200, 'body' => ['ok' => true, 'user' => publicUser($db['users'][$targetIdx])]];
        }
        return ['status' => 404, 'body' => ['error' => 'API route not found.']];
    });
    sendJson($result['status'], $result['body']);
}

if ($route === 'state') {
    $user = authenticateRequest($usersDb);
    if (!$user) sendJson(401, ['error' => 'Please sign in.']);
    $filePath = userStatePath((string)$user['id']);

    if ($method === 'GET') {
        sendJson(200, ['ok' => true, 'state' => readJsonFile($filePath)]);
    }
    if ($method === 'PUT' || $method === 'POST') {
        $incoming = readBodyJson();
        $merged = withFileLock('state_' . (string)$user['id'], function () use ($filePath, $incoming): array {
            $existing = readJsonFile($filePath);
            $next = mergeStates($existing, $incoming);
            writeJsonAtomic($filePath, $next);
            return $next;
        });
        sendJson(200, ['ok' => true, 'updatedAtISO' => $merged['updatedAtISO'], 'state' => $merged]);
    }
}

if ($method === 'POST' && $route === 'nudge') {
    $user = authenticateRequest($usersDb);
    if (!$user) sendJson(401, ['error' => 'Please sign in.']);
    checkAuthRateLimit('nudge_' . (string)$user['id'], 30, 900);
    $body = readBodyJson();
    $toUserId = trim((string)($body['toUserId'] ?? ''));
    $msg = trim((string)($body['message'] ?? ''));
    $emoji = trim((string)($body['emoji'] ?? '💪'));
    if ($toUserId === '' || $msg === '') {
        sendJson(400, ['error' => 'Recipient and message required.']);
    }
    if (strlen($msg) > 120) $msg = substr($msg, 0, 120);
    if (strlen($emoji) > 16) $emoji = '💪';

    $nudgesFile = $DATA_DIR . '/nudges.json';
    $entry = withFileLock('nudges', function () use ($nudgesFile, $user, $toUserId, $msg, $emoji): array {
        $list = readJsonFile($nudgesFile);
        if (!is_array($list)) $list = [];
        $item = [
            'id' => 'ndg_' . bin2hex(random_bytes(6)),
            'fromUserId' => (string)$user['id'],
            'fromDisplayName' => (string)$user['displayName'],
            'toUserId' => $toUserId,
            'message' => $msg,
            'emoji' => $emoji,
            'createdAtISO' => gmdate('Y-m-d\TH:i:s.000\Z'),
        ];
        array_unshift($list, $item);
        if (count($list) > 40) $list = array_slice($list, 0, 40);
        writeJsonAtomic($nudgesFile, $list);
        return $item;
    });
    sendJson(200, ['ok' => true, 'nudge' => $entry]);
}

if ($method === 'GET' && $route === 'leaderboard') {
    $user = authenticateRequest($usersDb);
    if (!$user) sendJson(401, ['error' => 'Please sign in.']);
    $todayParam = isset($_GET['today']) && is_string($_GET['today']) ? $_GET['today'] : '';
    $todayISO = preg_match('/^\d{4}-\d{2}-\d{2}$/', $todayParam) ? $todayParam : gmdate('Y-m-d');

    $members = [];
    foreach ($usersDb['users'] as $u) {
        if (!isApproved($u)) continue;
        $st = readJsonFile(userStatePath((string)$u['id']));
        $members[] = summarizeUserProgress($u, $st, $todayISO, (string)$user['id']);
    }
    usort($members, function ($a, $b) {
        if ($b['workoutsThisWeek'] !== $a['workoutsThisWeek']) return $b['workoutsThisWeek'] - $a['workoutsThisWeek'];
        if ($b['totalWorkouts'] !== $a['totalWorkouts']) return $b['totalWorkouts'] - $a['totalWorkouts'];
        return $b['currentStreakDays'] - $a['currentStreakDays'];
    });

    $team = [
        'memberCount' => count($members),
        'combinedWorkouts' => array_sum(array_column($members, 'totalWorkouts')),
        'combinedWorkoutsThisWeek' => array_sum(array_column($members, 'workoutsThisWeek')),
        'combinedRunKm' => round(array_sum(array_column($members, 'totalRunKm')), 1),
        'combinedKcal' => array_sum(array_column($members, 'totalKcal')),
        'combinedMinutes' => array_sum(array_column($members, 'totalMinutes')),
    ];

    $allNudges = readJsonFile($DATA_DIR . '/nudges.json');
    $recentNudges = is_array($allNudges) ? array_slice($allNudges, 0, 8) : [];

    sendJson(200, ['ok' => true, 'todayISO' => $todayISO, 'team' => $team, 'members' => $members, 'nudges' => $recentNudges]);
}

// =====================================================================
// REAL AI FOOD VISION (Gemini 2.5 Flash Multimodal via native PHP cURL)
// =====================================================================
function loadAiConfig(string $dataDir): array {
    $cfg = readJsonFile($dataDir . '/ai_config.json');
    $envKey = getenv('GEMINI_API_KEY');
    $key = '';
    if (is_array($cfg) && is_string($cfg['geminiApiKey'] ?? null) && trim($cfg['geminiApiKey']) !== '') {
        $key = trim($cfg['geminiApiKey']);
    } elseif (is_string($envKey) && trim($envKey) !== '') {
        $key = trim($envKey);
    }
    $model = (is_array($cfg) && is_string($cfg['model'] ?? null) && trim($cfg['model']) !== '')
        ? trim($cfg['model'])
        : 'gemini-2.5-flash';
    return ['geminiApiKey' => $key, 'model' => $model];
}

if ($method === 'GET' && $route === 'ai/status') {
    $user = authenticateRequest($usersDb);
    if (!$user) sendJson(401, ['error' => 'Please sign in.']);
    $cfg = loadAiConfig($DATA_DIR);
    sendJson(200, [
        'ok' => true,
        'configured' => $cfg['geminiApiKey'] !== '',
        'model' => $cfg['model'],
        'isAdmin' => ($user['role'] ?? 'member') === 'admin',
    ]);
}

if ($method === 'POST' && $route === 'admin/ai-config') {
    $user = authenticateRequest($usersDb);
    if (!$user || ($user['role'] ?? 'member') !== 'admin') {
        sendJson(403, ['error' => 'Admin access required.']);
    }
    $body = readBodyJson();
    $apiKey = trim((string)($body['geminiApiKey'] ?? ''));
    $model = trim((string)($body['model'] ?? 'gemini-2.5-flash'));
    if (!preg_match('/^[a-zA-Z0-9._-]{3,64}$/', $model)) {
        $model = 'gemini-2.5-flash';
    }
    $aiFile = $DATA_DIR . '/ai_config.json';
    withFileLock('ai_config', function () use ($aiFile, $apiKey, $model): void {
        writeJsonAtomic($aiFile, [
            'geminiApiKey' => $apiKey,
            'model' => $model,
            'updatedAtISO' => gmdate('Y-m-d\TH:i:s.000\Z'),
        ]);
    });
    sendJson(200, [
        'ok' => true,
        'configured' => $apiKey !== '',
        'model' => $model,
    ]);
}

if ($method === 'POST' && $route === 'food/analyze') {
    $user = authenticateRequest($usersDb);
    if (!$user) sendJson(401, ['error' => 'Please sign in.']);
    checkAuthRateLimit('food_scan_' . (string)$user['id'], 30, 900);

    $cfg = loadAiConfig($DATA_DIR);
    if ($cfg['geminiApiKey'] === '') {
        sendJson(200, [
            'ok' => false,
            'code' => 'AI_KEY_NOT_CONFIGURED',
            'error' => 'Gemini API Key belum diatur oleh Admin di menu Profil -> AI Food Vision.',
        ]);
    }
    if (!function_exists('curl_init')) {
        sendJson(500, ['ok' => false, 'error' => 'Server PHP cURL extension is unavailable.']);
    }

    $body = readBodyJson();
    $imgB64 = trim((string)($body['imageBase64'] ?? ''));
    $mime = trim((string)($body['mimeType'] ?? 'image/jpeg'));
    $lang = (string)($body['lang'] ?? 'id') === 'en' ? 'en' : 'id';

    if (str_starts_with($imgB64, 'data:')) {
        $parts = explode(',', $imgB64, 2);
        $imgB64 = $parts[1] ?? '';
    }
    if ($imgB64 === '' || strlen($imgB64) > 3600000) {
        sendJson(400, ['ok' => false, 'error' => 'Foto makanan tidak valid atau terlalu besar (maks 2.5 MB).']);
    }
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        $mime = 'image/jpeg';
    }

    $langHint = $lang === 'id'
        ? 'Use natural Indonesian names for Indonesian & general dishes (e.g., Nasi Putih, Dada Ayam Bakar, Tempe Goreng, Tumis Kangkung, Telur Dadar).'
        : 'Use clear English food item names.';

    $prompt = "You are a registered sports dietitian and computer-vision food nutrition analyst. "
        . "Inspect the provided photo carefully. {$langHint} "
        . "If the image does NOT contain any food or beverage, set isFood=false and items=[]. "
        . "If food or drink is present, identify EVERY visible distinct food component on the plate/bowl/cup, estimate realistic portion weight in grams, "
        . "provide accurate 2D bounding boxes in normalized 0..1000 coordinates as box_2d: [ymin, xmin, ymax, xmax] for each item, "
        . "and calculate total calories (kcal), proteinG, carbsG, fatG, and estimated micronutrients (vitAPct, vitCPct, calciumPct, ironPct, magnesiumPct as % of daily value). "
        . "Return ONLY valid JSON matching this exact schema: "
        . "{\"isFood\":true,\"dishName\":\"string\",\"confidencePct\":92,\"totalKcal\":540,\"proteinG\":44,\"carbsG\":42,\"fatG\":18,\"notes\":\"short nutrition tip\",\"items\":[{\"name\":\"string\",\"grams\":150,\"kcal\":260,\"proteinG\":32,\"carbsG\":0,\"fatG\":12,\"box_2d\":[200,120,600,520]}]}";

    $payload = [
        'contents' => [
            [
                'role' => 'user',
                'parts' => [
                    ['text' => $prompt],
                    [
                        'inline_data' => [
                            'mime_type' => $mime,
                            'data' => $imgB64,
                        ],
                    ],
                ],
            ],
        ],
        'generationConfig' => [
            'temperature' => 0.2,
            'responseMimeType' => 'application/json',
        ],
    ];

    $url = 'https://generativelanguage.googleapis.com/v1beta/models/'
        . rawurlencode($cfg['model'])
        . ':generateContent?key='
        . rawurlencode($cfg['geminiApiKey']);

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 25,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_SLASHES),
    ]);
    $rawResp = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($rawResp === false || $httpCode >= 400) {
        $errDetail = $curlErr !== '' ? $curlErr : "Gemini HTTP {$httpCode}";
        if (is_string($rawResp)) {
            $decodedErr = json_decode($rawResp, true);
            if (is_array($decodedErr) && isset($decodedErr['error']['message'])) {
                $errDetail = (string)$decodedErr['error']['message'];
            }
        }
        sendJson(502, ['ok' => false, 'code' => 'AI_UPSTREAM_ERROR', 'error' => 'Gagal menghubungi AI Vision: ' . $errDetail]);
    }

    $respJson = json_decode((string)$rawResp, true);
    $textOut = $respJson['candidates'][0]['content']['parts'][0]['text'] ?? '';
    if (!is_string($textOut) || trim($textOut) === '') {
        sendJson(502, ['ok' => false, 'error' => 'AI Vision tidak mengembalikan hasil analisis.']);
    }

    $cleanText = trim($textOut);
    if (str_starts_with($cleanText, '```')) {
        $cleanText = preg_replace('/^```(?:json)?\s*|\s*```$/i', '', $cleanText) ?? $cleanText;
    }
    $parsed = json_decode(trim($cleanText), true);
    if (!is_array($parsed)) {
        sendJson(502, ['ok' => false, 'error' => 'Format respons AI Vision tidak valid. Coba foto ulang dengan pencahayaan lebih jelas.']);
    }

    $isFood = (bool)($parsed['isFood'] ?? false);
    $rawItems = is_array($parsed['items'] ?? null) ? $parsed['items'] : [];
    $cleanItems = [];
    foreach (array_slice($rawItems, 0, 8) as $it) {
        if (!is_array($it)) continue;
        $box = is_array($it['box_2d'] ?? null) && count($it['box_2d']) === 4
            ? [
                max(0, min(1000, (int)$it['box_2d'][0])),
                max(0, min(1000, (int)$it['box_2d'][1])),
                max(0, min(1000, (int)$it['box_2d'][2])),
                max(0, min(1000, (int)$it['box_2d'][3])),
            ]
            : null;
        $cleanItems[] = [
            'name' => trim((string)($it['name'] ?? 'Makanan')),
            'grams' => max(1, (int)round((float)($it['grams'] ?? 100))),
            'kcal' => max(0, (int)round((float)($it['kcal'] ?? 0))),
            'proteinG' => max(0, (int)round((float)($it['proteinG'] ?? 0))),
            'carbsG' => max(0, (int)round((float)($it['carbsG'] ?? 0))),
            'fatG' => max(0, (int)round((float)($it['fatG'] ?? 0))),
            'box_2d' => $box,
        ];
    }

    $sumKcal = max(0, (int)round((float)($parsed['totalKcal'] ?? array_sum(array_column($cleanItems, 'kcal')))));
    $sumProt = max(0, (int)round((float)($parsed['proteinG'] ?? array_sum(array_column($cleanItems, 'proteinG')))));
    $sumCarb = max(0, (int)round((float)($parsed['carbsG'] ?? array_sum(array_column($cleanItems, 'carbsG')))));
    $sumFat = max(0, (int)round((float)($parsed['fatG'] ?? array_sum(array_column($cleanItems, 'fatG')))));

    sendJson(200, [
        'ok' => true,
        'provider' => 'gemini_vision',
        'model' => $cfg['model'],
        'isFood' => $isFood,
        'dishName' => trim((string)($parsed['dishName'] ?? ($cleanItems[0]['name'] ?? 'Makanan Terdeteksi'))),
        'confidencePct' => max(50, min(99, (int)round((float)($parsed['confidencePct'] ?? 90)))),
        'totalKcal' => $sumKcal,
        'proteinG' => $sumProt,
        'carbsG' => $sumCarb,
        'fatG' => $sumFat,
        'notes' => trim((string)($parsed['notes'] ?? '')),
        'items' => $cleanItems,
    ]);
}

sendJson(404, ['error' => 'API route not found.']);
