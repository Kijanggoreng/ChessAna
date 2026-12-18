# Translating

Each string is one line in `public/js/strings.js`, with translations separated by `|` in the order of `LANGS`. Coach lines are in `public/js/coaches.js`.

To add a language: add `['code','Name']` to `LANGS`, append a translation to **every** line, then run `node tests/i18n.js`. Keep `{placeholders}` unchanged and do not use `|` inside a text.

Translations other than English and Indonesian have not been reviewed by native speakers; corrections are welcome.
