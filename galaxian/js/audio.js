// Web Audio API 复古 8-Bit 音效合成器
    class RetroSoundEngine {
        constructor() {
            this.ctx = null;
            this.muted = false;
            this.bgBeatTimer = 0;
            this.bgNoteIndex = 0;
            // 经典 Galaxian 背景低音脉动频率序列（模拟心跳压迫感）
            this.bgNotes = [110, 98, 92.5, 82.4]; 
        }

        // 首次用户交互时初始化 AudioContext
        init() {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }

        toggleMute() {
            this.muted = !this.muted;
            return this.muted;
        }

        // 玩家单发激光发射音效 (高频迅速向下扫频方波)
        playLaser() {
            if (this.muted || !this.ctx) return;
            try {
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(1400, now);
                osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);

                gain.gain.setValueAtTime(0.14, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.15);
            } catch (e) {}
        }

        // 敌机脱离编队俯冲警报啸叫声 (经典正弦波滑音颤音)
        playDiveSiren() {
            if (this.muted || !this.ctx) return;
            try {
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(920, now);
                osc.frequency.linearRampToValueAtTime(1180, now + 0.08);
                osc.frequency.exponentialRampToValueAtTime(340, now + 0.45);

                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.47);
            } catch (e) {}
        }

        // 敌机被击毁爆炸音效 (白噪声 + 低通滤波衰减)
        playEnemyExplosion(isFlagship = false) {
            if (this.muted || !this.ctx) return;
            try {
                const duration = isFlagship ? 0.45 : 0.25;
                const now = this.ctx.currentTime;
                const bufferSize = this.ctx.sampleRate * duration;
                const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
                }

                const noise = this.ctx.createBufferSource();
                noise.buffer = buffer;

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(isFlagship ? 1200 : 900, now);
                filter.frequency.exponentialRampToValueAtTime(120, now + duration);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(isFlagship ? 0.24 : 0.18, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.ctx.destination);
                noise.start(now);
            } catch (e) {}
        }

        // 玩家战机被摧毁长爆炸音效
        playPlayerExplosion() {
            if (this.muted || !this.ctx) return;
            try {
                const duration = 0.85;
                const now = this.ctx.currentTime;
                const bufferSize = this.ctx.sampleRate * duration;
                const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
                }

                const noise = this.ctx.createBufferSource();
                noise.buffer = buffer;

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(750, now);
                filter.frequency.exponentialRampToValueAtTime(60, now + duration);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.32, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.ctx.destination);
                noise.start(now);
            } catch (e) {}
        }

        // 背景脉动心跳低音 (随敌机数量减少而加速)
        updateBackgroundPulse(dt, activeEnemiesRatio, isPlaying) {
            if (this.muted || !this.ctx || !isPlaying) return;
            // 敌机越少，节拍间隔越短（从 0.55s 加快到 0.16s）
            const interval = 0.16 + activeEnemiesRatio * 0.42;
            this.bgBeatTimer += dt;
            if (this.bgBeatTimer >= interval) {
                this.bgBeatTimer = 0;
                const freq = this.bgNotes[this.bgNoteIndex % this.bgNotes.length];
                this.bgNoteIndex++;
                try {
                    const now = this.ctx.currentTime;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, now);
                    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.09);

                    gain.gain.setValueAtTime(0.09, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.1);
                } catch (e) {}
            }
        }

        // 过关 / 奖命 / 开始提示音序列
        playFanfare(type = 'start') {
            if (this.muted || !this.ctx) return;
            try {
                const sequences = {
                    start: [
                        { f: 523.25, d: 0.1, t: 0 },
                        { f: 659.25, d: 0.1, t: 0.11 },
                        { f: 783.99, d: 0.1, t: 0.22 },
                        { f: 1046.5, d: 0.25, t: 0.33 }
                    ],
                    stageClear: [
                        { f: 440, d: 0.09, t: 0 },
                        { f: 554.37, d: 0.09, t: 0.1 },
                        { f: 659.25, d: 0.09, t: 0.2 },
                        { f: 880, d: 0.28, t: 0.3 }
                    ],
                    extraLife: [
                        { f: 659.25, d: 0.08, t: 0 },
                        { f: 783.99, d: 0.08, t: 0.09 },
                        { f: 1318.5, d: 0.08, t: 0.18 },
                        { f: 1046.5, d: 0.08, t: 0.27 },
                        { f: 1174.66, d: 0.08, t: 0.36 },
                        { f: 1567.98, d: 0.22, t: 0.45 }
                    ]
                };

                const notes = sequences[type] || sequences.start;
                const now = this.ctx.currentTime;
                notes.forEach(n => {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(n.f, now + n.t);
                    gain.gain.setValueAtTime(0.11, now + n.t);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(now + n.t);
                    osc.stop(now + n.t + n.d + 0.01);
                });
            } catch (e) {}
        }
    }

export { RetroSoundEngine };
