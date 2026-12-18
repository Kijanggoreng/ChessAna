# Installing

## Debian / Ubuntu
    bash install.sh   # installs php-cli, g++, stockfish, curl, zstd and builds the core
    bash run.sh       # http://localhost:8000

Run `install.sh` again after updating, because the C++ core has to be rebuilt.

## Android (Debian in Termux / proot)
Use the same commands inside Debian, then open `http://localhost:8000` in your phone's browser. The binary is installed to `/usr/local/bin` because Android's shared storage cannot execute programs.

## Downloading games
Needs `curl` (and `zstd` for Lichess monthly files); `install.sh` installs both. Without internet everything else still works.

## Settings
`config.php` sets the paths to the core and Stockfish, the Syzygy folder, the maximum hash and a default player name.

## Problems
| Message | Fix |
|---|---|
| The C++ core isn't built yet | `bash install.sh` |
| Stockfish stopped or could not start | check `sf` in `config.php` (Debian: `/usr/games/stockfish`) |
| Couldn't write data | make the `data/` folder writable |
| Phone gets warm | Settings, Engine power, Cool |
