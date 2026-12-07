/**
 * 从 Umami Cloud 获取各游戏入口页的累计页面浏览量，生成 stats.json。
 * API Key 仅从 GitHub Actions Secret 读取，不写入前端文件。
 */

const WEBSITE_ID = "3605c372-c5de-4447-b327-792a391d7c52";
const API_BASE = "https://api.umami.is/v1";
const apiKey = process.env.UMAMI_API_KEY;

if (!apiKey) {
    console.log("未设置 UMAMI_API_KEY，跳过统计数据更新。现有 stats.json 保持不变。");
    process.exit(0);
}

const startAt = 0;
const endAt = Date.now();
const endpoint = new URL(`${API_BASE}/websites/${WEBSITE_ID}/metrics`);
endpoint.searchParams.set("startAt", String(startAt));
endpoint.searchParams.set("endAt", String(endAt));
endpoint.searchParams.set("type", "path");
endpoint.searchParams.set("eventType", "1"); // 只统计页面浏览，不包含自定义事件
endpoint.searchParams.set("limit", "500");

const response = await fetch(endpoint, {
    headers: {
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`
    }
});

if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Umami API 请求失败：HTTP ${response.status}\n${detail}`);
}

const rows = await response.json();
if (!Array.isArray(rows)) {
    throw new Error("Umami API 返回格式异常：预期为数组。");
}

const games = JSON.parse(await (await import("node:fs/promises")).readFile("games.json", "utf8"));
const counts = {};

for (const game of games) {
    counts[game.name] = 0;
}

// GitHub Pages 项目站点路径可能带 /GameCenter 前缀；
// 通过最后一个路径段匹配游戏文件夹名，避免依赖域名或仓库名前缀。
for (const row of rows) {
    const path = String(row.x || "").split("?")[0].replace(/\/$/, "");
    const lastSegment = decodeURIComponent(path.split("/").filter(Boolean).pop() || "");

    if (Object.prototype.hasOwnProperty.call(counts, lastSegment)) {
        counts[lastSegment] += Number(row.y) || 0;
    }
}

const output = {
    updatedAt: new Date().toISOString(),
    metric: "pageviews",
    games: counts
};

const fs = await import("node:fs/promises");
await fs.writeFile("stats.json", `${JSON.stringify(output, null, 2)}\n`, "utf8");
console.log(`已更新 ${Object.keys(counts).length} 个游戏的累计页面浏览量。`);
