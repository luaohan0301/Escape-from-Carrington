# Escape from Carrington

**V0.4.1 — Red Devils Edition**

一款以卡灵顿训练基地为灵感的同人 2D 像素游戏。红魔的大巴开不走，球员得在终场哨响之前找到能开的小货车。菜单积分榜、剧情和《The Carrington Times》新闻均为原创虚构内容，积分榜并非实时战绩。

## 本地运行

需要 Node.js 22.12+ 和 npm。在项目根目录执行：

```sh
npm ci
npm run dev
```

用 Chrome 打开终端显示的地址。要在同一局域网的手机上试玩，可用 `npm run dev -- --host 0.0.0.0` 启动，再打开终端显示的网络地址。

## 玩法

1. 主菜单选择赛季剧情。积分榜随剧情切换，显示 20 支球队和最近五场结果，红色标记曼联，↓ 标记降级区。点击「开球」查看赛前简报。
2. 点击「开始撤离」进入地图。首次移动或交互启动倒计时。靠近大巴后按 **E** 或点「交互」，再去停车场找到小货车并交互完成撤离。
3. 球迷警觉时显示 `!`，拉开距离可避开挑战。进入挑战后，等游标进入金色区时按 **E** 或点「挑战」。球迷不满度越高，游标越快、判定区越窄。错过挑战会损失体力，仍可继续撤离。
4. 场内会随机出现助威、广播或补给快讯。胜负结算采用《The Carrington Times》终场特刊，可重开当前剧情或返回主菜单。

| 难度与虚构剧情 | 曼联排名 | 初始不满 | 球迷人数 | 倒计时 |
| --- | ---: | ---: | ---: | ---: |
| 简单 · 争四希望 | 5 | 25 | 9 | 110 秒 |
| 普通 · 赛季危机 | 11 | 45 | 12 | 90 秒 |
| 困难 · 保级大战 | 18 | 65 | 15 | 70 秒 |

**WASD / 方向键**移动，按住 **Shift** 加速，按 **P** 暂停或继续。触屏可使用虚拟方向键、加速、交互和地图上方的暂停按钮。冲刺消耗体力，步行恢复。浏览器不支持元素全屏时，「全屏」会在页面内放大游戏。

## 项目结构

- `src/data/standings.json` 保存三套虚构榜单，`src/standings.js` 提供 `getTable(season)`，统一返回 `{ source, round, rows }`。未来可由 API 适配器预取、归一化数据后提供同结构的表格，菜单渲染和游戏机制无需读取 API 原始响应。
- `src/red-devils.js` 存放赛季新闻、任务提示、快讯和结算文案，`src/season-menu.js` 管理选季、滚动新闻、积分榜和简报。
- `src/pixel-actors.js` 和 `src/training-art.js` 绘制原创像素人物、球衣、球迷标语、车辆和训练设施。
- `src/base-scene.js` 协调游戏状态，`src/fan-crowd.js` 管理球迷状态机，`src/game-config.js` 集中管理难度和游戏参数，`src/escape-objective.js` 维护车辆任务与胜负条件。

荣誉墙上的年份取自曼联公开荣誉记录，榜单的球队名单参考 2024/25 英超阵容，三套比赛成绩均为虚构。 [曼联欧洲冠军荣誉](https://www.manutd.com/en/club/history/trophy-room/european-cup-champions-league) · [英超 2024/25 开季公告](https://www.premierleague.com/es/news/4033069)

`npm run build` 生成静态文件至 `dist/`。开发进度见 [DEVELOPMENT.md](DEVELOPMENT.md)。
