class SoundManager {
    constructor() {
        this.ctx = null;
        this.muted = false;
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        return this.muted;
    }

    playTone(freq, type, duration, vol = 0.12, slideTo = null) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        try {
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
        } catch (e) {}
    }

    playSnipe() {
        this.playTone(1200, 'triangle', 0.045, 0.1, 420);
        setTimeout(() => this.playTone(780, 'sine', 0.055, 0.07, 540), 18);
        this.playTone(280, 'sine', 0.04, 0.06, 110);
    }

    playVolley() {
        this.playTone(540, 'sawtooth', 0.28, 0.14, 140);
        setTimeout(() => this.playTone(720, 'triangle', 0.25, 0.12, 180), 60);
        setTimeout(() => this.playTone(160, 'square', 0.22, 0.1, 55), 120);
    }

    playTrapPlace() {
        this.playTone(260, 'square', 0.08, 0.08, 390);
    }

    playSell() {
        this.playTone(520, 'sine', 0.09, 0.1, 780);
        setTimeout(() => this.playTone(780, 'sine', 0.12, 0.1, 1040), 60);
    }

    playSpike() {
        this.playTone(140, 'sawtooth', 0.12, 0.09, 45);
    }

    playArrow() {
        this.playTone(750, 'triangle', 0.09, 0.07, 300);
    }

    playFlip() {
        this.playTone(150, 'sine', 0.25, 0.15, 650);
    }

    playFire() {
        this.playTone(110, 'sawtooth', 0.18, 0.06, 65);
    }

    playCombo(multiplier) {
        const base = 440 + Math.min(multiplier, 6) * 90;
        this.playTone(base, 'sine', 0.14, 0.12, base * 1.25);
        setTimeout(() => this.playTone(base * 1.5, 'triangle', 0.18, 0.1, base * 1.5), 70);
    }

    playWaveHorn() {
        this.playTone(130.81, 'sawtooth', 0.65, 0.14, 123.47);
        setTimeout(() => this.playTone(164.81, 'sawtooth', 0.75, 0.14, 155.56), 180);
    }

    playRiftHit() {
        this.playTone(95, 'sawtooth', 0.45, 0.22, 35);
    }
}

export const sfx = new SoundManager();