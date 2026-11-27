# SHIFT

复原印记。五动词 + Shift 合成。

| 键 | 基态 |
|----|------|
| S | 行 ← |
| H | Drop（实格沉底） |
| I | 反相 |
| F | 左右翻 |
| T | 顺 90° |
| ⇧ | 借向：`A∘B∘A⁻¹`（记法小写两字母，如 `fs`） |

期望解记法：大写 `S`/`H`/… 为单动词；小写两字母 `fs`/`th` 为借向；空格连接多拍，如 `S H`、`fs T`。

```bash
npx --yes serve . -p 8765
node verify.js
```

- 游戏：http://localhost:8765/
- 盘面编辑：http://localhost:8765/editor.html（只改盘面 / GOAL，导出 `levels.js`）

操作：字母键 · Shift 合成 · Z 撤销 · R 清空 · 灯泡 next is · ? 说明 · Enter 下一关
