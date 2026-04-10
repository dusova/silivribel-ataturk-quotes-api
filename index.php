<?php
declare(strict_types=1);

define('QUOTES_FILE', __DIR__ . '/quotes.json');

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header('Permissions-Policy: camera=(), microphone=(), geolocation=()');

function respond(int $status, array $data): void
{
    if ($status >= 400) {
        header('Cache-Control: no-store');
    }
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function load_quotes(): array
{
    if (!is_file(QUOTES_FILE) || !is_readable(QUOTES_FILE)) {
        respond(500, ['error' => 'Veri dosyası okunamadı.']);
    }

    $raw  = file_get_contents(QUOTES_FILE);
    $list = json_decode($raw, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        respond(500, ['error' => 'Veri dosyası geçersiz JSON içeriyor.']);
    }

    $indexed = [];
    foreach ($list as $entry) {
        if (isset($entry['date'])) {
            $indexed[$entry['date']] = $entry;
        }
    }
    return $indexed;
}

function find_quote_by_date(array $quotes, string $date): ?array
{
    return $quotes[$date] ?? null;
}

function validate_date_param(string $param): bool
{
    if (!preg_match('/^\d{2}-\d{2}$/', $param)) {
        return false;
    }
    [$month, $day] = explode('-', $param);
    return checkdate((int) $month, (int) $day, 2000);
}

$method = $_SERVER['REQUEST_METHOD'];
$uri    = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($method !== 'GET') {
    respond(405, ['error' => 'Sadece GET metodu desteklenmektedir.']);
}

$base = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME']));
$path = '/' . ltrim(substr($uri, strlen(rtrim($base, '/'))), '/');

if ($path === '/api/today') {
    $tz    = new DateTimeZone('Europe/Istanbul');
    $now   = new DateTimeImmutable('now', $tz);
    $today = $now->format('m-d');

    $quotes = load_quotes();
    $entry  = find_quote_by_date($quotes, $today);

    if ($entry === null) {
        respond(404, ['error' => "Bugüne ({$today}) ait söz bulunamadı.", 'date' => $today]);
    }

    $midnight = new DateTimeImmutable('tomorrow midnight', $tz);
    $ttl = max(1, $midnight->getTimestamp() - $now->getTimestamp());
    header("Cache-Control: public, max-age={$ttl}");

    respond(200, ['date' => $today, 'data' => $entry]);
}

if (preg_match('#^/api/date/(?P<date>[^/]+)$#', $path, $matches)) {
    $param = $matches['date'];

    if (!validate_date_param($param)) {
        respond(400, [
            'error' => 'Geçersiz tarih formatı. Beklenen format: MM-DD (örn: 10-29).',
            'given' => htmlspecialchars($param, ENT_QUOTES, 'UTF-8'),
        ]);
    }

    $quotes = load_quotes();
    $entry  = find_quote_by_date($quotes, $param);

    if ($entry === null) {
        respond(404, ['error' => "{$param} tarihine ait söz bulunamadı.", 'date' => $param]);
    }

    header('Cache-Control: public, max-age=31536000, immutable');

    respond(200, ['date' => $param, 'data' => $entry]);
}

if ($path === '/api/random') {
    $quotes = load_quotes();
    if (empty($quotes)) {
        respond(500, ['error' => 'Veri bulunamadı.']);
    }
    $keys  = array_keys($quotes);
    $date  = $keys[array_rand($keys)];
    header('Cache-Control: no-store');
    respond(200, ['date' => $date, 'data' => $quotes[$date]]);
}

if ($path === '/api/list') {
    $quotes = load_quotes();
    $dates  = array_keys($quotes);
    sort($dates);
    header('Cache-Control: public, max-age=3600');
    respond(200, ['count' => count($dates), 'dates' => $dates]);
}

if (preg_match('#^/api/theme/(?P<theme>[^/]+)$#', $path, $matches)) {
    $theme    = urldecode($matches['theme']);
    $quotes   = load_quotes();
    $filtered = array_values(array_filter($quotes, function ($entry) use ($theme) {
        return isset($entry['theme'])
            && mb_strtolower($entry['theme'], 'UTF-8') === mb_strtolower($theme, 'UTF-8');
    }));

    if (empty($filtered)) {
        respond(404, [
            'error' => "'{$theme}' temasına ait söz bulunamadı.",
            'theme' => htmlspecialchars($theme, ENT_QUOTES, 'UTF-8'),
        ]);
    }

    header('Cache-Control: public, max-age=3600');
    respond(200, ['theme' => $theme, 'count' => count($filtered), 'data' => $filtered]);
}

if ($path === '/api/search') {
    $q = trim($_GET['q'] ?? '');
    if ($q === '' || mb_strlen($q, 'UTF-8') < 2) {
        respond(400, ['error' => 'Arama terimi en az 2 karakter olmalıdır.']);
    }
    if (mb_strlen($q, 'UTF-8') > 100) {
        respond(400, ['error' => 'Arama terimi en fazla 100 karakter olabilir.']);
    }

    $quotes  = load_quotes();
    $results = [];
    foreach ($quotes as $date => $entry) {
        if (mb_stripos($entry['quote']   ?? '', $q, 0, 'UTF-8') !== false ||
            mb_stripos($entry['context'] ?? '', $q, 0, 'UTF-8') !== false ||
            mb_stripos($entry['theme']   ?? '', $q, 0, 'UTF-8') !== false) {
            $results[] = ['date' => $date] + $entry;
        }
    }

    header('Cache-Control: no-store');
    respond(200, ['query' => $q, 'count' => count($results), 'data' => $results]);
}

respond(404, ['error' => 'Geçersiz endpoint. Mevcut uç noktalar: /api/today, /api/date/{MM-DD}, /api/random, /api/list, /api/theme/{tema}, /api/search?q=...']);
