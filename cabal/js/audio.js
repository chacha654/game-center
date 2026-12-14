// Web Audio 音效系统
class RetroSound {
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

  playTone(freq, endFreq, duration, type = 'square', gainVal = 0.08) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, gainVal = 0.14) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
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
    filter.frequency.exponentialRampToValueAtTime(120, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  shoot(weaponType) {
    if (weaponType === 'SHOTGUN') {
      this.playNoise(0.14, 0.16);
      this.playTone(180, 55, 0.12, 'sawtooth', 0.09);
    } else if (weaponType === 'MACHINE') {
      this.playTone(420, 110, 0.055, 'square', 0.06);
    } else {
      this.playTone(340, 95, 0.075, 'square', 0.07);
    }
  }

  explosion(big = false) {
    this.playNoise(big ? 0.32 : 0.16, big ? 0.16 : 0.09);
    this.playTone(big ? 110 : 190, 28, big ? 0.45 : 0.15, 'sawtooth', 0.12);
  }

  roll() {
    this.playTone(190, 320, 0.14, 'triangle', 0.08);
  }

  powerup() {
    this.playTone(440, 660, 0.08, 'square', 0.08);
    setTimeout(() => this.playTone(660, 880, 0.12, 'square', 0.08), 75);
  }

  hitPlayer() {
    this.playNoise(0.28, 0.2);
    this.playTone(220, 45, 0.28, 'sawtooth', 0.14);
  }

  stageClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, n, 0.16, 'square', 0.09), idx * 120);
    });
  }
}

const sfx = new RetroSound();

/**
 * ============================================================================
 * 3. 输入控制系统 (键盘 + 鼠标 + 移动端虚拟按键统一状态管理)
 * ============================================================================
 */
