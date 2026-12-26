# 恶魔城：月影轮舞 (ESM 模块化版本)

已从单文件 `index.html` 拆分为标准 ES Module 结构（需通过本地 HTTP 服务器运行，例如 `npx serve .` 或 `python3 -m http.server`）：

- `index.html` — DOM 壳层与 `<script type="module" src="./src/main.js">` 入口
- `style.css` — 样式、GBA 边框与响应式/触屏控制样式
- `src/main.js` — 主循环与初始化
- `src/core/` — 常量 (`constants.js`)、运行时状态 (`state.js`)、键盘/触屏输入 (`input.js`)
- `src/audio/chiptune.js` — Web Audio 芯片音乐与音效合成器
- `src/data/` — 武器库 (`weapons.js`)、魂魄库 (`souls.js`)、怪物/Boss 数据库 (`enemies.js`)
- `src/world/rooms.js` — 12 个连通房间、平台、烛台与隐藏墙壁
- `src/entities/player.js` — 角色状态与属性计算
- `src/systems/` — 存档读档 (`save.js`)、战斗与掉落 (`combat.js`)、物理与 AI 主引擎 (`engine.js`)
- `src/ui/renderer.js` — Canvas 像素渲染、HUD、地图与菜单
