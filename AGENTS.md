# For agents

A small base for browser games, and a way of working that keeps them from looking alike.

- **Making a game:** follow `.claude/skills/make-game/SKILL.md`. Read `docs/GUIDE.md` before writing code, `docs/GUIDE-MORE.md` at the part you need, and `docs/CONTROLS.md` before choosing buttons.
- **Changing the base:** read on.

## The map

| | |
|---|---|
| `base/` | What every game needs: steps, seats and actions, menus' behaviour, words that fit, sound buses, saves, demo loop, dev mode |
| `shelf/` | Optional parts for hard things. `shelf/README.md` says what may come in |
| `workflow/` | The decks of starting points, the blank game, ready prompts |
| `tools/` | Play, look, listen, check, compare, build. All run in Node with no browser |
| `games/` | One folder a game. Made to be different, not to be copied |
| `docs/` | GUIDE (the API, to read whole), GUIDE-MORE (the heap, ghosts, frames, piles, bodies, crowds, the tools' switches, to read by topic), CONTROLS (the owner's rules), FINDINGS (what the search found), WHY (what this is and isn't), experiments |

## Rules

1. **The base has no look.** No colour, typeface, light, camera distance, HUD, sound or name that a player would see in a finished game. The grey stand-ins are ugly so that nobody ships them. Whatever the base makes pretty, every game becomes.
2. **Nothing enters the base or the shelf until two unlike games needed it,** and only as a mechanism, never as a signature.
3. **Rules are pure.** `rules.js` never touches the page, the clock or `Math.random()`.
4. **Every device or none.** An action reaches the rules from pad, keys, mouse and touch, or `touch: { auto }` says how the game does it.
5. **A fault found in play becomes a test** in `test/` before it is fixed.
6. **Say what you checked and what you didn't.** Nothing "works" that you haven't seen work.

Before you push: `npm test` (seconds), and `node tools/check.mjs <game>` for any game you touched.
