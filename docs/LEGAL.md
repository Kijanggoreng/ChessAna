# Legal notes for publishing, Docker and Android

*This is practical guidance written for the project owner, not legal advice. For a commercial launch, ask a lawyer.*

## 1. ChessAna's own license
Apache-2.0 covers the code and artwork written for this project. It lets others use, modify and redistribute it (even commercially) if they keep the license and the `NOTICE`, and it gives you a clear "no warranty, no liability" clause plus a patent grant. As copyright holder you can also ship your own Docker image or app under any terms you like.

## 2. Stockfish (GPL-3.0)
ChessAna talks to Stockfish as a separate program over UCI and contains none of its code. Your Apache license covers only ChessAna; Stockfish keeps its own license, and each person who installs it deals with that license.

What changes when **you** distribute Stockfish yourself:
- **Docker image that contains the `stockfish` binary:** you are distributing Stockfish. Include the GPL-3.0 text (`LICENSES/GPL-3.0.txt`) and make the corresponding source available: link the exact Stockfish version/commit (for a Debian/Ubuntu package, `apt-get source` and the distribution's copyright file satisfy this) in the image description or a `STOCKFISH_SOURCE.txt`. Easiest option: let the image install Stockfish from the distro's package manager, and say so in the README.
- **Android APK that bundles a Stockfish binary:** same duty, in the app's About screen and on your release page. The Stockfish project's [Terms of Use](https://official-stockfish.github.io/docs/stockfish-wiki/Developers.html) say distributors must include the license and the source (or a pointer to it) for the exact binary. Keep ChessAna's code in a separate process and document it; do not link Stockfish code into ChessAna's own binary, or the combined work would have to be GPL. A working example (About screen, source offer, release files) is [ChessAna-Android](https://github.com/Kijanggoreng/ChessAna-Android).
- Do not use the Stockfish name or logo to suggest endorsement.
- Apple's App Store is known to clash with the GPL; Google Play and F-Droid are fine when the obligations above are met.
- Stockfish's authors enforce the GPL (they won a case against ChessBase in 2022), so follow these steps.

## 3. Piece artwork
- The default **ChessAna** set (`public/pieces/ana/`) was drawn for this project.
- The **Classic** set is by Colin M.L. Burnett and is used under the BSD option of his multi-license, with attribution (`LICENSES/BSD-3-Clause-cburnett.txt`). Keep that file and the credit in the README and the About screen.
- Never paste pieces, icons, sounds or screenshots from Chess.com or another app into the project. Being *inspired* by common chess UI conventions (board with coordinates, eval bar, move list, colored move labels) is normal; copying their artwork, code or exact layout is what causes trouble. The app already uses its own palette, icons, coaches and piece set.

## 4. Data
- Lichess opening names and game database: CC0 (no conditions, thanks are voluntary but nice).
- Chess.com data comes from their public API: send a descriptive User-Agent, stay polite on request rate (the downloader pauses between months), and read their terms before redistributing downloaded games. ChessAna stores them only on the user's own device and ships none.

## 5. The name "ChessAna"
A web search found no product with exactly this name, but many apps are called "Chess Analyzer" and "ChessAnalyzer" (Google Play, Microsoft Store, GitHub). A web search is **not** a trademark clearance. Before a store launch:
1. Search the Indonesian trademark database (PDKI, DJKI) in class 9 (software) and 41 (games, if relevant).
2. Search WIPO Global Brand Database, USPTO, and EUIPO.
3. Search Google Play and the Apple/Microsoft stores for "ChessAna" and "Chess Ana".
4. If you want to protect the name, register it (PDKI for Indonesia).
Open-source use on GitHub under this name carries little risk; the risk grows with store listings and money. If a conflict appears, renaming is cheap early: the name lives in a few strings and docs.

## 6. Donations
The README shows a BTC address. Donations are voluntary gifts, not payment for features. Tax rules for received crypto depend on your country.

## 7. Checklist before each release
- [ ] `THIRD_PARTY_NOTICES.md` and `NOTICE` are up to date
- [ ] `LICENSES/` contains every license text you ship
- [ ] Docker/APK description names Stockfish, its license and where its source is
- [ ] No Chess.com/Lichess logos used as your own branding
