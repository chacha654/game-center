GALAXIAN ES Module 拆分版

目录结构：
index.html       页面结构与 CSS
js/main.js       页面初始化、按钮绑定与游戏主循环
js/game.js       游戏状态、输入、更新与碰撞逻辑
js/render.js     Canvas 绘制逻辑（通过 installRenderMethods 注入游戏类）
js/config.js     游戏常量、精灵像素图与精灵缓存
js/audio.js      Web Audio 合成音效

运行方式：请使用 VS Code Live Server 或其他本地 HTTP 服务打开 index.html。
ES Module 不支持直接 file:// 双击运行。
