# SHIFT

Game Off 2026 · theme **SHIFT**

六键 = 六个全盘双射。把盘面变成目标。

## 玩

```bash
npx --yes serve shift6 -p 8765
```

打开 http://127.0.0.1:8765/  
或直接打开 `shift6/index.html`。

| 键 | 变换 |
|----|------|
| **S** | 每行循环左移 1 |
| **H** | 水平镜像 |
| **I** | 0↔1 |
| **F** | 竖直镜像 |
| **T** | 顺时针 90° |
| **Shift** | 每列循环上移 1 |

键盘：`S H I F T` + `Shift` · `Z` 撤销 · `R` 重置 · `?` 提示

公理：[`shift6/AXIOMS.md`](./shift6/AXIOMS.md)
