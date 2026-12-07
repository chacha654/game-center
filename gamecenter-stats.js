/* GameCenter CloudBase page-view tracking */
(() => {
    "use strict";

    const script = document.currentScript;
    const gameId = script && script.dataset.gameId;

    if (!gameId) {
        console.warn("GameCenter 统计：缺少 data-game-id");
        return;
    }

    const API_URL = "https://classical-orca-d3gj4jpp75c22d593-1542796321.ap-shanghai.app.tcloudbase.com/gamecenter-stats";

    // 每次游戏页面实际加载时记录一次访问；不影响游戏本身的运行。
    fetch(API_URL, {
        method: "POST",
        mode: "cors",
        cache: "no-store",
        keepalive: true,
        headers: {
            // 使用简单请求，避免 application/json 触发额外的 CORS 预检。
            "Content-Type": "text/plain;charset=UTF-8"
        },
        body: JSON.stringify({
            action: "visit",
            game_id: gameId
        })
    }).then(response => {
        if (!response.ok) {
            console.warn("GameCenter 统计请求失败：HTTP", response.status, gameId);
        }
        return response.json().catch(() => null);
    }).then(result => {
        if (result && !result.success) {
            console.warn("GameCenter 统计未成功：", result.message || gameId);
        }
    }).catch(error => {
        console.warn("GameCenter 统计暂时不可用，不影响游戏：", error);
    });
})();
