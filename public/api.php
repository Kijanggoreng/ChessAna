<?php
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Kijanggoreng
$C = require __DIR__.'/../config.php';
header('Content-Type: application/json');
function fail($m){ echo json_encode(['ok'=>false,'error'=>$m]); exit; }
// JSON POST only, so other websites cannot make this server do work
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) fail('E_DENIED');
$r = json_decode(file_get_contents('php://input', false, null, 0, 6000000), true) ?: fail('E_INPUT');
set_time_limit(0);
$data = __DIR__.'/../data';
foreach (['db','cache','jobs'] as $d) if (!is_dir("$data/$d")) @mkdir("$data/$d", 0775, true);
$action = $r['action'] ?? '';

function core(array $args, string $stdin, bool $nice = false) {
  global $C, $data;
  if (!is_executable($C['bin'])) fail('E_NOTBUILT');
  $cmd = array_merge($nice ? ['nice','-n','12'] : [], [$C['bin']], $args, ['book='.$data.'/openings', 'db='.$data.'/db']);
  $p = proc_open($cmd, [['pipe','r'],['pipe','w'],['file','/dev/null','w']], $io);
  if (!$p) fail('E_CORE');
  fwrite($io[0], $stdin); fclose($io[0]);
  $out = stream_get_contents($io[1]); proc_close($p);
  return json_decode($out, true) ?: fail('E_CORE');
}
$line = fn($s) => str_replace(["\n","\r"], '', (string)$s);
$store = "$data/saved.json";
$saved = fn() => is_file($store) ? (json_decode(file_get_contents($store), true) ?: []) : [];

