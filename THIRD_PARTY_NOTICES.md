# Third-party notices

ChessAna's own code and artwork are under the [Apache License 2.0](LICENSE), Copyright 2026 Kijanggoreng.
Everything below belongs to its authors and stays under its own license.

| Component | Where | Author | License | In this repository? |
|---|---|---|---|---|
| [Stockfish](https://stockfishchess.org) | run as a separate process over UCI | The Stockfish developers | [GPL-3.0](LICENSES/GPL-3.0.txt) | No. `install.sh` installs the distribution's package |
| [Lichess opening names](https://github.com/lichess-org/chess-openings) | `data/openings/*.tsv` | lichess-org | [CC0-1.0](LICENSES/CC0-1.0.txt) | Yes |
| [Lichess open database](https://database.lichess.org) | downloaded by you from the app | lichess.org | [CC0-1.0](LICENSES/CC0-1.0.txt) | No |
| [chess-library](https://github.com/Disservin/chess-library) 0.9.12 | `engine/chess.hpp` | Disservin | [MIT](LICENSES/MIT-chess-library.txt) | Yes |
| "Classic" piece set | `public/pieces/*.svg` | Colin M.L. Burnett | [BSD-3-Clause option](LICENSES/BSD-3-Clause-cburnett.txt) | Yes |
| Chess.com Published-Data API | used only when you download a Chess.com player's games | Chess.com | [Terms](https://www.chess.com/legal/user-agreement) | No data included |

Original to this project (Apache-2.0): the "ChessAna" piece set (`public/pieces/ana/`), the coach characters, interface icons, logo and synthesised sounds.

## Stockfish
ChessAna does not contain Stockfish code. It starts the `stockfish` program you installed and talks to it over the UCI protocol. Stockfish stays under GPL-3.0 and its developers are credited in the README and in the app (Settings, About).

**If you distribute Stockfish together with ChessAna** (a Docker image, an Android APK, a zip), GPL-3.0 applies to that Stockfish binary: include its license text and the source code (or a written offer / link to the exact source of that build). See [docs/LEGAL.md](docs/LEGAL.md).

## Trademarks
ChessAna is an independent project. It is not affiliated with, sponsored or endorsed by Stockfish, Lichess, Chess.com or any other site. Those names belong to their owners and are used only to say where data comes from.

## Logo — Material Symbols "chess_knight"

The ChessAna logo and favicon (`docs/images/logo.*`, `public/favicon.svg`) use the knight silhouette from
Google's **Material Symbols** (`chess_knight`, filled), licensed under the **Apache License 2.0**
(https://github.com/google/material-design-icons). The base plate, eye, neck shading and the colored tile are
original to ChessAna. The full license text is in `LICENSES/Apache-2.0.txt`.
