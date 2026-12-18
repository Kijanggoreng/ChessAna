<?php
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Kijanggoreng
$C = require __DIR__.'/../config.php';
header("Content-Security-Policy: default-src 'self'; img-src 'self' data:"); // the browser blocks every outside request
$v = max(array_map('filemtime', array_merge(glob(__DIR__.'/js/*.js'), [__DIR__.'/style.css'])));
?><!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#161513"><title>ChessAna</title><link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="manifest" href="manifest.webmanifest"><link rel="stylesheet" href="style.css?<?= $v ?>"></head>
<body data-user="<?= htmlspecialchars($C['username']) ?>" data-cpu="<?= max(1,(int)shell_exec('nproc')) ?>">
<div id="app">
<header><button id="back" class="icon" aria-label="Back"></button><b id="title">ChessAna</b><span id="depth" class="chip" hidden></span><button id="gear" class="icon" aria-label="Settings"></button></header>
<div id="progress"><i></i></div>
<main id="main"></main>
<nav id="nav" hidden></nav>
</div>
<div id="layer"></div><div id="toast"></div>
<input id="file" type="file" accept=".pgn,text/plain,application/x-chess-pgn" hidden>
<?php foreach (['strings','coaches','i18n','ui','sound','avatars','board','analysis','app'] as $js): ?><script src="js/<?= $js ?>.js?<?= $v ?>"></script>
<?php endforeach ?></body></html>
