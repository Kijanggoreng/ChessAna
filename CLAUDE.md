# Notes for Claude (and other coding assistants)

## What this is
Offline chess analyzer: `engine/main.cpp` (C++17 core), `public/api.php` (thin JSON API), `public/js` (vanilla JS UI, no build step), Stockfish as a separate UCI process.

## Commands
- `make test` : core tests and translation check
- `CHESSANA_BIN=$PWD/chessana bash run.sh` : run without installing
- `CHESSANA_SF=/path/to/engine` : use another UCI engine

## Rules
- Licensing: own code is Apache-2.0 (header `SPDX-License-Identifier: Apache-2.0`). Stockfish stays a separate process. Never copy code or art from Chess.com or other apps; third-party files go in THIRD_PARTY_NOTICES.md.
- The only online feature is the database downloader (`download.php`); the browser itself makes no outside requests.
- Code, comments, commit messages and docs are in English.
- No external requests from the app, no CDN, no npm dependencies at runtime. Keep the Content-Security-Policy.
- No native form widgets (select, checkbox, range, alert, confirm, prompt). Use the helpers in `public/js/ui.js`. The hidden file input is the one exception.
- Every user-visible string goes through `t()` with all languages in `public/js/strings.js`. Coach lines live in `coaches.js`.
- The C++ core and PHP return error codes (`E_...`), never prose. Translate them in `strings.js` as `err.E_...`.
- Coaches are original characters. Do not add real people (names or likenesses).
- Phones matter: one engine at a time (`engineCall`), respect the power modes.
- User text is inserted with `textContent` / `h()`, never `innerHTML`.
- The Android port ([ChessAna-Android](https://github.com/Kijanggoreng/ChessAna-Android)) builds from this repo and re-implements `public/api.php` and `download.php` in Go. Keep the JSON API (actions, fields, `E_...` codes) and the `chessana` command line backward compatible, or tell the owner.
- Do not commit `data/db`, `data/cache`, saved games or PGN files.
