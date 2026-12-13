# CABAL 勇士们 - 经典脚本拆分版

## 文件结构

```text
cabal-classic-split/
├── index.html
├── style.css
└── js/
    ├── config.js
    ├── audio.js
    ├── input.js
    └── game.js
```

## 加载方式

本项目使用普通 HTML `<script>` 标签，**没有使用 `type="module"`、`import` 或 `export`**。

脚本加载顺序不可随意调整：

1. `config.js`：定义全局 `CONFIG`
2. `audio.js`：定义 `RetroSound` 和全局 `sfx`
3. `input.js`：定义 `InputManager`
4. `game.js`：定义 `CabalGame` 并启动游戏

## 运行

用 VS Code 的 Live Server 打开 `index.html` 即可。

注意：不要只单独打开 `js` 文件；请以项目根目录的 `index.html` 为入口。
