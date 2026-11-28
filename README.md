# SHIFT · 归位

**Game Off 2026** entry · theme **SHIFT**

A short thinky puzzle: reshape a binary grid with five verbs, then borrow another verb’s frame with **Shift** (`A⁻¹ → B → A`) to match the seal.

**Play:** https://shiftgame.pages.dev  
**Source:** this repository (`shift6/`)

## How to play

- Match the board to the **goal** seal.
- Slot count = shortest solution length. You may press more keys to experiment, but **over-par cannot clear**.
- Keys: **S** Slide · **H** Hit · **I** Invert · **F** Flip · **T** Turn · **Shift** borrow
- **Z** undo · **R** reset · **?** help · lightbulb = `next is …`

Language: 中文 / EN / 日本語 on the title screen.

## Theme

The whole game is built around *shift*: slide rows, flip orientation, turn the board, and finally **Shift-borrow** — do B inside A’s frame, then put A back.

## Run locally

```bash
cd shift6
npx --yes serve . -p 8765
```

Open http://localhost:8765/

Verify levels:

```bash
node shift6/verify.js
```

## Verbs

| Key | Name | Effect |
|-----|------|--------|
| S | Slide | Each row cycles left by 1 |
| H | Hit | Solids fall down per column |
| I | Invert | Flip 0 ↔ 1 |
| F | Flip | Mirror left–right |
| T | Turn | Rotate 90° clockwise |
| ⇧ | Shift | Borrow: `⇧AB = A⁻¹ → B → A` |

Teach notation (levels): uppercase single stroke `S`; lowercase pair `fs` = borrow; spaces join beats, e.g. `fs T`.

## Credits

- Design & code · Mut5uki
- Type · [DM Sans](https://fonts.google.com/specimen/DM+Sans) / [DM Mono](https://fonts.google.com/specimen/DM+Mono)
- Bed music · “JRPG Piano” by Joth (CC0) — [OpenGameArt](https://opengameart.org/content/jrpg-piano)

## AI disclosure (Game Off)

AI tools were used for coding assistance, copy/i18n drafting, and some UI/icon polish. Game design, verb axioms, and level curation were directed by the author.

## License

MIT — see [LICENSE](./LICENSE).