switch ($action) {
case 'parse': $out = core(['parse'], (string)($r['pgn'] ?? '')); break;
case 'step':
  $out = core(['step'], $line($r['fen'] ?? '')."\n".preg_replace('/[^a-h1-8qrbn]/', '', (string)($r['move'] ?? ''))."\n"); break;
case 'explore': $out = core(['explore'], $line($r['fen'] ?? '')."\n"); break;
case 'import': $out = core(['import', 'plies=40'], (string)($r['pgn'] ?? ''), true); break;

// ---- database downloads (the only online feature; always started by the user) ----
case 'dbstats': $out = core(['stats'], ''); break;
case 'dl_status':
  $jf = "$data/jobs/job.json"; $job = is_file($jf) ? json_decode(file_get_contents($jf), true) : null;
  if ($job && ($job['state'] ?? '') === 'running' && !(isset($job['pid']) && function_exists('posix_kill') && @posix_kill((int)$job['pid'], 0)) && time() - ($job['started'] ?? 0) > 5) {
    $job['state'] = 'error'; $job['error'] = 'E_CORE'; file_put_contents($jf, json_encode($job)); }
  $pf = "$data/jobs/progress.json"; $prog = is_file($pf) ? json_decode(file_get_contents($pf), true) : null;
  $out = ['ok'=>true, 'job'=>$job, 'progress'=>$prog]; break;
case 'dl_start':
  if (!is_executable($C['bin'])) fail('E_NOTBUILT');
  foreach (($r['params']['source'] ?? '') === 'lichess_month' ? ['curl','zstd'] : ['curl'] as $b) if (!trim((string)shell_exec("command -v $b"))) fail('E_NOTOOL|'.$b);
  // best-effort only: flock() fails on Android shared storage (/sdcard), and the PID check below is what really stops a second job
  $lock = @fopen("$data/jobs/lock", 'c'); if ($lock) @flock($lock, LOCK_EX | LOCK_NB);
  $jf = "$data/jobs/job.json"; $old = is_file($jf) ? json_decode(file_get_contents($jf), true) : null;
  if ($old && ($old['state'] ?? '') === 'running' && isset($old['pid']) && function_exists('posix_kill') && @posix_kill((int)$old['pid'], 0)) fail('E_BUSY');
  foreach (['cancel','progress.json'] as $f) @unlink("$data/jobs/$f");
  $p = (array)($r['params'] ?? []);
  file_put_contents($jf, json_encode(['state'=>'starting', 'started'=>time(), 'params'=>$p]));
  exec('nohup nice -n 10 '.escapeshellarg(PHP_BINARY ?: 'php').' '.escapeshellarg(__DIR__.'/../download.php').' '.escapeshellarg($jf).' >/dev/null 2>&1 &');
  $out = ['ok'=>true]; break;
case 'dl_cancel': file_put_contents("$data/jobs/cancel", '1'); $out = ['ok'=>true]; break;
case 'db_clear':
  foreach (['games.cdb','index.cdb','ids.bin','lock','index.tmp'] as $f) @unlink("$data/db/$f");
  $out = ['ok'=>true]; break;

case 'eval':
  $s = $r['set'] ?? [];
  $num = fn($k,$d,$min,$max) => max($min, min($max, (int)($s[$k] ?? $d)));
  $cpu = max(1, (int)shell_exec('nproc'));
  $time = $num('movetime', 300, 50, 20000); $mpv = $num('multipv', 2, 1, 5);
  $skill = $num('skill', 20, 0, 20); $elo = empty($s['elo']) ? 0 : $num('elo', 0, 1320, 3190);
  $full = $skill === 20 && !$elo;
  $fens = array_slice(array_map($line, (array)($r['fens'] ?? [])), 0, 8);
  $res = []; $todo = []; $engine = null;
  $file = fn($f) => "$data/cache/".md5(implode(' ', array_slice(explode(' ', $f), 0, 5))).'.json';
  foreach ($fens as $i => $f) {
    $c = $full && is_file($file($f)) ? json_decode(file_get_contents($file($f)), true) : null;
    if ($c && $c['time'] >= $time && $c['multipv'] >= $mpv) { $c['res']['fen'] = $f; $c['res']['cached'] = true; $res[$i] = $c['res']; }
    else $todo[$i] = $f;
  }
  if ($todo) {
    $j = core(['eval', "sf={$C['sf']}", "syzygy={$C['syzygy']}", "value=$time", 'threads='.$num('threads',1,1,$cpu),
      'hash='.$num('hash',64,16,$C['max_hash']), "multipv=$mpv", "skill=$skill", "elo=$elo"], implode("\n", $todo)."\n", !empty($s['nice']));
    if (empty($j['ok'])) fail($j['error'] ?? 'E_ENGINE');
    $engine = $j['engine'];
    foreach (array_keys($todo) as $n => $i) {
      $res[$i] = $j['results'][$n];
      if ($full) @file_put_contents($file($todo[$i]), json_encode(['time'=>$time,'multipv'=>$mpv,'res'=>$res[$i]]), LOCK_EX);
    }
  }
  ksort($res); $out = ['ok'=>true, 'engine'=>$engine, 'results'=>array_values($res)]; break;

case 'openings':
  $list = [];
  foreach (range('a','e') as $f) foreach (file("$data/openings/$f.tsv", FILE_IGNORE_NEW_LINES) as $n => $l) {
    $x = explode("\t", $l); if ($n && count($x) === 3) $list[] = $x;
  }
  $out = ['ok'=>true, 'list'=>$list]; break;

// license texts for the About screen: a fixed list, never a path from the request
case 'legal':
  $files = array_merge(['LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md'], array_map(fn($f) => 'LICENSES/'.basename($f), glob(__DIR__.'/../LICENSES/*') ?: []));
  $name = (string)($r['file'] ?? '');
  $out = ['ok'=>true, 'files'=>$files, 'text'=>in_array($name, $files, true) ? (string)file_get_contents(__DIR__.'/../'.$name) : '']; break;

case 'saved': $out = ['ok'=>true, 'list'=>$saved()]; break;
case 'save':
case 'unsave':
  $lock = fopen("$data/saved.lock", 'c'); flock($lock, LOCK_EX);
  $list = $saved(); $id = (string)($r['id'] ?? '');
  $list = array_values(array_filter($list, fn($g) => $g['id'] !== $id));
  if ($action === 'save') array_unshift($list, ['id'=>$id, 'title'=>mb_strcut((string)($r['title'] ?? 'Game'), 0, 200), 'pgn'=>mb_strcut((string)($r['pgn'] ?? ''), 0, 50000), 'date'=>mb_strcut((string)($r['date'] ?? ''), 0, 60)]);
  if (file_put_contents($store, json_encode(array_slice($list, 0, 300)), LOCK_EX) === false) fail('E_WRITE');
  $out = ['ok'=>true]; break;
case 'clearcache':
  foreach (glob("$data/cache/*.json") as $f) @unlink($f);
  $out = ['ok'=>true]; break;
default: fail('E_INPUT');
}
echo json_encode($out);
