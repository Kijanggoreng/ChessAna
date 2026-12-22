<?php
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Kijanggoreng
// Background downloader. Started by public/api.php (action dl_start) or by hand:
//   php download.php data/jobs/job.json
// It streams games from Lichess / Chess.com straight into the C++ importer, so no PGN file is ever stored.
// This is the only part of ChessAna that talks to the internet, and only when you start a download.
if (PHP_SAPI !== 'cli') exit;
$jobFile = $argv[1] ?? exit(1);
$job = json_decode(file_get_contents($jobFile), true) ?: exit(1);
$C = require __DIR__.'/config.php';
$dir = dirname($jobFile);
$P = $job['params'];
$UA = 'ChessAna/1.0 (+https://github.com/Kijanggoreng/ChessAna)';
function save($file, array $j) { file_put_contents($file.'.tmp', json_encode($j)); rename($file.'.tmp', $file); }
function finish($file, $job, $state, $err = '') { $job['state'] = $state; $job['error'] = $err; $job['ended'] = time(); save($file, $job); exit; }
function cancelled($dir) { return is_file("$dir/cancel"); }
$job['state'] = 'running'; $job['pid'] = getmypid(); save($jobFile, $job);

$limit = max(1, min(5000000, (int)($P['limit'] ?? 100000)));
$args = [$C['bin'], 'import', 'db='.dirname($dir).'/db', 'book='.dirname($dir).'/openings', "limit=$limit",
  'min_elo='.(int)($P['min_elo'] ?? 0), 'max_elo='.(int)($P['max_elo'] ?? 0), 'plies='.(int)($P['plies'] ?? 40),
  'max_mb='.(int)($P['max_mb'] ?? 0), 'progress='.$dir.'/progress.json', 'cancel='.$dir.'/cancel'];
$speeds = array_values(array_intersect((array)($P['speeds'] ?? []), ['bullet','blitz','rapid','classical','daily']));
if ($speeds) $args[] = 'speeds='.implode(',', $speeds);
if (!empty($P['rated'])) $args[] = 'rated=1';
if (!empty($P['eco']) && preg_match('/^[A-E][0-9]{0,2}$/', $P['eco'])) $args[] = 'eco='.$P['eco'];

// every source becomes one shell command that prints PGN
$cmds = []; $probe = ''; // $probe: first URL, asked again for its HTTP status when nothing came back
$curl = 'curl -sfL --max-time 7200 -A '.escapeshellarg($UA).' ';
$name = $P['user'] ?? '';
switch ($P['source'] ?? '') {
case 'lichess_month':
  if (!preg_match('/^(20[0-9]{2})-(0[1-9]|1[0-2])$/', $P['month'] ?? '')) finish($jobFile, $job, 'error', 'E_INPUT');
  $url = "https://database.lichess.org/standard/lichess_db_standard_rated_{$P['month']}.pgn.zst";
  $cap = max(10, min(100000, (int)($P['download_mb'] ?? 500))) * 1048576;
  $probe = $url;
  $cmds[] = $curl.escapeshellarg($url)." | head -c $cap | zstd -dcq 2>/dev/null"; break;
case 'lichess_user':
  if (!preg_match('/^[A-Za-z0-9_-]{2,30}$/', $name)) finish($jobFile, $job, 'error', 'E_INPUT');
  $q = ['max' => $limit, 'opening' => 'true', 'clocks' => 'false', 'evals' => 'false'];
  if (!empty($P['rated'])) $q['rated'] = 'true';
  $map = ['daily' => 'correspondence']; $perf = array_map(fn($s) => $map[$s] ?? $s, $speeds);
  if ($perf) $q['perfType'] = implode(',', $perf);
  if (!empty($P['months'])) $q['since'] = (time() - (int)$P['months'] * 30 * 86400) * 1000;
  $probe = "https://lichess.org/api/games/user/$name?".http_build_query($q);
  $cmds[] = $curl.escapeshellarg($probe); break;
case 'chesscom_user':
  if (!preg_match('/^[A-Za-z0-9_-]{2,30}$/', $name)) finish($jobFile, $job, 'error', 'E_INPUT');
  $user = strtolower($name);
  $list = json_decode((string)shell_exec($curl.escapeshellarg("https://api.chess.com/pub/player/$user/games/archives")), true);
  if (!is_array($list) || !isset($list['archives'])) finish($jobFile, $job, 'error', 'E_NOUSER');
  $months = array_reverse($list['archives']); // newest first
  if (!empty($P['months'])) $months = array_slice($months, 0, (int)$P['months']);
  foreach ($months as $m) if (!$probe && preg_match('#^https://api\.chess\.com/pub/player/[a-z0-9_-]+/games/\d{4}/\d{2}$#', $m)) $probe = "$m/pgn";
  foreach ($months as $m) if (preg_match('#^https://api\.chess\.com/pub/player/[a-z0-9_-]+/games/\d{4}/\d{2}$#', $m)) $cmds[] = $curl.escapeshellarg("$m/pgn"); break;
default: finish($jobFile, $job, 'error', 'E_INPUT');
}
if (getenv('CHESSANA_TEST_PGN')) $cmds = ['cat '.escapeshellarg(getenv('CHESSANA_TEST_PGN'))]; // used by tests/e2e.js only
if (!$cmds) finish($jobFile, $job, 'error', 'E_NOUSER');

$imp = proc_open($args, [0 => ['pipe','r'], 1 => ['pipe','w'], 2 => ['file','/dev/null','w']], $io);
if (!$imp) finish($jobFile, $job, 'error', 'E_CORE');
$open = true; $got = 0; $first = true;
foreach ($cmds as $c) {
  if (!$open || cancelled($dir)) break;
  if (!$first && ($P['source'] ?? '') === 'chesscom_user') usleep(400000); // be polite to the API
  $first = false;
  $src = popen($c, 'r');
  while ($open && !feof($src)) {
    $buf = fread($src, 65536);
    if ($buf === false || $buf === '') continue;
    $got += strlen($buf);
    if (@fwrite($io[0], $buf) === false) { $open = false; break; } // importer stopped: limit, space or cancel
  }
  pclose($src);
  fwrite($io[0], "\n\n");
}
@fclose($io[0]);
$out = json_decode(stream_get_contents($io[1]), true); proc_close($imp);
$job['result'] = $out; $job['bytes'] = $got;
if (cancelled($dir)) finish($jobFile, $job, 'cancelled');
if (!is_array($out) || empty($out['ok'])) finish($jobFile, $job, 'error', $out['error'] ?? 'E_CORE');
$stop = $out['stopped'] ?? '';
if (!$out['added'] && !$stop && !$got) { // curl -f hides the reason: ask once more for the HTTP status
  $code = $probe && !getenv('CHESSANA_TEST_PGN') ? (int)shell_exec('curl -s -o /dev/null -w %{http_code} --max-time 20 -r 0-0 -A '.escapeshellarg($UA).' '.escapeshellarg($probe)) : 0;
  finish($jobFile, $job, 'error', $code === 429 ? 'E_RATELIMIT' : ($code === 404 ? 'E_NOTFOUND' : 'E_NETWORK')); }
finish($jobFile, $job, $stop === 'cancel' || cancelled($dir) ? 'cancelled' : 'done');
