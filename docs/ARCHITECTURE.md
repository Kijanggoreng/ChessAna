# Architecture

    browser (public/js)  --JSON POST-->  public/api.php  --stdin/stdout-->  chessana (C++)  --UCI-->  Stockfish

## Core commands
| Command | stdin | Result |
|---|---|---|
| `parse` | PGN | moves and positions (legal moves, threats, opening) |
| `step` | FEN, UCI move | the move and the new position |
| `eval` | one FEN per line | engine lines, White's point of view |
| `explore` | FEN | statistics per move |
| `import` | PGN | adds to the database (filters, limits, progress file, cancel file) |
| `stats` | none | games count and bytes on disk |

## Downloads
`api.php` (`dl_start`) launches `tools/download.php` in the background. It runs `curl` (plus `zstd` for Lichess months) and pipes the PGN into `chessana import`, which writes `data/jobs/progress.json` and watches `data/jobs/cancel`. The UI polls `dl_status` once a second. `CHESSANA_TEST_PGN` replaces the network with a local file for tests.

## Front end
| File | Job |
|---|---|
| `strings.js`, `coaches.js`, `i18n.js` | translations |
| `ui.js` | DOM helpers, controls, settings |
| `board.js` | board, dragging, arrows |
| `analysis.js` | background queue, move labels, game model |
| `sound.js`, `avatars.js` | synthesised sounds, coach art |
| `app.js` | screens |

## Background analysis
One queue, one engine at a time: the position on screen, then the rest of the game, then a deeper pass over weak moves. Power modes set time per position, threads, hash and pauses. Full-strength results are cached in `data/cache`.
