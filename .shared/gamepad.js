
/**
 * GameCenter Gamepad-to-Keyboard 1.0
 * 手柄输入转换为键盘事件
 *
 * 摇杆 / 十字键：W A S D
 * A / B / X / Y：J K U I
 *
 * 普通 JS，无需 Module，无第三方依赖
 */

(function (global) {
    "use strict";

    const GamePad = {

        // 摇杆灵敏度
        deadZone: 0.25,

        // 摇杆启动阈值
        engageZone: 0.35,

        // 当前手柄
        gamepadIndex: null,

        // 已按下的键及其输入来源
        keySources: new Map(),

        // 当前每个手柄的输入状态
        padStates: new Map(),

        // 按键映射
        buttonMapping: {
            0: "j",  // A
            1: "k",  // B
            2: "u",  // X
            3: "i"   // Y
        },

        // 方向键映射
        directionMapping: {
            UP: "w",
            DOWN: "s",
            LEFT: "a",
            RIGHT: "d"
        },

        // 摇杆方向状态
        axisStates: new Map(),

        // 是否运行
        running: false,

        /**
         * 初始化
         */
        init() {
            if (this.running) return;

            this.running = true;

            window.addEventListener(
                "gamepadconnected",
                (e) => {
                    console.log(
                        "[GameCenter] 手柄已连接:",
                        e.gamepad.id
                    );

                    this.gamepadIndex = e.gamepad.index;
                    this.emit("connected", e.gamepad);
                }
            );

            window.addEventListener(
                "gamepaddisconnected",
                (e) => {
                    console.log(
                        "[GameCenter] 手柄已断开:",
                        e.gamepad.id
                    );

                    this.releasePad(e.gamepad.index);

                    if (this.gamepadIndex === e.gamepad.index) {
                        this.gamepadIndex = null;
                    }

                    this.emit("disconnected", e.gamepad);
                }
            );

            // 页面失去焦点时释放按键
            window.addEventListener("blur", () => {
                this.releaseAll();
            });

            document.addEventListener(
                "visibilitychange",
                () => {
                    if (document.hidden) {
                        this.releaseAll();
                    }
                }
            );

            this.loop();

            console.log("[GameCenter] GamePad 系统已启动");
        },

        /**
         * 主循环
         */
        loop() {
            if (!this.running) return;

            this.update();

            requestAnimationFrame(() => this.loop());
        },

        /**
         * 获取手柄
         */
        getPads() {
            if (!navigator.getGamepads) return [];

            return Array.from(navigator.getGamepads())
                .filter(Boolean);
        },

        /**
         * 更新手柄状态
         */
        update() {
            const pads = this.getPads();
            const activeIndexes = new Set();

            for (const pad of pads) {
                activeIndexes.add(pad.index);

                this.gamepadIndex = pad.index;

                this.updatePad(pad);
            }

            // 清理已经消失的手柄
            for (const index of this.padStates.keys()) {
                if (!activeIndexes.has(index)) {
                    this.releasePad(index);
                }
            }

            if (pads.length === 0) {
                this.gamepadIndex = null;
            }
        },

        /**
         * 更新单个手柄
         */
        updatePad(pad) {
            const index = pad.index;

            if (!this.padStates.has(index)) {
                this.padStates.set(index, new Set());
            }

            const previous = this.padStates.get(index);
            const current = new Set();

            // =========================
            // 1. 摇杆输入
            // =========================

            const x = pad.axes[0] || 0;
            const y = pad.axes[1] || 0;

            const axisKey = index;

            const oldAxis = this.axisStates.get(axisKey) || {
                LEFT: false,
                RIGHT: false,
                UP: false,
                DOWN: false
            };

            const nextAxis = {
                LEFT: this.getAxisState(
                    -x,
                    oldAxis.LEFT
                ),

                RIGHT: this.getAxisState(
                    x,
                    oldAxis.RIGHT
                ),

                UP: this.getAxisState(
                    -y,
                    oldAxis.UP
                ),

                DOWN: this.getAxisState(
                    y,
                    oldAxis.DOWN
                )
            };

            this.axisStates.set(axisKey, nextAxis);

            for (const direction of Object.keys(nextAxis)) {
                if (nextAxis[direction]) {
                    current.add("axis_" + direction);
                }
            }

            // =========================
            // 2. 十字键输入
            // =========================

            const dpadMapping = {
                12: "UP",
                13: "DOWN",
                14: "LEFT",
                15: "RIGHT"
            };

            for (const [buttonIndex, direction]
                of Object.entries(dpadMapping)) {

                const button = pad.buttons[buttonIndex];

                if (button && button.pressed) {
                    current.add("dpad_" + direction);
                }
            }

            // =========================
            // 3. A/B/X/Y 输入
            // =========================

            for (const [buttonIndex, key]
                of Object.entries(this.buttonMapping)) {

                const button = pad.buttons[buttonIndex];

                if (button && button.pressed) {
                    current.add("button_" + buttonIndex);
                }
            }

            // =========================
            // 4. 更新输入状态
            // =========================

            // 释放已经松开的输入
            for (const source of previous) {
                if (!current.has(source)) {
                    this.removeSource(
                        this.getKeyForSource(source),
                        index + "_" + source
                    );
                }
            }

            // 注册新输入
            for (const source of current) {
                if (!previous.has(source)) {
                    this.addSource(
                        this.getKeyForSource(source),
                        index + "_" + source
                    );
                }
            }

            this.padStates.set(index, current);
        },

        /**
         * 摇杆死区与迟滞处理
         */
        getAxisState(value, wasPressed) {
            if (wasPressed) {
                return value > this.deadZone;
            }

            return value > this.engageZone;
        },

        /**
         * 根据输入来源获取键盘按键
         */
        getKeyForSource(source) {
            if (source.startsWith("axis_")) {
                const direction = source.substring(5);

                return this.directionMapping[direction];
            }

            if (source.startsWith("dpad_")) {
                const direction = source.substring(5);

                return this.directionMapping[direction];
            }

            if (source.startsWith("button_")) {
                const index = source.substring(7);

                return this.buttonMapping[index];
            }

            return null;
        },

        /**
         * 添加按键输入来源
         */
        addSource(key, source) {
            if (!key) return;

            if (!this.keySources.has(key)) {
                this.keySources.set(key, new Set());
            }

            const sources = this.keySources.get(key);

            const wasPressed = sources.size > 0;

            sources.add(source);

            // 第一次按下才发送 keydown
            if (!wasPressed && sources.size > 0) {
                this.dispatchKey(key, "keydown");
            }
        },

        /**
         * 移除按键输入来源
         */
        removeSource(key, source) {
            if (!key || !this.keySources.has(key)) return;

            const sources = this.keySources.get(key);

            sources.delete(source);

            // 所有来源都释放后才发送 keyup
            if (sources.size === 0) {
                this.dispatchKey(key, "keyup");
                this.keySources.delete(key);
            }
        },

        /**
         * 模拟键盘事件
         */
        dispatchKey(key, type) {
            const upper = key.toUpperCase();

            const keyCode = upper.charCodeAt(0);

            const event = new KeyboardEvent(type, {
                key: key,
                code: "Key" + upper,
                keyCode: keyCode,
                which: keyCode,
                bubbles: true,
                cancelable: true,
                composed: true
            });

            document.dispatchEvent(event);

            this.emit(type, key);
        },

        /**
         * 释放某个手柄的所有按键
         */
        releasePad(index) {
            const sources = this.padStates.get(index);

            if (sources) {
                for (const source of sources) {
                    this.removeSource(
                        this.getKeyForSource(source),
                        index + "_" + source
                    );
                }
            }

            this.padStates.delete(index);
            this.axisStates.delete(index);
        },

        /**
         * 释放所有按键
         */
        releaseAll() {
            for (const index of this.padStates.keys()) {
                this.releasePad(index);
            }

            // 防止遗留按键
            for (const [key] of this.keySources) {
                this.dispatchKey(key, "keyup");
            }

            this.keySources.clear();
        },

        /**
         * 事件监听
         */
        listeners: {},

        on(event, callback) {
            if (!this.listeners[event]) {
                this.listeners[event] = [];
            }

            this.listeners[event].push(callback);
        },

        off(event, callback) {
            if (!this.listeners[event]) return;

            this.listeners[event] =
                this.listeners[event].filter(
                    fn => fn !== callback
                );
        },

        emit(event, data) {
            const callbacks = this.listeners[event] || [];

            callbacks.forEach(callback => callback(data));
        },

        /**
         * 停止系统
         */
        destroy() {
            this.releaseAll();
            this.running = false;
            this.gamepadIndex = null;
        }
    };

    global.GamePad = GamePad;

    GamePad.init();

})(window);
