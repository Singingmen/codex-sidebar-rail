# Codex 侧栏导航（codex-sidebar-rail）

Codex++ 拓展（0.1.3）。在 Codex 26.1212.4238.0 的平铺侧栏左侧恢复一条 52px 的独立图标导航栏，并把 Codex++ 的四个入口、本地额度环接回去。

## 背景

- Codex 26.1212.4238.0 不再渲染原生 `nav[data-app-navigation-rail]`；旧市场脚本 `codex-native-navigation` 3.2.0 依赖的 4 个功能开关已有 3 个消失，作者于 2026-12-06 下架。
- `codex-quota-ring` 0.3.6 只认 `nav[aria-label="应用导航"]`，找不到时移除额度环入口。
- 本拓展在 `[data-sidebar-navigation-root][data-sidebar-flat="true"]` 之前插入 `nav#cpr-side-rail`（`data-app-navigation-rail="true"`、`aria-label="应用导航"`）。

## 行为

| 入口 | 来源 | 说明 |
|---|---|---|
| 主页 | 自建按钮（`data-sidebar-destination="codex-sidebar-rail:home"`） | Codex++ 用它作 rail 模板与锚点；点击时若 Codex++ 页面打开则关闭返回，否则点「新聊天」 |
| Codex++ / 任务面板 / 拓展 / 推荐内容 | Codex++ 2.9.13 的 `installCodexPlusRailNavigation` 检测到 `nav[data-app-navigation-rail]` 后注入 | 同时自动移除右侧 `#codex-plus-sidebar-nav` |
| 插件 / 更多 / 设置 | 镜像右侧 `[data-sidebar-destination="builtin:skills"]`、`button[aria-haspopup="menu"]`、`button[data-block][aria-haspopup="menu"]` | 原按钮留在 React 树里（打 `data-cpr-source` 后 CSS 隐藏），点击用 `.click()` 或 Enter keydown 转发；Esc/pointerdown 后重同步 `aria-expanded` |
| 额度环 | `codex-quota-ring` 0.3.6 搜索 `nav[aria-label="应用导航"]` 后 append `.codex-quota-ring-widget` | 绝对定位 `bottom:48px; left:8px`；`:has(> .codex-quota-ring-widget) .cpr-links` 让出 45px |
| 提示条 | `.cpr-hint` | 悬停/键盘聚焦 160ms 后显示按钮标签（「插件」「更多」「设置」等），离开/失焦隐藏 |

- `syncLinks` 只镜像 `[data-sidebar-primary-navigation] [data-sidebar-nav-list] > :is(button, a)` 与 profile；`aria-current="page"` 与 `data-selected` 同步到镜像按钮，主页在没有其它选中项时高亮。
- Codex++ 页面打开时点击主页：先点原生返回；若页面仍开，往 `[data-sidebar-navigation-root]` 临时插一个隐藏 button 并 click，触发 Codex++ 的关闭处理器。

## 文件

| 文件 | 说明 |
|---|---|
| `codexpp.json` | Codex++ 清单（id `codex-sidebar-rail`、version 0.1.3、renderer `renderer.js`、engines codexpp 1） |
| `renderer.js` | 全部实现：样式注入、rail 挂载、镜像/同步/转发、卸载清理 |

## 安装 / 更新

- 把整个目录复制到 `%APPDATA%\Codex++\user_scripts\codex-sidebar-rail\`。
- 或在 Codex 对话里用 Codex++ 扩展 MCP：`codexpp_extension_write({ id: "codex-sidebar-rail", newExtension: true, files: [...] })`（写入请求需带 MCP `_meta.threadId`）。
- 重载：Codex++ 管理器「本地拓展 → 热重载」，或页面执行 `window.__codexPlusUserScripts.prepareReload()`（有旧脚本无 cleanups 时返回 `page` 并整页刷新）。
- 停用：Codex++ 管理器里关掉「侧栏导航」即回平铺侧栏；本拓展的清理是移除 rail、镜像按钮与 style。

## 兼容性 / 已知限制

- 选择器按 Codex 26.1212.4238.0 实测：`#app-shell-sidebar [data-sidebar-navigation-root][data-sidebar-flat="true"]`、`[data-sidebar-primary-navigation] [data-sidebar-nav-list]`、`[data-app-action-sidebar-scroll]`、`[data-block][aria-haspopup="menu"]`、`[data-codex-tab-conversation-drop-target]`。Codex 升级后先跑 `codexpp_extension_inspect` 复核。
- Codex 26.1212 的返回键在 `[data-app-shell-application-menu-bar]`，不在 `[data-app-shell-titlebar]`；Codex++ 2.9.13 的 `codexPlusNativeBackButton()` 搜不到它，所以用「临时隐藏 button」触发关闭处理器（见 `returnFromPage`）。
- 自动热重载可能被没有 cleanups 的旧脚本挡住（`codexpp_extension_write` 返回 `reload.reloaded=false`，`blockingScripts` 列出它们）；此时手动整页刷新即可（新页面 bootstrap 会重新 `/user-scripts/load`），或先停用那个旧脚本。
- 依赖 Codex++ 2.9.13 的 `installCodexPlusRailNavigation`（需要 `nav[data-app-navigation-rail]`）。

## 实测（2026-12-16，Codex 26.1212.4238.0 + Codex++ 2.9.13）

- 挂载：`#cpr-side-rail` rect `(0,36) 52×893`、`aria-label="应用导航"`；`#app-shell-sidebar` 宽 351 不变（rail 52 + root 299）；`scrollWidth == clientWidth == 1315`。
- rail 顺序：主页、Codex++、任务面板、拓展、推荐内容、分隔线、插件、更多、额度环、设置。
- 镜像源按钮 `position:absolute; visibility:hidden`；点「插件」进插件页且两侧 `aria-current=page`；点「更多」出现 `[role=menu]`（rect `(73,319) 172×84`，「定时任务 / 自定义边栏」）；点「设置」出现菜单（rect `(53,701) 335×187`）；Esc 后 `aria-expanded` 恢复 `false`；悬停「插件」出现提示「插件」。
- 点「主页」回新聊天视图；点 rail「拓展」打开 Codex++ 页面（列表含「侧栏导航」）；再点「主页」关闭页面回到新聊天视图。
- 侧栏折叠后 rail 随 root 移除，展开后重建且标签齐全。

## 许可

[PolyForm Noncommercial License 1.0.0](LICENSE)（SPDX: PolyForm-Noncommercial-1.0.0）：仅限非商业用途，不得用于商业目的。
