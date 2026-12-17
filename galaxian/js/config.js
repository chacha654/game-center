// 游戏常量、像素精灵图谱与离屏缓存
    export const PALETTE = {
        '.': null,
        'W': '#FFFFFF', // 纯白装甲
        'R': '#FF2442', // 街机亮红
        'B': '#1E90FF', // 经典深蓝
        'C': '#00F0FF', // 荧光青蓝
        'Y': '#FFD700', // 旗舰金黄
        'P': '#D946EF', // 突击紫红
        'O': '#FF7B00', // 引擎橙焰
        'G': '#39FF14'  // 辅助亮绿
    };

    // 精灵像素图谱 (对称设计，每个字符代表一个像素点)
    export const SPRITE_MAPS = {
        // 玩家 Galaxip 主体 (不含顶部导弹，导弹根据是否已发射动态绘制)
        playerBody: [
            ".......W.......",
            ".......W.......",
            "......WWW......",
            "......WWW......",
            ".....WWBWW.....",
            "..R..WWBWW..R..",
            "..R..WWWWW..R..",
            "..W.RWWWWWR.W..",
            "..W.RWWWWWR.W..",
            "W.W.RRRRRRR.W.W",
            "W.WWWWWWWWWWW.W",
            "WWWWWWWRWWWWWWW",
            "WWWW.WWRWW.WWWW",
            "WW...R.R.R...WW",
            "W......O......W"
        ],
        // 玩家顶部装填的子弹弹头 (未发射时显示在机头)
        playerTipLoaded: [
            ".......R.......",
            ".......R.......",
            ".......Y......."
        ],
        // 旗舰 Galboss (黄色与红色相间，帧1与帧2)
        flagship_0: [
            "....Y.....Y....",
            ".....Y...Y.....",
            "...YYYYYYYYY...",
            "..YYRYYYYYRYY..",
            ".YYYYYYYYYYYYY.",
            "YYYYRYYYYYRYYYY",
            "YY.YYYYYYYYY.YY",
            "YY..YY.Y.YY..YY",
            ".....Y...Y.....",
            "....R.....R...."
        ],
        flagship_1: [
            "...Y.......Y...",
            "....Y.....Y....",
            "...YYYYYYYYY...",
            "..YYRYYYYYRYY..",
            ".YYYYYYYYYYYYY.",
            "YYYYRYYYYYRYYYY",
            ".Y..YYYYYYY..Y.",
            "....YY.Y.YY....",
            "...Y.......Y...",
            "..R.........R.."
        ],
        // 红色护卫机 (Red Escorts)
        red_0: [
            "....R.....R....",
            ".....R...R.....",
            "...RRRRRRRRR...",
            "..RRYRRRRRYRR..",
            ".RRRRRRRRRRRRR.",
            "RRRR.RRRRR.RRRR",
            "RR...RRRRR...RR",
            ".....R...R.....",
            "....Y.....Y...."
        ],
        red_1: [
            "...R.......R...",
            "....R.....R....",
            "...RRRRRRRRR...",
            "..RRYRRRRRYRR..",
            ".RRRRRRRRRRRRR.",
            ".RRR.RRRRR.RRR.",
            "..R..RRRRR..R..",
            "....R.....R....",
            "...Y.......Y..."
        ],
        // 紫色突击机 (Purple Raiders)
        purple_0: [
            "....P.....P....",
            ".....P...P.....",
            "...PPPPPPPPP...",
            "..PPYPPPPPYPP..",
            ".PPPPPPPPPPPPP.",
            "PPPP.PPPPP.PPPP",
            "PP...PPPPP...PP",
            ".....P...P.....",
            "....C.....C...."
        ],
        purple_1: [
            "...P.......P...",
            "....P.....P....",
            "...PPPPPPPPP...",
            "..PPYPPPPPYPP..",
            ".PPPPPPPPPPPPP.",
            ".PPP.PPPPP.PPP.",
            "..P..PPPPP..P..",
            "....P.....P....",
            "...C.......C..."
        ],
        // 蓝色/青色工蜂 (Blue/Cyan Drones)
        blue_0: [
            "....C.....C....",
            ".....B...B.....",
            "...BBBBBBBBB...",
            "..BBYBBBBBYBB..",
            ".BBBBBBBBBBBBB.",
            "BBBB.BBBBB.BBBB",
            "BB...BBBBB...BB",
            ".....C...C.....",
            "....C.....C...."
        ],
        blue_1: [
            "...C.......C...",
            "....B.....B....",
            "...BBBBBBBBB...",
            "..BBYBBBBBYBB..",
            ".BBBBBBBBBBBBB.",
            ".BBB.BBBBB.BBB.",
            "..B..BBBBB..B..",
            "....C.....C....",
            "...C.......C..."
        ],
        // 关卡小旗帜 (1关小旗)
        flagSmall: [
            "RWWWW",
            "RRRRR",
            "RRRRR",
            "R....",
            "R....",
            "R...."
        ],
        // 关卡大旗帜 (10关大旗)
        flagLarge: [
            "YRRRRRR",
            "YRRRRRR",
            "YRRRRRR",
            "YRRRRRR",
            "Y......",
            "Y......",
            "Y......"
        ]
    };

    // 将像素矩阵离屏预渲染为高清晰 Canvas 贴图以提升渲染性能
    export const SpriteCache = {};
    export function buildSpriteCache() {
        for (const [key, matrix] of Object.entries(SPRITE_MAPS)) {
            const scale = (key === 'flagSmall' || key === 'flagLarge') ? 3 : 3.2;
            const rows = matrix.length;
            const cols = matrix[0].length;
            const offCanvas = document.createElement('canvas');
            offCanvas.width = Math.ceil(cols * scale);
            offCanvas.height = Math.ceil(rows * scale);
            const octx = offCanvas.getContext('2d');

            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const ch = matrix[r][c];
                    const color = PALETTE[ch];
                    if (color) {
                        octx.fillStyle = color;
                        octx.fillRect(
                            Math.floor(c * scale),
                            Math.floor(r * scale),
                            Math.ceil(scale),
                            Math.ceil(scale)
                        );
                    }
                }
            }
            SpriteCache[key] = offCanvas;
        }
    }
    export const CANVAS_W = 1200;
    export const CANVAS_H = 800;

    // 编队配置：严格遵循 6 行经典阵型
    // 第1行: 2架旗舰 | 第2行: 6架红护卫 | 第3行: 8架紫突击 | 第4-6行: 每行10架蓝工蜂
    export const FORMATION_ROWS = [
        { type: 'flagship', count: 2,  baseScore: 60, diveScore: 150, yOffset: 0 },
        { type: 'red',      count: 6,  baseScore: 40, diveScore: 80,  yOffset: 46 },
        { type: 'purple',   count: 8,  baseScore: 30, diveScore: 60,  yOffset: 92 },
        { type: 'blue',     count: 10, baseScore: 30, diveScore: 60,  yOffset: 138 },
        { type: 'blue',     count: 10, baseScore: 30, diveScore: 60,  yOffset: 184 },
        { type: 'blue',     count: 10, baseScore: 30, diveScore: 60,  yOffset: 230 }
    ];
