# 红尘奇缘 · 逍遥卷（武侠小说设定与剧情库）

> 一曲古筝惊红尘，万丈江湖几痴情。明争暗斗藏棋局，风月刀光见人心。

本仓库用于持续归档与更新鸿篇红尘武侠小说的**人物立绘、角色档案、江湖势力、剧情选段**，并自带一套纯静态水墨古风设定网站（`index.html`），可直接通过 **GitHub Pages** 发布为在线设定站。

## 目录结构
- `index.html`：水墨古风设定站首页（开启 GitHub Pages 即可访问）
- `assets/images/characters/`：高清角色立绘（已内置当前 5 位核心角色原图）
- `characters/`：结构化数据 `data.json` 与各角色独立 Markdown 档案
- `worldbuilding/`：门派势力与前尘旧案设定
- `chapters/`：已创作的 6 段核心剧情试写选段

## 快速上线（GitHub Pages）
1. 将本压缩包解压后的**全部文件与文件夹**直接上传至你的 GitHub 公开仓库根目录（确保根目录能直接看到 `index.html`）。
2. 进入仓库 **Settings -> Pages**，将 **Branch** 选为 `main`（或 `master`），目录选为 `/ (root)`，点击 **Save**。
3. 等待 1~3 分钟刷新页面，即可通过专属网址浏览水墨武侠设定站！

## 后续更新方式
- **新增立绘**：将新图片上传到 `assets/images/characters/`。
- **更新设定或剧情**：直接编辑 `characters/data.json`（及对应的 `.md` 档案），提交后网站会自动同步更新。
