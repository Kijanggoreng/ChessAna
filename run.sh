#!/bin/bash
# SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
# Open http://localhost:8000
# To use it from another device on the same Wi-Fi: HOST=0.0.0.0 bash run.sh  (only on networks you trust)
cd "$(dirname "$0")"
PHP_CLI_SERVER_WORKERS=4 exec php -S "${HOST:-127.0.0.1}:${PORT:-8000}" -t public
