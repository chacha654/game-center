// audio.js - 复古 8-Bit Web Audio API 音效与 Jungle BGM 合成器

export class RetroAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.bgmTimer = null;
      this.bgmStep = 0;
      // 经典魂斗罗第一关 Jungle 旋律音符频率 (Hz)
      this.melody = [
        330, 0, 330, 392, 440, 0, 392, 330,
        293, 0, 293, 330, 392, 0, 330, 0,
        330, 0, 330, 392, 440, 0, 493, 523,
        493, 440, 392, 330, 293, 0, 246, 0
      ];
      this.bass = [
        110, 110, 165, 110, 110, 110, 165, 110,
        98,  98,  147, 98,  98,  98,  147, 98,
        110, 110, 165, 110, 110, 110, 165, 110,
        82,  82,  123, 82,  98,  98,  147, 98
      ];
    }
  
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
  
    playTone(freq, type, duration, vol = 0.12, slideFreq = null) {
      if (this.muted || !this.ctx || freq <= 0) return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideFreq) {
          osc.frequency.exponentialRampToValueAtTime(slideFreq, now + duration);
        }
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration);
      } catch (e) {}
    }
  
    playNoise(duration, vol = 0.18) {
      if (this.muted || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
  
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.linearRampToValueAtTime(140, now + duration);
  
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
      } catch (e) {}
    }
  
    shoot(weapon) {
      if (weapon === 'L') {
        this.playTone(1100, 'sawtooth', 0.12, 0.1, 220);
      } else if (weapon === 'S') {
        this.playTone(520, 'square', 0.09, 0.11, 140);
        this.playNoise(0.06, 0.08);
      } else {
        this.playTone(680, 'square', 0.07, 0.09, 180);
      }
    }
  
    jump() {
      this.playTone(180, 'square', 0.13, 0.09, 440);
    }
  
    powerup() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, 'square', 0.08, 0.12), idx * 55);
      });
    }
  
    explosion(big = false) {
      this.playNoise(big ? 0.55 : 0.24, big ? 0.25 : 0.16);
      this.playTone(big ? 110 : 150, 'sawtooth', big ? 0.45 : 0.18, 0.14, 35);
    }
  
    playerDeath() {
      this.playNoise(0.4, 0.22);
      this.playTone(320, 'sawtooth', 0.45, 0.16, 55);
    }
  
    stageClear() {
      const fanfare = [
        { f: 330, d: 0.12, t: 0 },
        { f: 392, d: 0.12, t: 130 },
        { f: 659, d: 0.12, t: 260 },
        { f: 523, d: 0.12, t: 390 },
        { f: 587, d: 0.12, t: 520 },
        { f: 784, d: 0.45, t: 650 }
      ];
      fanfare.forEach(n => {
        setTimeout(() => this.playTone(n.f, 'square', n.d, 0.14), n.t);
      });
    }
  
    startBgm() {
      this.stopBgm();
      this.bgmStep = 0;
      this.bgmTimer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const m = this.melody[this.bgmStep % this.melody.length];
        const b = this.bass[this.bgmStep % this.bass.length];
        if (m > 0) this.playTone(m, 'square', 0.13, 0.045);
        if (b > 0) this.playTone(b, 'triangle', 0.14, 0.06);
        this.bgmStep++;
      }, 165);
    }
  
    stopBgm() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }
  
  export const audio = new RetroAudio();