import { STATE } from '../core/constants.js';
import { runtimeState } from '../core/state.js';

export class ChiptuneAudio {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.bgmTimer = null;
        this.bgmStep = 0;
        this.isBossMusic = false;
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        const btn = document.getElementById('btn-audio');
        btn.textContent = this.enabled ? '🔊 音效: 开' : '🔇 音效: 关';
        if (!this.enabled) {
            this.stopBGM();
        } else if (runtimeState.gameState === STATE.PLAYING) {
            this.startBGM(this.isBossMusic);
        }
    }

    playTone(freq, duration, type = 'square', volume = 0.07, slideTo = null) {
        if (!this.enabled) return;
        this.init();
        try {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (slideTo) {
                osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
            }
            gain.gain.setValueAtTime(volume, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (e) {}
    }

    playNoise(duration, volume = 0.08) {
        if (!this.enabled) return;
        this.init();
        try {
            const bufferSize = this.ctx.sampleRate * duration;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 1000;

            const gain = this.ctx.createGain();
            const now = this.ctx.currentTime;
            gain.gain.setValueAtTime(volume, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            noise.start(now);
        } catch (e) {}
    }

    sfxSlash() {
        this.playNoise(0.08, 0.07);
        this.playTone(440, 0.07, 'sawtooth', 0.05, 150);
    }
    sfxVacuumBlade() {
        this.playNoise(0.05, 0.06);
        this.playTone(980, 0.07, 'sine', 0.06, 1650);
    }
    sfxThunder() {
        this.playNoise(0.22, 0.12);
        this.playTone(190, 0.2, 'sawtooth', 0.09, 45);
    }
    sfxJump() {
        this.playTone(180, 0.14, 'square', 0.06, 460);
    }
    sfxDoubleJump() {
        this.playTone(280, 0.16, 'triangle', 0.08, 680);
    }
    sfxDash() {
        this.playNoise(0.11, 0.06);
        this.playTone(240, 0.1, 'triangle', 0.05, 110);
    }
    sfxHit() {
        this.playNoise(0.11, 0.09);
        this.playTone(135, 0.11, 'sawtooth', 0.08, 55);
    }
    sfxWallBreak() {
        this.playNoise(0.25, 0.14);
        this.playTone(110, 0.25, 'square', 0.1, 40);
    }
    sfxHurt() {
        this.playTone(220, 0.25, 'sawtooth', 0.11, 65);
    }
    sfxSoulAcquire() {
        const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
        notes.forEach((n, i) => {
            setTimeout(() => this.playTone(n, 0.18, 'triangle', 0.09), i * 55);
        });
    }
    sfxLevelUp() {
        const notes = [440, 554.37, 659.25, 880, 659.25, 880];
        notes.forEach((n, i) => {
            setTimeout(() => this.playTone(n, 0.16, 'square', 0.08), i * 80);
        });
    }
    sfxSave() {
        const notes = [392.00, 493.88, 587.33, 783.99];
        notes.forEach((n, i) => {
            setTimeout(() => this.playTone(n, 0.22, 'sine', 0.09), i * 90);
        });
    }
    sfxFireball() {
        this.playTone(580, 0.18, 'sawtooth', 0.07, 160);
    }
    sfxMenuMove() {
        this.playTone(620, 0.05, 'square', 0.04);
    }
    sfxMenuSelect() {
        this.playTone(880, 0.1, 'square', 0.06);
    }

    startBGM(boss = false) {
        this.stopBGM();
        if (!this.enabled) return;
        this.isBossMusic = boss;
        this.bgmStep = 0;

        const castleLead = [
            293.66, 0, 349.23, 440.00, 587.33, 523.25, 440.00, 349.23,
            329.63, 0, 392.00, 493.88, 523.25, 493.88, 440.00, 329.63,
            293.66, 440.00, 392.00, 349.23, 329.63, 349.23, 392.00, 440.00,
            277.18, 0, 329.63, 440.00, 293.66, 0, 0, 0
        ];
        const castleBass = [
            146.83, 146.83, 174.61, 174.61, 146.83, 146.83, 130.81, 130.81,
            164.81, 164.81, 196.00, 196.00, 130.81, 130.81, 164.81, 164.81,
            146.83, 146.83, 116.54, 116.54, 110.00, 110.00, 130.81, 130.81,
            110.00, 110.00, 138.59, 138.59, 146.83, 146.83, 146.83, 0
        ];

        const bossLead = [
            293.66, 311.13, 293.66, 261.63, 293.66, 349.23, 329.63, 311.13,
            293.66, 440.00, 415.30, 392.00, 349.23, 329.63, 311.13, 277.18
        ];
        const bossBass = [
            146.83, 146.83, 155.56, 155.56, 146.83, 146.83, 130.81, 130.81,
            146.83, 146.83, 138.59, 138.59, 116.54, 116.54, 110.00, 110.00
        ];

        const tempo = boss ? 132 : 195;
        this.bgmTimer = setInterval(() => {
            if (!this.enabled || runtimeState.gameState !== STATE.PLAYING) return;
            const leadArr = boss ? bossLead : castleLead;
            const bassArr = boss ? bossBass : castleBass;
            const idx = this.bgmStep % leadArr.length;

            if (leadArr[idx] > 0) {
                this.playTone(leadArr[idx], tempo / 1100, 'triangle', 0.03);
            }
            if (bassArr[idx] > 0) {
                this.playTone(bassArr[idx], tempo / 1100, 'square', 0.02);
            }
            this.bgmStep++;
        }, tempo);
    }

    stopBGM() {
        if (this.bgmTimer) {
            clearInterval(this.bgmTimer);
            this.bgmTimer = null;
        }
    }
}

export const audio = new ChiptuneAudio();
