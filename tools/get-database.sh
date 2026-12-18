#!/bin/bash
# SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
# Fill the game database with real player games from the public Lichess database (CC0).
# Needs internet once; everything is offline afterwards.
# Usage: bash tools/get-database.sh [YYYY-MM] [MIN_ELO] [MAX_GAMES]
set -e
cd "$(dirname "$0")/.."
MONTH="${1:-2015-01}"; MIN_ELO="${2:-1800}"; LIMIT="${3:-100000}"
BIN="${CHESSANA_BIN:-/usr/local/bin/chessana}"
URL="https://database.lichess.org/standard/lichess_db_standard_rated_${MONTH}.pgn.zst"
[[ "$MONTH" =~ ^20[0-9]{2}-(0[1-9]|1[0-2])$ ]] || { echo "MONTH must look like 2015-01"; exit 1; }
[[ "$MIN_ELO" =~ ^[0-9]+$ && "$LIMIT" =~ ^[0-9]+$ ]] || { echo "MIN_ELO and MAX_GAMES must be numbers"; exit 1; }
[ -x "$BIN" ] || { echo "Run 'bash install.sh' first."; exit 1; }
for c in curl zstd; do command -v "$c" >/dev/null || { echo "Missing '$c'. Install it: apt-get install $c"; exit 1; }; done
curl -sfIL "$URL" >/dev/null || { echo "Cannot reach $URL (check the month and your connection)."; exit 1; }
echo "Streaming $URL"
echo "Keeping up to $LIMIT games where both players are rated $MIN_ELO or higher."
mkdir -p data/db
# the download stops by itself once enough games are in, so curl/zstd may report a broken pipe
curl -sfL "$URL" | zstd -dcq 2>/dev/null | "$BIN" import db=data/db min_elo="$MIN_ELO" limit="$LIMIT"
echo; echo "Done."
