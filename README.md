# yaolin 的小站

纯静态个人博客：没有数据库、不依赖前端框架，文章就是 `posts/` 里的 `.md` 文件，由手写的零依赖 C 渲染器（`tools/render.c`）编译出静态文章页、文章清单、RSS 和 Sitemap，推送到 GitHub 后自动构建部署。

线上地址：<https://yaolin.fun/>

---

## 日常写文章 & 发布

写完文章直接推送即可，仓库不再需要提交一堆生成的静态 HTML：

```bash
# 1. 新建文章（自动生成带 front matter 的模板）
make new TITLE="折腾笔记" TAGS="Linux,工具"

# 2. 本地预览（自动渲染含草稿的文章并起 http://localhost:8017）
make dev

# 3. 推送发布（GitHub Actions 自动编译 tools/render.c 并部署到 GitHub Pages）
git add posts/ && git commit -m "新文章：折腾笔记" && git push
```

> **首次启用 GitHub Actions 部署提示**：请在 GitHub 仓库的 `Settings → Pages → Build and deployment → Source` 中选择 **GitHub Actions**。

### Front Matter 支持字段

```markdown
---
title: "文章标题"
date: 2026-12-17
tags: ["工具", "随想"]
summary: "可选摘要；留空会自动从正文提取前 96 字。"
cover: "img/hero2.jpg"   # 可选：指定自定义封面；留空按文章 ID 稳定匹配壁纸池
pin: true                # 可选：置顶到首页最前
draft: true              # 可选：草稿标记，make render / 线上构建会跳过，make dev 本地可见
---
```

### Markdown 支持

标题 `#`~`######`、加粗 / 斜体 / 删除线、行内代码、围栏代码块（带语言标签与一键复制）、**表格**（支持对齐）、**任务列表**（`- [x]` / `- [ ]`）、有序与无序列表、引用、分隔线、链接、图片。前后端（`js/markdown.js` 与 `tools/render.c`）渲染规则保持 1:1 一致。

---

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `make` | 编译静态渲染器 `tools/render` |
| `make render` | 渲染 `posts/p-*.html`、`posts.json`、`feed.xml`、`sitemap.xml` 并清理过期页面 |
| `make drafts` | 同上，额外包含 `draft: true` 草稿 |
| `make check` | 校验产物是否为最新（未同步返回退出码 1） |
| `make new TITLE="..." TAGS="a,b"` | 在 `posts/` 下快速生成新文章模板 |
| `make dev` | 本地渲染并启动预览服务（默认端口 `8017`，可通过 `PORT=8080` 修改） |
| `make clean` | 清理编译产物与本地生成的静态文件 |

---

## Live2D 看板娘

右下角看板娘基于 [stevenjoezhang/live2d-widget](https://github.com/stevenjoezhang/live2d-widget)（`live2d-widgets@1.0.1`），由 `js/kanban.js` 异步加载，支持切换角色、换装、一言对话、拍照、拖拽与关闭隐藏，并已适配本站浅色/深色主题与右下角布局。如需自定义配置（模型列表、工具按钮或自托管路径），直接编辑 `js/kanban.js` 即可。

---

## 目录结构

```
├── .github/workflows/deploy.yml   # GitHub Actions 自动编译并部署到 GitHub Pages
├── index.html                     # 首页（文章列表 / 搜索 / 标签筛选 / 侧边栏）
├── home.html                      # 小窝（站点运行时间 / 春节倒计时 / 今日一签）
├── friends.html                   # 友链（读取 posts/config.txt）
├── about.html                     # 关于页
├── post.html                      # 文章详情页（同时作为 tools/render.c 的页面外壳模板）
├── CNAME                          # 自定义域名（yaolin.fun）
├── Makefile                       # 构建与发布命令入口
├── tools/
│   ├── render.c                   # 零依赖 C11 静态渲染器（生成静态页 / JSON / RSS / Sitemap）
│   └── new-post.sh                # 新建文章脚本
├── css/style.css                  # 日系手账风双主题样式（浅色和纸 / 深色夜读）
├── js/
│   ├── markdown.js                # Markdown 渲染与阅读时长计算
│   ├── store.js                   # 文章数据读取、壁纸池与主题切换
│   ├── app.js                     # 首页与文章页交互逻辑
│   ├── config.js                  # 站点配置解析（posts/config.txt）
│   ├── siteclock.js               # 运行时间、春节倒计时与友链渲染
│   ├── homefun.js                 # 今日一签
│   ├── music.js                   # 迷你音乐播放器与 .lrc 歌词同步
│   ├── effects.js                 # 阅读进度条、目录高亮、代码复制与一言
│   ├── kanban.js                  # Live2D 看板娘（stevenjoezhang/live2d-widget）
├── posts/                         # Markdown 文章源文件与 config.txt
├── music/                         # 本地曲目与同名 .lrc 歌词
└── img/                           # 封面插画与头像（来源见 img/credits.txt）
```

---

## 联系方式

- 邮箱：foxfox233@qq.com
- GitHub：<https://github.com/ITyaolin>
