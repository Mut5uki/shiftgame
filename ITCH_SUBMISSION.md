# Game Off 2026 · 怎么提交（中文）

截止日期：**2026-12-01 13:37 PST**（北京时间大约 **12-02 05:37**）  
Jam 页面：https://itch.io/jam/game-off-2026

你们已经具备的：

| 项 | 状态 |
|----|------|
| 可玩链接 | https://shiftgame.pages.dev |
| 公开 GitHub | https://github.com/Mut5uki/shiftgame |
| 封面 | `shift6/cover/cover-itch-630x500.png` |

还差：在 itch.io 建游戏页，并 **Join jam → Submit**。

---

## 一、注册 / 登录 itch.io

1. 打开 https://itch.io  
2. 注册账号；也可以用 **GitHub 登录**  
3. 打开 jam 页：https://itch.io/jam/game-off-2026  
4. 点 **Join jam**（加入比赛）

---

## 二、创建游戏页面（Project）

1. 登录后打开：https://itch.io/game/new  
   或右上角头像 → **Creator Dashboard** → **Upload new project**
2. 按下面填（可直接复制）

### 基本信息

- **Title（标题）**：`SHIFT`
- **Project URL**：自定义，例如 `mut5uki-shift`（随便，不冲突即可）
- **Short description / tagline（一句话）**：

```text
Match the seal. Five verbs + Shift-borrow. A thinky grid puzzle for Game Off 2026.
```

或中文版：

```text
复原印记。五动词 + Shift 借向。Game Off 2026 益智解谜。
```

- **Classification**：选 **Games**
- **Kind of project**：选 **HTML**（浏览器可玩）  
  若只外链不上传 zip，也可选 HTML，并在页面里放外链。
- **Release status**：选 **Released** 或 **In development** 均可；提交 jam 用 Released 更合适
- **Pricing**：选 **Free**

### 长介绍 Description（粘贴）

```text
SHIFT · 归位

Theme: SHIFT — 滑动、翻转、旋转，再用 Shift 借向：A⁻¹ → B → A。

▶ 游玩：https://shiftgame.pages.dev
▶ 源码：https://github.com/Mut5uki/shiftgame

操作：S H I F T · Shift · Z 撤销 · R 重来 · ? 说明
语言：中文 / EN / 日本語
关卡：40

AI disclosure（比赛要求披露）：
使用了 AI 辅助写代码、文案/多语言和部分图标封面打磨；玩法公理与关卡由作者主导。
```

### 封面 Cover image

1. 本地打开文件夹：`E:\Project\SHIFTGAME\shift6\cover\`
2. 上传 **`cover-itch-630x500.png`**（itch 推荐约 630×500）
3. 可选再传方图：`cover-square-512.png`

### 怎么让人玩到游戏（二选一，推荐 1）

**方式 1（推荐）：外链，不上传包**

1. 在游戏编辑页找到 **Embed options / External links** 一类选项  
2. 添加链接：**https://shiftgame.pages.dev**  
3. 说明写：`Play in browser`  
4. 保存

**方式 2：上传 HTML 包**

1. 把 `shift6` 文件夹打成 zip（要能直接打开里面的 `index.html`）  
2. 在 itch 上传这个 zip，勾选 **This file will be played in the browser**  
3. 入口文件选 `index.html`

### 截图 Screenshots（已备好，建议全传）

文件夹：`E:\Project\SHIFTGAME\shift6\screenshots\`

| 文件 | 内容 |
|------|------|
| `01-title.png` | 标题页 |
| `02-select.png` | 选关 |
| `03-play-early.png` | 前期对局 |
| `04-help.png` | 操作说明 |
| `05-play-late.png` | 后期 4×4 对局 |
| `06-borrow.png` | Shift 借向状态 |

在 itch 编辑页 **Screenshots & videos** 上传即可。

### 上传游戏本体（HTML zip）

已打好包：

`E:\Project\SHIFTGAME\dist\SHIFT-web.zip`（约 0.5 MB）

在 itch 项目里：

1. **Upload files** → 选这个 zip  
2. 勾选 **This file will be played in the browser**  
3. 入口会自动找根目录的 `index.html`（包内已在根目录）  

也可以继续只用外链 `https://shiftgame.pages.dev`；zip 是备用 / 双保险。

### 其他建议勾选

- Genre：**Puzzle**
- Tags：`puzzle`, `thinky`, `browser`, `minimalist`, `game-off-2026`
- 在页面正文或链接区再放一次 GitHub：https://github.com/Mut5uki/shiftgame

点 **Save** / **View page** 确认页面正常。

---

## 三、提交到 Game Off 2026（关键）

只建页面 **不算参赛**。必须提交到 jam：

1. 打开 https://itch.io/jam/game-off-2026  
2. 点 **Submit your game** / **Submit**  
3. 选择你刚建好的 **SHIFT** 项目  
4. 按表单填写（若有这些项）：

| 表单项 | 建议填法 |
|--------|----------|
| Game | 选你的 SHIFT 页面 |
| GitHub repository | `https://github.com/Mut5uki/shiftgame`（必须公开，已是） |
| AI used? | **Yes**，并写：AI-assisted coding / copy / icon & cover polish；design & levels directed by author |
| Theme notes（如有） | Shift-borrow conjugation + grid transforms |

5. 提交成功后，jam 页的 submissions 里应能看到你的条目。

---

## 四、提交前自检

- [ ] https://shiftgame.pages.dev 能玩  
- [ ] https://github.com/Mut5uki/shiftgame 是 **Public**  
- [ ] itch 游戏页有封面、介绍、游玩入口  
- [ ] 已在 Game Off 2026 点过 **Submit**（不是只保存草稿）  
- [ ] 写了 AI disclosure  

---

## 五、投票时间（了解即可）

- 提交截止后进入投票  
- 投票结束：约 **2027-01-01 13:37 PST**  
- 维度：Overall / Gameplay / Graphics / Audio / Innovation / Theme Interpretation  

---

## 英文短链速查

- 游玩：https://shiftgame.pages.dev  
- 源码：https://github.com/Mut5uki/shiftgame  
- Jam：https://itch.io/jam/game-off-2026  
- 新建项目：https://itch.io/game/new  
- 封面：`shift6/cover/cover-itch-630x500.png`
