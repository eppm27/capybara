# The hot spring

A little home-screen app for two: Jonny (Android) and Ellis (iPhone). A capybara hot spring at the top,
cards underneath, and a small server that passes things between the two phones.

## Where things go

**The spring is for feelings and being together.** Hearts, moods, paper boats, the lucky mandarin,
dressing up, good night, special days. Nothing else goes on it.

- **Tools go in a card under the spring**, never on the spring: lists, dinner, dates, trips, flights,
  weather.
- **Something new on the spring replaces something already there, or only shows for a while** (like
  the birthday cake on a birthday). The spring is already full.
- Cards are hidden when a phone is on its side: then the spring fills the whole screen.

**Cards.** Every tool card uses the one-line card (`card brief` in `css/cards.css`): a coloured dot,
a title, one line of detail, then a time, a button or a ›. Tapping it opens the rest, either under
it or in a box. New cards go in order of how soon they matter: right now (someone on the way, a
flight in the air), then the weather with the trains right under it, then flowers, then dinner and the rest.

**Boxes.** Every dialog is a `<dialog class="box">` opened with `openPanel` (`js/app/boxes.js`). They
share one look (`css/boxes.css`); each sets only `--box-w`, `--box-pad` and `--box-end`. On an
upright phone a box slides up from the bottom.

**Words.** Short, warm and plain. Cute but not cringe.

## Files

- `index.html`: only the page itself (the spring's canvas, the cards' places, the boxes).
- `card.html`: the folded love card, opened from the letter on the spring.
- `images/`: the app icons, the favicon and the link preview picture. Nothing else sits at the top
  level but the pages, `sw.js` (it has to, to look after the whole app), the manifest and the config.
- `css/`: `base`, `cards`, `screen` (opening, landscape), `boxes`.
- `js/`, run in the order listed in `index.html`, all at once:
  - `spring/`: drawing and moving the spring (water, rocks, capybaras, corners, what they wear,
    touch, the loop).
  - `features/`: one file per thing on the spring (moods, notes, lucky, wardrobe, party and so on),
    plus `dinner` (its box), `recipes` (adding your own to the machine) and `weather` (rain and snow
    on the spring).
  - `cards/`: one file per card (weather, trips, on my way, flights, keepsakes); `start` fills them in.
  - `app/`: what everything shares: `api` (talking to the server), `outbox` (sending once there's
    signal), `sync` (the inbox and notifications), `boxes`, `pairing`.
- `sw.js`: notifications (one entry per kind in `KINDS`) and the offline copy (`SHELL`).
- `api/spring.js`: the server. It checks which phone is asking, then hands over to the feature.
  - `api/_lib/`: what every feature shares (`core`: the store, passes, replies; `push`: notifications).
  - `api/_features/`: one file per feature. Each exports `actions` and, if the phones should see some
    of it every time they look, `inbox` (`reads` from the store, then `shape` for the answer). A key
    the inbox reads must match `SEEN` in `api/_lib/core.js`, so writing to it tells the phones to
    fetch again; otherwise they keep what they have for up to three minutes.
- `dev/`: trying it on this computer (not deployed). `SPRING_PIN=1234 node dev/server.mjs` runs the
  spring with an in-memory store, and `SPRING_PIN=1234 node dev/check.mjs` goes through the server's
  actions against it. Use a made-up code. `node dev/names.mjs` reads every script without running it
  and says where a name is used that nothing sets up, a name is set up twice, a file uses one from a
  later file as it loads, or the list in `index.html` and `SHELL` in `sw.js` don't match.

## Adding a feature

1. Server: a file in `api/_features/`, then add it to `FEATURES` in `api/spring.js`.
2. Notification: an entry in `KINDS` in `sw.js`, and a line in the `message` listener in
   `js/app/sync.js` if the open app should react.
3. Page: a file in `js/features/` or `js/cards/`. A file can use anything from the files before it in
   the list. **Add the file to the list in `index.html` and to `SHELL` in `sw.js`.**
4. A card uses `card brief`; a box uses `class="box"` and `openPanel`.

## Rules

- Never push without asking first.
- Run `node dev/names.mjs` before every commit; it must say "All names are set up".
- Keys and the code live only in Vercel's settings and the untracked `.env.local`; never in the repo.
