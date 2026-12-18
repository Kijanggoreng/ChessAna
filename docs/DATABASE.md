# Game database

The explorer answers "has this position been played, and how did it go?" from a local index. **No games are shipped with ChessAna**; you choose what goes in.

## Adding games
**From the app** (Game Database → Download games): Lichess month, Lichess player, Chess.com player. Filters: time control, minimum and maximum rating, rated only (Lichess), number of games, disk space limit, last N months (players), download limit (Lichess month). Progress is live and **Stop** keeps what was already added. Online use follows Settings → Online downloads (ask / Wi-Fi only / allow).

**Your own PGN:** Game Database → Import a PGN file, or from a terminal:

    chessana import games.pgn db=data/db min_elo=1800 speeds=blitz,rapid limit=50000

**Script:** `bash tools/get-database.sh 2015-01 1800 100000` streams a Lichess month with the same importer.

Options for `import`: `min_elo`, `max_elo`, `speeds` (bullet, blitz, rapid, classical, daily), `eco` (prefix such as `B1`), `rated=1`, `plies` (default 40), `limit`, `max_mb`.

## Where the data comes from
- Lichess monthly files: standard rated games by Lichess users, CC0. Recent months are tens of gigabytes; the downloader stops at your limits instead of fetching it all.
- Lichess and Chess.com player games: through their public APIs, with a descriptive User-Agent and polite pauses. You are responsible for following those services' terms.
- These are online games, not over-the-board master games.

## What is stored
The first `plies` half-moves of each standard game with a result. Duplicates are skipped by a hash of players, time, and moves.

## Files (`data/db`)
- `games.cdb`: one packed record per game, one byte per move (its index in the legal move list), so a game takes roughly 100 bytes
- `index.cdb`: sorted `(position, move)` records with win/draw/loss counts and a sample game, delta- and varint-packed in blocks of 128 with a block directory for binary search
- `ids.bin`: duplicate-detection hashes

Measured on random test games (almost no shared openings, the worst case), an index record costs about 12 bytes; real games share many positions, so real databases are smaller per game.
The format is new in 1.0; there is no migration from earlier prototypes. **Delete Database** (or the `data/db` folder) to start over.
