# SHIFT (`shift6/`)

Playable build for **Game Off 2026**.

- Live: https://shiftgame.pages.dev
- Local: `npx --yes serve . -p 8765`
- Verify: `node verify.js`

| Key | Name | Base |
|-----|------|------|
| S | Slide | rows ← |
| H | Hit | solids fall |
| I | Invert | 0 ↔ 1 |
| F | Flip | mirror LR |
| T | Turn | CW 90° |
| ⇧ | Shift | `A⁻¹ → B → A` |

`editor.html` is a jam tooling page (not linked from the game UI).
