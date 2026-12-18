<?php
return [
  // binary lives outside /sdcard (Android sdcard storage cannot execute programs)
  'bin'      => getenv('CHESSANA_BIN') ?: '/usr/local/bin/chessana',
  'sf'       => getenv('CHESSANA_SF') ?: '/usr/games/stockfish',     // Debian: apt install stockfish
  'syzygy'   => '',                      // Syzygy tablebase folder (optional)
  'max_hash' => 1024,                    // MB
  'username' => '',                      // your player name: that side is shown at the bottom
];
