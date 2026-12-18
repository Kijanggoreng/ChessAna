#!/bin/bash
# SPDX-License-Identifier: Apache-2.0
# Tests for the C++ core. Usage: bash tests/core.sh ./chessana
set -u
cd "$(dirname "$0")/.."
BIN="$(realpath "${1:-./chessana}")"; TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT; FAIL=0
check(){ if echo "$2" | grep -qF -- "$3"; then echo "ok    $1"; else echo "FAIL  $1: $2" | cut -c1-300; FAIL=1; fi; }
START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
check "parse PGN"        "$(echo '1. e4 c6 2. d4 d5' | "$BIN" parse)" '"san":"d5"'
check "opening name"     "$(echo '1. e4 c6 2. d4 d5 3. Nd2 dxe4 4. Nxe4 Nd7' | "$BIN" parse)" 'Karpov Variation'
check "illegal move"     "$(echo '1. e4 e4' | "$BIN" parse)" 'E_MOVE|2|e4'
check "comments skipped" "$(echo '1. e4 {[%eval 0.2]} (1. d4) e5 $1 2. Nf3!' | "$BIN" parse)" '"san":"Nf3"'
check "promotion"        "$(printf '8/P6k/8/8/8/8/8/K7 w - - 0 1\na7a8q\n' | "$BIN" step)" '"san":"a8=Q"'
check "bad position"     "$(printf '8/8/8/8/8/8/8/8 w - - 0 1\n\n' | "$BIN" step)" 'E_FEN'
G='[White "A"]\n[Black "B"]\n[WhiteElo "2100"]\n[BlackElo "2000"]\n[Result "1-0"]\n\n1. e4 e5 1-0\n'
check "import"           "$(printf "$G" | "$BIN" import db="$TMP/db")" '"added":1'
check "duplicate"        "$(printf "$G" | "$BIN" import db="$TMP/db")" '"added":0'
check "elo filter"       "$(printf "$G" | "$BIN" import db="$TMP/db2" min_elo=2050)" '"added":0'
check "explorer"         "$(echo "$START" | "$BIN" explore db="$TMP/db")" '"w":1'
check "sample game"      "$(echo "$START" | "$BIN" explore db="$TMP/db")" '"moves":"e4 e5"'
S="$PWD/tests/sample.pgn"
check "speed filter"     "$("$BIN" import "$S" db="$TMP/db3" speeds=bullet limit=1000000)" '"added"'
N1=$("$BIN" import "$S" db="$TMP/a" | grep -o '"added":[0-9]*')
N2=$("$BIN" import "$S" db="$TMP/b" speeds=blitz | grep -o '"added":[0-9]*')
if [ "$N1" != "$N2" ] && [ "$N2" != '"added":0' ]; then echo "ok    speed filter narrows ($N1 -> $N2)"; else echo "FAIL  speed filter: $N1 $N2"; FAIL=1; fi
check "max elo"          "$("$BIN" import "$S" db="$TMP/c" max_elo=1250)" '"added"'
check "game limit"       "$("$BIN" import "$S" db="$TMP/d" limit=10)" '"added":10,"skipped":0,"total":10,"stopped":"limit"'
check "space limit"      "$("$BIN" import "$S" db="$TMP/e" max_mb=0)" '"stopped":""'
check "db stats"         "$("$BIN" stats db="$TMP/d")" '"games":10'
check "second import adds" "$("$BIN" import "$S" db="$TMP/d" limit=20)" '"total":30'
echo "garbage" > "$TMP/d/index.cdb"
check "damaged db"       "$("$BIN" import "$S" db="$TMP/d")" 'E_DBBAD'
g++ -std=c++17 -O2 -Iengine -o "$TMP/fish" tests/fakefish.cpp
check "engine protocol"  "$(echo "$START" | "$BIN" eval sf="$TMP/fish" value=50)" '"bestmove"'
check "missing engine"   "$(echo "$START" | "$BIN" eval sf=/nonexistent 2>/dev/null)" 'E_ENGINE'
exit $FAIL
