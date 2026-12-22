<p align="center"><img src="docs/images/banner.png" alt="ChessAna: offline chess analyzer" width="100%"></p>

<p align="center">
  <a href="LICENSE"><img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-2fbf94"></a>
  <a href="https://github.com/Kijanggoreng/ChessAna/actions/workflows/test.yml"><img alt="tests" src="https://github.com/Kijanggoreng/ChessAna/actions/workflows/test.yml/badge.svg"></a>
  <a href="https://stockfishchess.org"><img alt="Powered by Stockfish" src="https://img.shields.io/badge/powered%20by-Stockfish-1fa07a"></a>
  <img alt="Works offline" src="https://img.shields.io/badge/works-offline-4fd6aa">
  <img alt="PHP" src="https://img.shields.io/badge/PHP-8-777bb4">
  <img alt="C++17" src="https://img.shields.io/badge/C%2B%2B-17-00599c">
  <img alt="10 languages" src="https://img.shields.io/badge/languages-10-e8c13c">
  <a href="https://github.com/Kijanggoreng/ChessAna-Android"><img alt="Android 7+" src="https://img.shields.io/badge/Android-7%2B-3ddc84"></a>
  <img alt="Linux" src="https://img.shields.io/badge/platform-Linux%20%7C%20Termux-lightgrey">
</p>

# ChessAna

**ChessAna reviews your chess games on your own machine.** Open a PGN, and a friendly coach walks you through every move: what was best, what was a blunder, what the opponent threatens, and what the theory says. No account, no tracking, no cloud. It runs on a laptop, a home server or a phone.

It is built with PHP, a C++17 core and **[Stockfish](https://stockfishchess.org)** for the chess analysis.

<table>
<tr>
<td><img src="docs/screenshots/home.png" alt="Home" width="230"></td>
<td><img src="docs/screenshots/analysis.png" alt="Analysis with the coach" width="230"></td>
<td><img src="docs/screenshots/review.png" alt="Game review" width="230"></td>
<td><img src="docs/screenshots/download.png" alt="Download games" width="230"></td>
</tr>
</table>
<p align="center"><img src="docs/screenshots/desktop.png" alt="On a wide screen" width="760"></p>

## Features

| | |
|---|---|
| **Game review** | accuracy, move labels from Brilliant to Blunder, per-phase grades, a game rating and an evaluation graph |
| **Learn from mistakes** | *Try again*, *Show best* and *Punishment* replay the better move and the refutation |
| **Arrows that explain** | best move, opponent threats and your own attacks, each switchable |
| **Opening explorer** | 3,800+ named openings and variations, plus win/draw/loss numbers and sample games from your own database |
| **Download games from the app** | Lichess monthly files, any Lichess or Chess.com player, filtered by time control, rating range, rated only, number of games and disk space, with progress and a Stop button |
| **Compact database** | one byte per move, positions packed and indexed: 100,000 games take about 55 MB (worst case, measured) and a position lookup takes about 50 ms |
| **Cool on phones** | one engine at a time, three power modes, disk cache, background analysis that pauses when you leave |
| **Play and edit** | play the computer (8 levels), set up any position, save games |
| **Make it yours** | 10 board themes, 2 piece sets, move method (drag or tap), auto-queen, vibration, figurine notation, 12 original coaches, synthesised sounds |
| **10 languages** | English (default), Indonesian, Spanish, Portuguese, French, German, Russian, Turkish, Japanese, Chinese |
| **Private** | strict Content-Security-Policy: the page cannot call any other site. Only the optional downloader goes online, and only when you press the button |

## Quick start

Debian, Ubuntu, or Debian inside Termux on Android:

```bash
git clone https://github.com/Kijanggoreng/ChessAna.git
cd ChessAna
bash install.sh      # php, g++, stockfish, curl, zstd; builds the C++ core
bash run.sh          # then open http://localhost:8000
```

More in [docs/INSTALL.md](docs/INSTALL.md). Then drop a `.pgn` file on the home screen, or open **Game Database → Download games**.

## Android app

An offline Android version (APK, Android 7+) lives in its own project: **[Kijanggoreng/ChessAna-Android](https://github.com/Kijanggoreng/ChessAna-Android)**. It runs this interface and core on the phone. Download it from its [Releases](https://github.com/Kijanggoreng/ChessAna-Android/releases) page.

## How the database works

1. Pick a source: a **Lichess month** (huge public dump), a **Lichess player** or a **Chess.com player**.
2. Pick filters: time controls, minimum and maximum rating, number of games, disk space limit, last N months.
3. Press **Start download**. ChessAna streams the games straight into its packed index (no giant PGN is stored), shows progress, and stops by itself at your limits or when you press **Stop**.

ChessAna ships with **no games**. Details and file formats: [docs/DATABASE.md](docs/DATABASE.md).

## Thanks

ChessAna stands on the shoulders of open projects:

- **[Stockfish](https://stockfishchess.org)** does all the engine analysis. A huge thank you to the Stockfish developers and community for the strongest open chess engine. Stockfish is free software under the [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html); ChessAna runs it as a separate program and does not contain its code. Source: [github.com/official-stockfish/Stockfish](https://github.com/official-stockfish/Stockfish).
- **[Lichess](https://lichess.org)** provides the open [game database](https://database.lichess.org) and the [opening names](https://github.com/lichess-org/chess-openings), both released as CC0. Thank you, Lichess, for keeping chess open and free.
- **[Disservin's chess-library](https://github.com/Disservin/chess-library)** (MIT) generates the legal moves.
- **Colin M.L. Burnett** drew the "Classic" piece set (BSD option of his multi-license).
- **Chess.com** offers a public data API that the Chess.com download uses.

## License

ChessAna is released under the **[Apache License 2.0](LICENSE)**: free to use, change, and redistribute, including in other projects, with attribution and no warranty. The licenses of everything it uses are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [`LICENSES/`](LICENSES/). Planning a Docker image or an Android app? Read [docs/LEGAL.md](docs/LEGAL.md) first.

Accuracy, move labels and ratings are ChessAna's own estimates and will not match other sites. ChessAna is an independent project, **not affiliated with or endorsed by Stockfish, Lichess or Chess.com**; their names belong to their owners.

## Support the project

ChessAna is free. If it helps you and you want to say thanks, you can send Bitcoin (BTC, main network, native SegWit address):

<img src="docs/images/donate-btc.png" alt="Bitcoin QR code" width="160" align="right">

```
bc1q9p4yswx3zu2tl3mhq45p3y9kdt6vrrdsw54mv6
```

Stars, bug reports, translations and pull requests help just as much. See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/TRANSLATING.md](docs/TRANSLATING.md).

## Development

```bash
make test                  # core tests + translation check
node tests/e2e.js          # browser test (needs Playwright), see the header of the file
```

[Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)
