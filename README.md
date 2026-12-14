# Page Battle · 在工作页面上尽情破坏！

这是一款在当前网页上玩的飞船小游戏。你正在看的标题、图片、按钮和待办事项都是靶子。击中后，元素消失，周围的内容随网页布局重新排列。

## 送给朋友

只需发送 [安装页](docs/index.html) 这一个 HTML 文件。用电脑上的 Chrome 打开，点击「在本页试玩」，按住空格就能打掉示例里的待办事项。

1. 按 Ctrl + Shift + B 显示书签栏，Mac 使用 ⌘ + Shift + B。
2. 把黄色的 **Page Battle** 按钮拖到书签栏。
3. 切换到想玩的普通网页，点一下书签。再次点击或按 Esc 退出并还原。

也可以用 Chrome 书签管理器的「导入书签」选择 [Page Battle Bookmarks.html](<docs/Page Battle Bookmarks.html>)。它只包含一个书签。导出的代码完全内嵌，启动后无需联网加载脚本。更新版本时请用新版书签替换旧书签。

| 按键 | 动作 |
| --- | --- |
| W 或 ↑ | 向机头方向推进，松开后滑行 |
| A / D 或 ← / → | 左转 / 右转 |
| S 或 ↓ | 刹车 |
| 空格 | 点射或按住连续射击 |
| P | 暂停或继续 |
| R | 还原本局击中的元素，清零分数并继续 |
| Esc 或再点一次书签 | 退出、移除游戏画布并还原 |

## 游戏如何作用于网页

- 飞船在屏幕边缘穿越。固定 120 Hz 物理步长，分开计算朝向、速度和位移。连续击中目标能获得最高 5 倍加分。
- 透明 Canvas 只绘制飞船、弹道、碎片和计分。沿弹道逐点调用 `document.elementFromPoint()`，优先命中可见的末级 DOM 元素，也支持开放的 Shadow DOM。
- 命中时暂时将目标的内联 `display` 改为 `none !important`。保留原节点、监听器及原来的显示样式，退出时还原。游戏不点击页面控件、不提交表单，也不上传页面内容。
- 输入框或可编辑区域获得焦点时，点击空白处再操作。Chrome 内置页、受限页面以及阻止脚本执行的网站可能无法使用。跨域 iframe 内部、Canvas 内的图像和封闭组件内部没有可供书签直接命中的普通 DOM。
- 还原只撤销游戏造成的显示变化，无法回滚网站自身的数据更新、重新渲染或导航。建议先保存正在编辑的重要内容。

## 构建

使用 Node.js 20 或更高版本。

```sh
npm ci --legacy-peer-deps
npm run build
npm test
```

默认构建输出可拖拽和试玩的 `dist/Page Battle.html`，以及能直接导入的 `dist/Page Battle Bookmarks.html`。同步生成 `docs/` 中的静态文件，便于通过 GitHub Pages 分享。安装页用同一个书签地址进行试玩。

- `bookmark/play.mjs` 管理输入、画布、粒子和退出清理。
- `bookmark/targets.mjs` 负责真实网页的命中和还原。
- `bookmark/flight.mjs` 实现推进、转向、刹车和边界穿越。
- `bookmark/build.mjs` 使用 esbuild 打包书签并生成安装页。
- 经典 Chrome 扩展保留在 `src/`。用 `npm run dev` 开发，`npm run build:extension` 构建。旧插件会直接移除网页节点，书签版支持原地还原。
- 独立街机实验保留在 `web/`。需要时可用 `npm run build:web` 单独生成 `dist/arcade/index.html`。
