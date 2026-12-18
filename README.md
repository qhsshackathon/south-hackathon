# SPRINGBACK: get knocked down, come back higher

A resilience game for the **Bounce Back** theme by **Abir Nath, Shayaan Khan, Caleb Castillo and Sehaj Singh**. Plain JavaScript and HTML canvas: no libraries, no build step, no server.

| Open this | For |
|---|---|
| `index.html` | The game (the GitHub Pages demo) |
| `slides.html` | The 9-slide presentation with the game playable inside slide 5 |
| `SCRIPT.md` | 3-minute presenter script and judge Q&A |
| `print-kit.html` | Design sheet, storyboard, paper prototype, feedback form |
| `team.js` | Team members, team name, your GitHub Pages address |

Double-clicking `index.html` or `slides.html` works offline.

## How it plays
Each chapter goes the same way, because resilience does:

1. **Climb** toward something you want: tryout day, home, the harvest.
2. **The hit.** You can't dodge it. The colour drains out of the world.
3. **Flat.** Bounce into what would help. Each good choice brings back colour and height.
4. **Spring back** higher than where you fell, with a new person in your corner who shortens your next fall.

Then someone else, Jay, is flat, and you help them up. The game ends with a chart of your comebacks and your own **Bounce Plan**, which you can send to a friend.

## Put it on GitHub Pages
1. On github.com, create a new **public** repository, for example `springback`.
2. **Add file → Upload files**, drag in *everything inside this folder* (keep the `js` and `css` folders), and commit.
3. **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.**
4. After a minute or two the game is at `https://YOURNAME.github.io/springback/` and the slides at `.../springback/slides.html`.
5. Put that first address in `team.js` as `url` so the closing slide shows a QR code even when you present from a file.

The repository is public, so the full names in `team.js` will be too. Shorten them there if you prefer.

## Controls
← → / A D steer · Space / ↑ / tap: bounce higher · **B** watch it play · **F** bring on the hit · **1–4** jump to a chapter · **P** pause · **M** mute · **R** restart

## How it works
- `js/core.js`: the story and rules, with no drawing code, so it can be tested headlessly. Also holds the bot and the share-link format.
- `js/jelly.js`: the 20-point spring body.
- `js/game.js`: drawing, input, screens.
- `js/audio.js`: all sound synthesised with WebAudio; music muffles after a hit and reopens as you recover.
- `js/qr.js`: a small QR encoder. `js/pixel.js`: our pixel font and sprites.
- `js/deck.js`: the slideshow.

## Tests
On a Mac, from this folder:

```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc tests/run.js
```

The bot finishes 200 worlds in each of four styles (good choices, no timed bounces, unhelpful choice first, random), and the tests check that you can't bounce out without choosing, that friends shorten later falls, and that share links can't carry free text. This is automated testing, not a substitute for watching real people play.

## Privacy
Nothing is sent anywhere. Your Bounce Plan and ratings stay in the browser's local storage. A share link contains only your three plan choices and a preset message, no names.

## Credits and sources
- Built with help from Claude, an AI assistant. If you enter a competition, report this; the G4C Student Challenge handbook also bars entries where AI created the game design, narrative or gameplay.
- Resilience model: Center on the Developing Child at Harvard University, [InBrief: The Science of Resilience](https://developingchild.harvard.edu/resources/inbrief/inbrief-the-science-of-resilience/) (2015): protective experiences and adaptive skills counterbalance adversity. The research concerns children.
- Statistic on the problem slide: CDC Youth Risk Behavior Survey 2025, 33.3% of US high school students reported persistent feelings of sadness or hopelessness ([MMWR, Oct 2026](https://www.cdc.gov/mmwr/volumes/75/su/su7501a4.htm)).
- Theme: [Games for Change, Bounce Back](https://learn.gamesforchange.org/themes/bounce-back).
