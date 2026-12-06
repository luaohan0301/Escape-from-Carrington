# Escape from Carrington

一款虚构足球训练基地的 2D 俯视角像素游戏。球队大巴被堵在训练基地，球员得另找一条路。当前版本为 **V0.1 场地原型**，可以探索基地、绕过建筑和车辆，并查看正门与侧门。

## 本地运行

需要 Node.js 22.12+ 和 npm。在项目根目录执行：

```sh
npm ci
npm run dev
```

用 Chrome 打开终端显示的地址。以手机访问时，可用 `npm run dev -- --host 0.0.0.0`，再通过同一局域网打开终端显示的网络地址。项目使用 HTML、CSS、JavaScript、Phaser 3 和 Vite。

## 操作

- WASD / 方向键移动，按住 Shift 加速。
- 触屏上按住虚拟方向键，支持双指斜向移动。
- 使用「回到起点」从停车场重新出发。

## 项目结构

- `index.html` 与 `src/style.css` 定义页面、场地面板和操作界面。
- `src/main.js` 初始化 Phaser，连接页面和场景。
- `src/base-scene.js` 管理球员、场景更新和 Arcade Physics。
- `src/base-map.js` 定义地图、地标绘制和固定障碍。
- `src/controls.js` 统一键盘与触屏输入。

`npm run build` 生成静态文件至 `dist/`。开发阶段和验收条件见 [DEVELOPMENT.md](DEVELOPMENT.md)。
