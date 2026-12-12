
/**
 * GameCenter Gamepad-to-Keyboard 2.0
 *
 * 摇杆 / 十字键：W A S D
 * A / B / X / Y：J K U I
 * LB / RB：Q / E
 * LT / RT：Shift / Ctrl
 * Start：Enter
 *
 * 普通 JS，无需 Module，无第三方依赖
 */

(function (global) {
    "use strict";

    const GamePad = {

        // 摇杆死区
        deadZone: 0.25,

        // 摇杆启动阈值（迟滞）
        engageZone: 0.35,

        // 手柄状态
        gamepadIndex: null,
        running: false,

        // 物理输入来源记录
        padStates: new Map(),
        axisStates: new Map(),

        // 每个键当前有哪些输入来源
        keySources: new Map(),

        // 普通按键映射
        buttonMapping: {
            0: "j",       // A
            1: "k",       // B
            2: "u",       // X
            3: "i",       // Y
            4: "q",       // LB
            5: "e",       // RB
            6: "shift",   // LT
            7: "ctrl",    // RT
            9: "enter"    // Start
        },

        // 方向映射
        directionMapping: {
            UP: "w",
            DOWN: "s",
            LEFT: "a",
            RIGHT: "d"
        },

        // 事件监听器
        listeners: {},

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

            // 页面隐藏时释放按键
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
         * 获取所有连接的手柄
         */
        getPads() {
            if (!navigator.getGamepads) return [];

            return Array.from(navigator.getGamepads())
                .filter(Boolean);
        },

        /**
         * 更新所有手柄
         */
        update() {
            const pads = this.getPads();
            const activeIndexes = new Set();

            for (const pad of pads) {
                activeIndexes.add(pad.index);

                this.gamepadIndex = pad.index;

                this.updatePad(pad);
            }

            // 清理已经断开的手柄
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
            // 1. 左摇杆
            // =========================

            const x = pad.axes[0] || 0;
            const y = pad.axes[1] || 0;

            const oldAxis = this.axisStates.get(index) || {
                LEFT: false,
                RIGHT: false,
                UP: false,
                DOWN: false
            };

            const nextAxis = {
                LEFT: this.getAxisState(-x, oldAxis.LEFT),
                RIGHT: this.getAxisState(x, oldAxis.RIGHT),
                UP: this.getAxisState(-y, oldAxis.UP),
                DOWN: this.getAxisState(y, oldAxis.DOWN)
            };

            this.axisStates.set(index, nextAxis);

            for (const direction of Object.keys(nextAxis)) {
                if (nextAxis[direction]) {
                    current.add("axis_" + direction);
                }
            }

            // =========================
            // 2. 十字键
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
            // 3. 按键映射
            // =========================

            for (const [buttonIndex]
                of Object.entries(this.buttonMapping)) {

                const button = pad.buttons[buttonIndex];

                if (button && button.pressed) {
                    current.add("button_" + buttonIndex);
                }
            }

            // =========================
            // 4. 释放已经松开的输入
            // =========================

            for (const source of previous) {
                if (!current.has(source)) {
                    this.removeSource(
                        this.getKeyForSource(source),
                        index + "_" + source
                    );
                }
            }

            // =========================
            // 5. 注册新输入
            // =========================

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
         * 摇杆死区和迟滞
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
         * 添加按键来源
         */
        addSource(key, source) {
            if (!key) return;

            if (!this.keySources.has(key)) {
                this.keySources.set(key, new Set());
            }

            const sources = this.keySources.get(key);

            const wasPressed = sources.size > 0;

            sources.add(source);

            // 第一次按下才触发 keydown
            if (!wasPressed && sources.size > 0) {
                this.dispatchKey(key, "keydown");
            }
        },

        /**
         * 移除按键来源
         */
        removeSource(key, source) {
            if (!key || !this.keySources.has(key)) return;

            const sources = this.keySources.get(key);

            sources.delete(source);

            // 所有输入来源都释放后才触发 keyup
            if (sources.size === 0) {
                this.dispatchKey(key, "keyup");

                this.keySources.delete(key);
            }
        },

        /**
         * 模拟键盘事件
         */
        dispatchKey(key, type) {
            const specialKeys = {
                shift: {
                    key: "Shift",
                    code: "ShiftLeft",
                    keyCode: 16
                },

                ctrl: {
                    key: "Control",
                    code: "ControlLeft",
                    keyCode: 17
                },

                enter: {
                    key: "Enter",
                    code: "Enter",
                    keyCode: 13
                }
            };

            const upper = key.toUpperCase();

            const info = specialKeys[key] || {
                key: key,
                code: "Key" + upper,
                keyCode: upper.charCodeAt(0)
            };

            const event = new KeyboardEvent(type, {
                key: info.key,
                code: info.code,
                keyCode: info.keyCode,
                which: info.keyCode,
                bubbles: true,
                cancelable: true,
                composed: true,
                shiftKey: key === "shift",
                ctrlKey: key === "ctrl"
            });

            document.dispatchEvent(event);

            this.emit(type, key);
        },

        /**
         * 释放指定手柄的所有按键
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
         * 释放全部按键
         */
        releaseAll() {
            for (const index of Array.from(this.padStates.keys())) {
                this.releasePad(index);
            }

            // 清理残留按键
            for (const [key] of this.keySources) {
                this.dispatchKey(key, "keyup");
            }

            this.keySources.clear();
        },

        /**
         * 注册事件监听
         */
        on(event, callback) {
            if (!this.listeners[event]) {
                this.listeners[event] = [];
            }

            this.listeners[event].push(callback);
        },

        /**
         * 移除事件监听
         */
        off(event, callback) {
            if (!this.listeners[event]) return;

            this.listeners[event] =
                this.listeners[event].filter(
                    fn => fn !== callback
                );
        },

        /**
         * 触发事件
         */
        emit(event, data) {
            const callbacks = this.listeners[event] || [];

            callbacks.forEach(callback => callback(data));
        },

        /**
         * 停止手柄系统
         */
        destroy() {
            this.releaseAll();

            this.running = false;
            this.gamepadIndex = null;

            console.log("[GameCenter] GamePad 系统已停止");
        }
    };

    // 暴露全局接口
    global.GamePad = GamePad;

    // 自动启动
    GamePad.init();

})(window);
