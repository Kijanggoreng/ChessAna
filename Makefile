# SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
chessana: engine/main.cpp engine/chess.hpp
	$(CXX) -std=c++17 -O2 -Wall -o $@ engine/main.cpp

test: chessana
	bash tests/core.sh ./chessana
	node tests/i18n.js
	node tests/accuracy.js

clean:
	rm -f chessana tests/fakefish

.PHONY: test clean
