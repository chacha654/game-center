// 8-BIT WEB AUDIO 芯片音效与 BGM 合成器
export class RetroAudio {
    constructor(onBgmStateCheck = null) {
        this.ctx = null;
        this.enabled = true;
        this.bgmPlaying = false;
        this.bgmTimer = null;
        this.step = 0;
        this.onBgmStateCheck = onBgmStateCheck;

        // 经典FC热血进行曲旋律音符 (频率 Hz)
        this.melody = [
            330, 330, 0, 330, 0, 262, 330, 0,
            392, 0, 0, 0, 196, 0, 0, 0,
            262, 0, 0, 196, 0, 0, 165, 0,
            220, 0, 247, 0, 233, 220, 0, 0,
            196, 330, 392, 440, 0, 349, 392, 0,
            330, 0, 262, 294, 247, 0, 0, 0
        ];
        this.bass = [
            131, 131, 165, 165, 196, 196, 165, 165,
            131, 131, 196, 196, 131, 131, 165, 196,
            110, 110, 131, 131, 165, 165, 131, 131,
            147, 147, 175, 175, 196, 196, 147, 147
        ];
    }

    init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        if (!this.enabled) {
            this.stopBGM();
        } else if (this.onBgmStateCheck && this.onBgmStateCheck()) {
            this.startBGM();
        }
        return this.enabled;
    }

    playTone(freq, type, duration, vol = 0.12, slideTo = null) {
        if (!this.enabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
        }
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration);
    }

    playNoise(duration, vol = 0.2, filterFreq = 1000) {
        if (!this.enabled || !this.ctx) return;
        const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + duration);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();
    }

    sfxShoot(weaponType) {
        this.init();
        if (weaponType === 'F') {
            this.playNoise(0.12, 0.14, 1800);
        } else if (weaponType === 'L' || weaponType === 'TANK') {
            this.playTone(180, 'sawtooth', 0.22, 0.16, 45);
            this.playNoise(0.18, 0.18, 900);
        } else if (weaponType === 'S') {
            this.playNoise(0.1, 0.16, 2200);
            this.playTone(320, 'square', 0.08, 0.1, 90);
        } else {
            this.playTone(620, 'square', 0.07, 0.09, 140);
        }
    }

    sfxGrenadeThrow() {
        this.init();
        this.playTone(260, 'triangle', 0.18, 0.12, 580);
    }

    sfxExplosion() {
        this.init();
        this.playNoise(0.45, 0.28, 750);
        this.playTone(110, 'sawtooth', 0.35, 0.18, 30);
    }

    sfxPowerup() {
        this.init();
        const notes = [523, 659, 784, 1046];
        notes.forEach((n, idx) => {
            setTimeout(() => this.playTone(n, 'square', 0.08, 0.12), idx * 55);
        });
    }

    sfxRescue() {
        this.init();
        const notes = [440, 554, 659, 880, 1108];
        notes.forEach((n, idx) => {
            setTimeout(() => this.playTone(n, 'triangle', 0.09, 0.15), idx * 50);
        });
    }

    sfxHostageHurt() {
        this.init();
        this.playTone(220, 'sawtooth', 0.25, 0.18, 110);
    }

    sfxPlayerHit() {
        this.init();
        this.playTone(300, 'sawtooth', 0.3, 0.2, 65);
        this.playNoise(0.25, 0.2, 600);
    }

    sfxTankEnter() {
        this.init();
        this.playTone(140, 'square', 0.12, 0.15, 280);
        setTimeout(() => this.playTone(280, 'square', 0.15, 0.15, 420), 110);
    }

    startBGM() {
        if (!this.enabled) return;
        this.init();
        if (this.bgmPlaying) return;
        this.bgmPlaying = true;
        this.step = 0;
        this.bgmTimer = setInterval(() => {
            if (!this.enabled || !this.bgmPlaying) return;
            const note = this.melody[this.step % this.melody.length];
            const bassNote = this.bass[this.step % this.bass.length];
            if (note > 0) {
                this.playTone(note, 'square', 0.13, 0.045);
            }
            if (bassNote > 0 && this.step % 2 === 0) {
                this.playTone(bassNote, 'triangle', 0.16, 0.06);
            }
            this.step++;
        }, 145);
    }

    stopBGM() {
        this.bgmPlaying = false;
        if (this.bgmTimer) {
            clearInterval(this.bgmTimer);
            this.bgmTimer = null;
        }
    }
}
