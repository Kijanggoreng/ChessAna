#!/bin/bash
# SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
# Install on Debian/Ubuntu. Internet is only needed here; the app itself runs offline.
set -e
cd "$(dirname "$0")"
SUDO=""; [ "$(id -u)" = 0 ] || SUDO=sudo
$SUDO apt-get update
$SUDO apt-get install -y php-cli g++ make stockfish curl zstd
$SUDO g++ -std=c++17 -O2 -o /usr/local/bin/chessana engine/main.cpp
/usr/local/bin/chessana parse </dev/null | grep -q . && echo "C++ core works."
rm -f chessana
echo "Done. Start with: bash run.sh"
