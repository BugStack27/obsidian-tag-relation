---
date: 2026-12-13
description: 关联笔记右键菜单只保留三条打开命令（新标签 / 右侧分屏 / 下方分屏），不触发生成 Obsidian 原生 file-menu
status: accepted
---

# 关联笔记右键菜单 — 决策记录

> 让右侧「标签关系」面板的关联笔记能通过右键打开到分屏，且菜单只包含作用于「右键那篇笔记」的动作。
> ✅ 已交付（2026-12-13）；分屏落点待人工在 Obsidian 中确认。

## 1. 约束

- [约束] 菜单只放四条打开命令：在新标签页 / 在右侧分屏 / 在下方分屏 / 在新窗口（后者仅在桌面端渲染）｜ 失效条件：需要新增动作时先确认它作用于右键的那篇笔记，而不是当前主笔记
- [约束] **不调用** `workspace.trigger('file-menu', ...)`，也不监听 `file-menu` 拼菜单 ｜ 依据：2026-12-13 实测，核心插件经该事件塞入「局部关系图 / 反向链接列表 / 出链列表 / 笔记属性 / 大纲」，全部作用于当前主笔记，与右键目标不一致
- [约束] 分屏必须锚定主编辑区最近 leaf（`getMostRecentLeaf(rootSplit)` + `createLeafBySplit`），不能锚定本视图 leaf，否则侧栏被切开
- [约束] 用 `openFile(file, { active: true })` 打开，否则 `file-open` 守卫（`file !== getActiveFile()`）会拦掉面板跟随刷新
- [偏好] 不新增设置项、不改持久化格式、不引入新依赖

## 2. 入口与锚点

- 验证：`npm run build`、`npm run lint`（`main.js` 由 build 生成，test vault 经 junction 直接读这份产物）
- `renderFileRow` — 行级 `contextmenu` 绑定点，绑整行而非链接（`src/`）
- `showFileMenu` — 组装三条打开命令并弹出菜单（`src/`）
- `openInSplit` — 按方向在主编辑区分屏并打开笔记（`src/`）

## 3. 已否决的路

- 复用 `file-menu` 事件生成「原生」菜单 — 该事件下发的是 Obsidian 自带的文件操作与核心视图入口，其中多条作用于当前主笔记，在只读关系面板里读起来像 bug；且无法过滤已添加的项。不要重提。
- 纯依赖 `file-menu` 带出打开类命令 — 该事件也不下发打开命令，实测菜单里只剩自建项。
- 自渲染 + 设置里让用户勾选显示项 — Obsidian 命令默认作用于活动文件/活动 leaf，从面板执行时目标不是右键的那篇笔记。
- 带出重命名 / 删除 / 移动等文件操作 — 面板是关系浏览视图，写操作在这里容易误触，保持只读。

## 4. 已知边界

- 主编辑区一个 leaf 都不剩时 `openInSplit` 退回 `getLeaf('split', direction)`，可能切在侧栏内部 — 极端布局，未处理。
- `createLeafBySplit` 的 `before` 默认值未在类型定义中标注，「右侧/下方」依赖 Obsidian 自身行为 — 实测方向相反时调整该参数。
- 「在新标签页中打开」走 `getLeaf('tab')`，与面板内 Ctrl+点击同一路径 — 若该路径在侧栏触发时开在侧栏内，两者会一起表现为该行为。
- 「在新窗口中打开」用 `Platform.isDesktopApp` 包了守卫（插件 `isDesktopOnly: false`）— 移动端不渲染该项，不要去掉守卫。
