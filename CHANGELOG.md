# Changelog

## Unreleased
- Accuracy refitted on 100 games (56 of them low-rated, 300 to 900 Elo); typical miss about 5 points on low-rated games, about 3 on strong players.
- Opening: a sound move right after the named theory still counts as Book (up to move 5). Brilliant is no longer given in an already won position.
- Download errors: `E_RATELIMIT` (HTTP 429) and `E_NOTFOUND` (404) instead of a generic network error. The download lock no longer fails on Android shared storage.
- README: link to the Android app.
- "Game rating" replaces the estimated rating and takes the player's rating into account
- License and notice texts can be read in About
- Accuracy refitted on 42 games: sharpness-weighted average, bad moves count more for lower rated players
- New "Tricky" move label, plus Tactics and Strategy grades in the review
- Move labels tuned against reviewed games; "Best" now means the engine's first choice
- Game accuracy now follows the method Lichess publishes (volatility-weighted and harmonic mean), so blunders are no longer hidden by many easy moves
- "Missed win" also covers handing back what the opponent's mistake gave you
- Tests for the accuracy maths

## 1.0.0 (first public release)
- Download games from the app: Lichess month, Lichess player, Chess.com player, with filters, limits, progress and Stop
- New compact database format (about 3x smaller records, block index)
- Original ChessAna piece set; the cburnett set is optional (BSD option)
- Settings: piece set, move method, auto-queen, vibration, notation, online-download rule
- Apache-2.0 license, NOTICE, docs/LEGAL.md, logo and README banner
- New interface, home screen, 10 board themes, 12 original coaches
- 10 languages, English by default
- Background analysis, explorer with game database, play vs computer, position editor
- Error codes from the core, tests, documentation and license notices
