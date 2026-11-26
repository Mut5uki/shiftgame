# SHIFT

Game Off 2026 · 主题 SHIFT  
行为：**归位** —— 见 [`STORY.md`](./STORY.md)

可玩原型：[`shift6/`](./shift6) · 术语 [`GLOSSARY.md`](./GLOSSARY.md) · 公理 [`shift6/AXIOMS.md`](./shift6/AXIOMS.md)

## 动词

| 键 | 名 | 基态 |
|----|----|------|
| S | Slide | 行循环 ← |
| H | Drop | 每列实格沉底 |
| I | Invert | 全盘 0↔1 |
| F | Flip | 左右镜像 |
| T | Turn | 顺时针 90° |
| ⇧ | Shift | `A∘B∘A⁻¹` 合成（不单独改盘） |

## 本地预览

```bash
cd shift6
npx --yes serve . -p 8765
```

校验关卡：

```bash
node shift6/verify.js
```
